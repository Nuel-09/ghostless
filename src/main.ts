import {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  Tray,
  Menu,
  nativeImage,
} from "electron";
import { exec } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

const envPath = path.join(__dirname, "..", ".env"); // path to the .env file

if (fs.existsSync(envPath)) {
  try {
    process.loadEnvFile(envPath);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[clueeless] Could not load .env: ${message}`);
  }
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ProtectionSupport = "full" | "weak" | "none";

type StatusPayload = {
  manualProtectionEnabled: boolean;
  effectiveProtection: boolean;
  autoHideEnabled: boolean;
  shareGuardActive: boolean;
  isHidden: boolean;
  collapsed: boolean;
  clickThrough: boolean;
  protectionSupport: ProtectionSupport;
  protectionDetail: string;
  protectionError: string | null;
};

type AiProvider = "ollama" | "openai-compatible" | "anthropic";

type AiConfig = {
  provider: AiProvider;
  endpoint: string;
  model: string;
  apiKey: string;
  systemPrompt: string;
  timeoutMs: number;
};

type AiConfigPayload = {
  provider: AiProvider;
  model: string;
  endpointConfigured: boolean;
  apiKeyConfigured: boolean;
  systemPromptConfigured: boolean;
};

type AskResult = {
  ok: boolean;
  answer?: string;
  error?: string;
  provider?: AiProvider;
  model?: string;
};

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

// ---------------------------------------------------------------------------
// Window sizes
// ---------------------------------------------------------------------------

const EXPANDED_SIZE = { width: 460, height: 520 };
const COLLAPSED_SIZE = { width: 184, height: 60 };

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let manualProtectionEnabled = true;
let collapsed = false;
let autoHideEnabled = false;
let shareGuardActive = false;
let userHidden = false;
let clickThrough = false;
let shareGuardTimer: NodeJS.Timeout | null = null;
let shareGuardChecking = false;
let lastProtectionError: string | null = null;
let warnedNoSupport = false;

// Conversation history — persists across asks within a session
let conversationHistory: ChatMessage[] = [];

// Active request abort controller — lets the renderer cancel a slow response
let activeAbort: AbortController | null = null;

// ---------------------------------------------------------------------------
// Protection support detection
// ---------------------------------------------------------------------------

const getProtectionSupport = (): {
  level: ProtectionSupport;
  detail: string;
} => {
  if (process.platform === "darwin") {
    return {
      level: "full",
      detail:
        "macOS: window excluded from capture (NSWindowSharingNone). Best-effort only — does not stop a camera pointed at the screen or a hardware capture card.",
    };
  }

  if (process.platform === "win32") {
    const build = Number(os.release().split(".")[2] ?? "0");
    if (Number.isFinite(build) && build >= 19041) {
      return {
        level: "full",
        detail: `Windows build ${build}: excluded from capture (WDA_EXCLUDEFROMCAPTURE). Best-effort only — does not stop a camera, a hardware capture card, or kernel-level proctoring.`,
      };
    }
    return {
      level: "weak",
      detail: `Windows build ${build || "unknown"}: only blanks the window during capture (WDA_MONITOR). Upgrade to build 19041+ (Win10 2004) for true exclusion.`,
    };
  }

  return {
    level: "none",
    detail: `${process.platform}: content protection is not supported. The overlay WILL appear in screen captures and shares.`,
  };
};

// ---------------------------------------------------------------------------
// Share Guard — detects screen-sharing / recording apps
// ---------------------------------------------------------------------------

const shareAppMatchers = [
  /obs/i,
  /streamlabs/i,
  /xsplit/i,
  /bandicam/i,
  /camtasia/i,
  /snagit/i,
  /zoom/i,
  /teams/i,
  /webex/i,
  /gotomeeting/i,
  /discord/i,
  /slack/i,
  /loom/i,
  /screenflow/i,
];

const execAsync = (command: string) =>
  new Promise<string>((resolve) => {
    exec(command, { windowsHide: true }, (error, stdout) => {
      if (error) {
        resolve("");
        return;
      }
      resolve(stdout ?? "");
    });
  });

const listRunningProcesses = async () => {
  if (process.platform === "win32") {
    const output = await execAsync("tasklist /FO CSV /NH");
    return output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.split('","')[0]?.replace(/^"|"$/g, "") ?? "")
      .filter(Boolean)
      .map((name) => name.toLowerCase());
  }

  const output = await execAsync("ps -A -o comm");
  return output
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((name) => path.basename(name).toLowerCase());
};

const detectShareApps = async () => {
  const processes = await listRunningProcesses();
  if (processes.length === 0) {
    return false;
  }

  return processes.some((name) =>
    shareAppMatchers.some((matcher) => matcher.test(name)),
  );
};

// ---------------------------------------------------------------------------
// AI configuration — auto-detects provider from API key
// ---------------------------------------------------------------------------

const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages";

/**
 * Detect provider from key format:
 *   sk-ant-*  → anthropic (Claude direct)
 *   sk-or-*   → openai-compatible (OpenRouter)
 *   ollama    → ollama (explicit opt-in only)
 *   anything else → openai-compatible (OpenRouter default)
 */
const detectProvider = (
  explicitProvider?: string,
  apiKey?: string,
): AiProvider => {
  const normalized = (explicitProvider ?? "").trim().toLowerCase();
  if (normalized === "ollama") return "ollama";
  if (normalized === "anthropic") return "anthropic";

  // Auto-detect from key prefix when provider isn't explicitly set
  if (!normalized || normalized === "openai-compatible") {
    const key = (apiKey ?? "").trim();
    if (key.startsWith("sk-ant-")) return "anthropic";
  }

  return "openai-compatible";
};

const getAiConfig = (): AiConfig => {
  const apiKey = process.env.CLUEELESS_AI_API_KEY?.trim() || "";
  const provider = detectProvider(process.env.CLUEELESS_AI_PROVIDER, apiKey);

  let endpoint = process.env.CLUEELESS_AI_ENDPOINT?.trim() || "";
  if (!endpoint) {
    if (provider === "ollama") {
      endpoint = "http://localhost:11434/api/generate";
    } else if (provider === "anthropic") {
      endpoint = ANTHROPIC_ENDPOINT;
    } else {
      endpoint = OPENROUTER_ENDPOINT;
    }
  }

  const model = process.env.CLUEELESS_AI_MODEL?.trim() || "";
  const systemPrompt = process.env.CLUEELESS_AI_SYSTEM?.trim() || "";
  const timeoutMs = Number(process.env.CLUEELESS_AI_TIMEOUT_MS) || 30000;

  return { provider, endpoint, model, apiKey, systemPrompt, timeoutMs };
};

const getAiConfigPayload = (): AiConfigPayload => {
  const { provider, model, endpoint, apiKey, systemPrompt } = getAiConfig();
  return {
    provider,
    model,
    endpointConfigured: Boolean(endpoint),
    apiKeyConfigured: Boolean(apiKey),
    systemPromptConfigured: Boolean(systemPrompt),
  };
};

// ---------------------------------------------------------------------------
// AI request functions — now with streaming
// ---------------------------------------------------------------------------

const parseErrorMessage = async (response: Response) => {
  try {
    const data = await response.json();
    if (data?.error?.message) return String(data.error.message);
  } catch {
    // ignore
  }
  try {
    const text = await response.text();
    if (text) return text.slice(0, 400);
  } catch {
    // ignore
  }
  return `Request failed with status ${response.status}.`;
};

/**
 * Stream an OpenAI-compatible response (OpenRouter, etc.).
 * Sends `ask-chunk` IPC events to the renderer for each token.
 */
const streamOpenAiCompatible = async (
  config: AiConfig,
  messages: ChatMessage[],
  signal: AbortSignal,
): Promise<string> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }
  if (config.endpoint.includes("openrouter.ai")) {
    headers["HTTP-Referer"] =
      "https://github.com/oduwoleeyinojuoluwa44/Clueless-";
    headers["X-Title"] = "Clueeless";
  }

  const response = await fetch(config.endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: 0.2,
      stream: true,
    }),
    signal,
  });

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new Error(message);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body for streaming.");

  const decoder = new TextDecoder();
  let fullAnswer = "";
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("data: ")) continue;
      const data = trimmed.slice(6);
      if (data === "[DONE]") continue;

      try {
        const parsed = JSON.parse(data);
        const delta = parsed.choices?.[0]?.delta?.content ?? "";
        if (delta) {
          fullAnswer += delta;
          mainWindow?.webContents.send("ask-chunk", delta);
        }
      } catch {
        // skip malformed SSE line
      }
    }
  }

  if (!fullAnswer) throw new Error("No answer returned from the AI provider.");
  return fullAnswer;
};

/**
 * Stream an Anthropic Claude response.
 * Uses Anthropic's native streaming SSE format.
 */
const streamAnthropic = async (
  config: AiConfig,
  messages: ChatMessage[],
  signal: AbortSignal,
): Promise<string> => {
  // Anthropic API separates system from messages
  const systemMsg = messages.find((m) => m.role === "system");
  const chatMessages = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role, content: m.content }));

  const body: Record<string, unknown> = {
    model: config.model,
    messages: chatMessages,
    max_tokens: 4096,
    stream: true,
  };
  if (systemMsg) {
    body.system = systemMsg.content;
  }

  const response = await fetch(config.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new Error(message);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body for streaming.");

  const decoder = new TextDecoder();
  let fullAnswer = "";
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("data: ")) continue;
      const data = trimmed.slice(6);

      try {
        const parsed = JSON.parse(data);
        if (parsed.type === "content_block_delta") {
          const delta = parsed.delta?.text ?? "";
          if (delta) {
            fullAnswer += delta;
            mainWindow?.webContents.send("ask-chunk", delta);
          }
        }
      } catch {
        // skip malformed SSE line
      }
    }
  }

  if (!fullAnswer) throw new Error("No answer returned from the AI provider.");
  return fullAnswer;
};

/**
 * Non-streaming Ollama request (Ollama uses a different format).
 */
const requestOllama = async (
  config: AiConfig,
  messages: ChatMessage[],
  signal: AbortSignal,
): Promise<string> => {
  // Ollama chat API
  const response = await fetch(
    config.endpoint.replace("/api/generate", "/api/chat"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.model,
        messages,
        stream: false,
      }),
      signal,
    },
  );

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new Error(message);
  }

  const data = (await response.json()) as {
    message?: { content?: string };
    response?: string;
  };

  const answer = data.message?.content ?? data.response ?? "";
  if (!answer) throw new Error("No answer returned from the AI provider.");
  return answer;
};

// ---------------------------------------------------------------------------
// Status helpers
// ---------------------------------------------------------------------------

const getStatusPayload = (): StatusPayload => {
  const effectiveProtection = manualProtectionEnabled || shareGuardActive;
  const isHidden = userHidden || (autoHideEnabled && shareGuardActive);
  const support = getProtectionSupport();
  return {
    manualProtectionEnabled,
    effectiveProtection,
    autoHideEnabled,
    shareGuardActive,
    isHidden,
    collapsed,
    clickThrough,
    protectionSupport: support.level,
    protectionDetail: support.detail,
    protectionError: lastProtectionError,
  };
};

const emitStatus = () => {
  if (!mainWindow) return;
  mainWindow.webContents.send("status", getStatusPayload());
};

// ---------------------------------------------------------------------------
// Window state management
// ---------------------------------------------------------------------------

const applyWindowState = () => {
  if (!mainWindow) return;

  const { effectiveProtection } = getStatusPayload();

  try {
    mainWindow.setContentProtection(effectiveProtection);
    lastProtectionError = null;
  } catch (error) {
    lastProtectionError =
      error instanceof Error ? error.message : String(error);
    console.error(
      `[clueeless] setContentProtection failed: ${lastProtectionError}`,
    );
  }

  if (effectiveProtection) {
    const support = getProtectionSupport();
    if (support.level === "none") {
      console.warn(
        `[clueeless] PROTECTION REQUESTED BUT UNSUPPORTED — ${support.detail}`,
      );
    } else if (support.level === "weak" && !warnedNoSupport) {
      console.warn(
        `[clueeless] Protection is WEAK on this system — ${support.detail}`,
      );
      warnedNoSupport = true;
    }
  }

  const size = collapsed ? COLLAPSED_SIZE : EXPANDED_SIZE;
  const [currentWidth, currentHeight] = mainWindow.getSize();
  if (currentWidth !== size.width || currentHeight !== size.height) {
    const wasResizable = mainWindow.isResizable();
    if (!wasResizable) mainWindow.setResizable(true);
    mainWindow.setSize(size.width, size.height);
    if (!wasResizable) mainWindow.setResizable(false);
  }

  // Click-through: mouse passes through the window to whatever is behind it
  mainWindow.setIgnoreMouseEvents(clickThrough, { forward: true });

  if (!mainWindow.isVisible()) {
    mainWindow.show();
  }
};

// ---------------------------------------------------------------------------
// Share Guard polling
// ---------------------------------------------------------------------------

const startShareGuard = () => {
  if (shareGuardTimer) return;

  shareGuardTimer = setInterval(async () => {
    if (shareGuardChecking) return;
    shareGuardChecking = true;
    try {
      const active = await detectShareApps();
      if (active !== shareGuardActive) {
        shareGuardActive = active;
        applyWindowState();
        emitStatus();
      }
    } finally {
      shareGuardChecking = false;
    }
  }, 2000);
};

// ---------------------------------------------------------------------------
// Tray icon — tiny 16×16 programmatic icon (no external file needed)
// ---------------------------------------------------------------------------

const createTrayIcon = (): Electron.NativeImage => {
  // 16x16 RGBA buffer — a simple filled circle with accent color
  const size = 16;
  const buf = Buffer.alloc(size * size * 4);
  const cx = 7.5,
    cy = 7.5,
    r = 6;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      const idx = (y * size + x) * 4;
      if (dist <= r) {
        // accent gold: #FFB84A
        buf[idx] = 0xff; // R
        buf[idx + 1] = 0xb8; // G
        buf[idx + 2] = 0x4a; // B
        buf[idx + 3] = dist <= r - 1 ? 0xff : Math.round(0xff * (r - dist)); // A
      }
    }
  }
  return nativeImage.createFromBuffer(buf, { width: size, height: size });
};

// ---------------------------------------------------------------------------
// Window creation
// ---------------------------------------------------------------------------

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 460,
    height: 520,
    transparent: true,
    alwaysOnTop: true,
    frame: false,
    resizable: false,
    hasShadow: false,
    skipTaskbar: true, // hide from taskbar — use tray instead
    backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.setAlwaysOnTop(true, "screen-saver");
  applyWindowState();
  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  emitStatus();
};

// ---------------------------------------------------------------------------
// Tray creation
// ---------------------------------------------------------------------------

const createTray = () => {
  const icon = createTrayIcon();
  tray = new Tray(icon);
  tray.setToolTip("Clueeless");

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Show / Hide",
      click: () => {
        collapsed = !collapsed;
        applyWindowState();
        emitStatus();
      },
    },
    {
      label: "Toggle Protection",
      click: () => {
        manualProtectionEnabled = !manualProtectionEnabled;
        applyWindowState();
        emitStatus();
      },
    },
    {
      label: "Toggle Click-Through",
      click: () => {
        clickThrough = !clickThrough;
        applyWindowState();
        emitStatus();
      },
    },
    { type: "separator" },
    {
      label: "Quit",
      click: () => app.quit(),
    },
  ]);
  tray.setContextMenu(contextMenu);

  tray.on("click", () => {
    if (collapsed) {
      collapsed = false;
      applyWindowState();
      emitStatus();
    }
  });
};

// ---------------------------------------------------------------------------
// IPC handlers
// ---------------------------------------------------------------------------

ipcMain.handle("toggle-collapse", () => {
  collapsed = !collapsed;
  applyWindowState();
  emitStatus();
  return getStatusPayload();
});

ipcMain.handle("toggle-protection", () => {
  manualProtectionEnabled = !manualProtectionEnabled;
  applyWindowState();
  emitStatus();
  return getStatusPayload();
});

ipcMain.handle("toggle-auto-hide", () => {
  autoHideEnabled = !autoHideEnabled;
  applyWindowState();
  emitStatus();
  return getStatusPayload();
});

ipcMain.handle("toggle-click-through", () => {
  clickThrough = !clickThrough;
  applyWindowState();
  emitStatus();
  return getStatusPayload();
});

ipcMain.handle("get-status", () => getStatusPayload());

ipcMain.handle("get-ai-config", () => getAiConfigPayload());

ipcMain.handle("clear-history", () => {
  conversationHistory = [];
  return { ok: true };
});

ipcMain.handle("stop-request", () => {
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
    return { ok: true, stopped: true };
  }
  return { ok: true, stopped: false };
});

ipcMain.handle("ask", async (_event, prompt: string): Promise<AskResult> => {
  const cleanedPrompt = typeof prompt === "string" ? prompt.trim() : "";
  if (!cleanedPrompt) {
    return { ok: false, error: "Prompt is empty." };
  }

  const config = getAiConfig();
  if (!config.model) {
    return {
      ok: false,
      error:
        "Set CLUEELESS_AI_MODEL (e.g. openai/gpt-4o-mini or anthropic/claude-3.5-sonnet).",
    };
  }
  if (config.provider !== "ollama" && !config.apiKey) {
    return {
      ok: false,
      error: "Set CLUEELESS_AI_API_KEY to your OpenRouter (or other) API key.",
    };
  }

  // Build messages array with conversation history
  const messages: ChatMessage[] = [];
  if (config.systemPrompt) {
    messages.push({ role: "system", content: config.systemPrompt });
  }
  messages.push(...conversationHistory);
  messages.push({ role: "user", content: cleanedPrompt });

  // Create abort controller for this request
  const abort = new AbortController();
  activeAbort = abort;

  try {
    // Signal to renderer that streaming is starting
    mainWindow?.webContents.send("ask-stream-start");

    let answer: string;

    if (config.provider === "anthropic") {
      answer = await streamAnthropic(config, messages, abort.signal);
    } else if (config.provider === "ollama") {
      answer = await requestOllama(config, messages, abort.signal);
      // Ollama isn't streaming, so send the full answer as one chunk
      mainWindow?.webContents.send("ask-chunk", answer);
    } else {
      answer = await streamOpenAiCompatible(config, messages, abort.signal);
    }

    // Signal streaming is done
    mainWindow?.webContents.send("ask-stream-end");

    // Add to conversation history
    conversationHistory.push({ role: "user", content: cleanedPrompt });
    conversationHistory.push({ role: "assistant", content: answer.trim() });

    // Keep history manageable — last 20 exchanges (40 messages)
    if (conversationHistory.length > 40) {
      conversationHistory = conversationHistory.slice(-40);
    }

    return {
      ok: true,
      answer: answer.trim(),
      provider: config.provider,
      model: config.model,
    };
  } catch (error) {
    mainWindow?.webContents.send("ask-stream-end");

    if (error instanceof Error && error.name === "AbortError") {
      return { ok: false, error: "Request cancelled." };
    }

    const message =
      error instanceof Error ? error.message : "Failed to fetch AI response.";
    return { ok: false, error: message };
  } finally {
    activeAbort = null;
  }
});

// ---------------------------------------------------------------------------
// Single instance lock
// ---------------------------------------------------------------------------

const hasSingleInstancelock = app.requestSingleInstanceLock();
if (!hasSingleInstancelock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    app.quit();
  });
}

// ---------------------------------------------------------------------------
// App lifecycle
// ---------------------------------------------------------------------------

app.whenReady().then(() => {
  const support = getProtectionSupport();
  console.log(
    `[clueeless] Capture protection support: ${support.level.toUpperCase()} — ${support.detail}`,
  );

  if (!hasSingleInstancelock) return;

  createWindow();
  createTray();
  startShareGuard();

  // --- Global shortcuts ---

  // Ctrl+Shift+H — toggle collapse (hide/show panel)
  globalShortcut.register("CommandOrControl+Shift+H", () => {
    collapsed = !collapsed;
    applyWindowState();
    emitStatus();
  });

  // Ctrl+Shift+P — toggle content protection
  globalShortcut.register("CommandOrControl+Shift+P", () => {
    manualProtectionEnabled = !manualProtectionEnabled;
    applyWindowState();
    emitStatus();
  });

  // Ctrl+Shift+A — toggle auto-hide on share apps
  globalShortcut.register("CommandOrControl+Shift+A", () => {
    autoHideEnabled = !autoHideEnabled;
    applyWindowState();
    emitStatus();
  });

  // Ctrl+Shift+T — toggle click-through mode
  globalShortcut.register("CommandOrControl+Shift+T", () => {
    clickThrough = !clickThrough;
    applyWindowState();
    emitStatus();
  });

  // Ctrl+Shift+X — stop active AI request
  globalShortcut.register("CommandOrControl+Shift+X", () => {
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
      mainWindow?.webContents.send("ask-stream-end");
      emitStatus();
    }
  });

  // Ctrl+Shift+L — clear conversation history
  globalShortcut.register("CommandOrControl+Shift+L", () => {
    conversationHistory = [];
    mainWindow?.webContents.send("history-cleared");
  });
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  if (shareGuardTimer) {
    clearInterval(shareGuardTimer);
    shareGuardTimer = null;
  }
  if (tray) {
    tray.destroy();
    tray = null;
  }
});
