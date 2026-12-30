declare global {
  interface Window {
    ghostless: {
      toggleProtection: () => Promise<StatusPayload>;
      toggleCollapse: () => Promise<StatusPayload>;
      toggleAutoHide: () => Promise<StatusPayload>;
      toggleClickThrough: () => Promise<StatusPayload>;
      getStatus: () => Promise<StatusPayload>;
      quitApp: () => Promise<void>;
      returnFocus: () => Promise<{ ok: boolean }>;
      getAiConfig: () => Promise<AiConfigPayload>;
      getSettings: () => Promise<AppSettingsPayload>;
      saveSettings: (
        settings: Partial<AppSettingsPayload>,
      ) => Promise<SaveSettingsResult>;
      ask: (prompt: string, imageDataUrl?: string) => Promise<AskResult>;
      stopRequest: () => Promise<{ ok: boolean; stopped: boolean }>;
      clearHistory: () => Promise<{ ok: boolean }>;
      captureScreen: () => Promise<CaptureResult>;
      getReadScreenPrompt: () => Promise<string>;
      saveNote: (note: NewNote) => Promise<NotesResult>;
      listNotes: () => Promise<NotesResult>;
      deleteNote: (id: string) => Promise<NotesResult>;
      onStatus: (listener: (status: StatusPayload) => void) => () => void;
      onAskChunk: (listener: (chunk: string) => void) => () => void;
      onAskStreamStart: (listener: () => void) => () => void;
      onAskStreamEnd: (listener: () => void) => () => void;
      onHistoryCleared: (listener: () => void) => () => void;
      onTriggerScreenshot: (listener: () => void) => () => void;
      onTriggerReadScreen: (listener: () => void) => () => void;
    };
  }
}

type Note = {
  id: string;
  createdAt: number;
  prompt: string;
  answer: string;
  provider?: string;
  model?: string;
};

type NewNote = {
  prompt?: string;
  answer?: string;
  provider?: string;
  model?: string;
};

type CaptureResult = { ok: boolean; dataUrl?: string; error?: string };
type NotesResult = { ok: boolean; notes: Note[]; error?: string };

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

type AppSettingsPayload = {
  provider: "" | AiProvider;
  apiKey: string;
  model: string;
  systemPrompt: string;
  opacity: number;
  theme: string;
};

type SaveSettingsResult = {
  ok: boolean;
  config: AiConfigPayload;
  error?: string;
};

// ---------------------------------------------------------------------------
// marked — loaded via script tag in index.html, available as global
// ---------------------------------------------------------------------------
declare const marked: {
  parse: (src: string, options?: Record<string, unknown>) => string;
  setOptions: (options: Record<string, unknown>) => void;
};

// ---------------------------------------------------------------------------
// DOM elements
// ---------------------------------------------------------------------------

const collapseLabel = document.getElementById("collapse-label");
const supportDot = document.getElementById("support-dot");
const nubDot = document.getElementById("nub-dot");
const collapseBtn = document.getElementById("toggle-collapse");
const closeBtn = document.getElementById("close-button");
const nubExpand = document.getElementById("nub-expand");
const promptInput = document.getElementById("prompt-input");
const askBtn = document.getElementById("ask-button");
const stopBtn = document.getElementById("stop-button");
const retryBtn = document.getElementById("retry-button");
const clearBtn = document.getElementById("clear-button");
const copyBtn = document.getElementById("copy-button");
const saveBtn = document.getElementById("save-button");
const screenshotBtn = document.getElementById("screenshot-button");
const readBtn = document.getElementById("read-button");
const notesBtn = document.getElementById("notes-button");
const clickBtn = document.getElementById("clickthrough-button");
const clickHint = document.getElementById("clickthrough-hint");
const settingsBtn = document.getElementById("settings-button");
const settingsCloseBtn = document.getElementById("settings-close");
const settingsSaveBtn = document.getElementById("settings-save");
const settingsShowKeyBtn = document.getElementById("settings-show-key");
const settingsProvider = document.getElementById("settings-provider");
const settingsKey = document.getElementById("settings-key");
const settingsModel = document.getElementById("settings-model");
const settingsPrompt = document.getElementById("settings-prompt");
const settingsOpacity = document.getElementById("settings-opacity");
const settingsOpacityValue = document.getElementById("settings-opacity-value");
const settingsColor = document.getElementById("settings-color");
const settingsSwatches = document.getElementById("settings-swatches");
const settingsStatus = document.getElementById("settings-status");
const notesCloseBtn = document.getElementById("notes-close");
const removeAttachmentBtn = document.getElementById("remove-attachment");
const attachmentThumb = document.getElementById("attachment-thumb");
const notesListEl = document.getElementById("notes-list");
const answerEl = document.getElementById("answer");
const answerNav = document.getElementById("answer-nav");
const answerUpBtn = document.getElementById("answer-up");
const answerDownBtn = document.getElementById("answer-down");
const aiMetaEl = document.getElementById("ai-meta");
const aiStatusEl = document.getElementById("ai-status");
const spinnerEl = document.getElementById("spinner");

if (
  !(collapseLabel instanceof HTMLElement) ||
  !(supportDot instanceof HTMLElement) ||
  !(nubDot instanceof HTMLElement) ||
  !(collapseBtn instanceof HTMLButtonElement) ||
  !(closeBtn instanceof HTMLButtonElement) ||
  !(nubExpand instanceof HTMLButtonElement) ||
  !(promptInput instanceof HTMLTextAreaElement) ||
  !(askBtn instanceof HTMLButtonElement) ||
  !(stopBtn instanceof HTMLButtonElement) ||
  !(retryBtn instanceof HTMLButtonElement) ||
  !(clearBtn instanceof HTMLButtonElement) ||
  !(copyBtn instanceof HTMLButtonElement) ||
  !(saveBtn instanceof HTMLButtonElement) ||
  !(screenshotBtn instanceof HTMLButtonElement) ||
  !(readBtn instanceof HTMLButtonElement) ||
  !(notesBtn instanceof HTMLButtonElement) ||
  !(clickBtn instanceof HTMLButtonElement) ||
  !(clickHint instanceof HTMLElement) ||
  !(settingsBtn instanceof HTMLButtonElement) ||
  !(settingsCloseBtn instanceof HTMLButtonElement) ||
  !(settingsSaveBtn instanceof HTMLButtonElement) ||
  !(settingsShowKeyBtn instanceof HTMLButtonElement) ||
  !(settingsProvider instanceof HTMLSelectElement) ||
  !(settingsKey instanceof HTMLInputElement) ||
  !(settingsModel instanceof HTMLInputElement) ||
  !(settingsPrompt instanceof HTMLTextAreaElement) ||
  !(settingsOpacity instanceof HTMLInputElement) ||
  !(settingsOpacityValue instanceof HTMLElement) ||
  !(settingsColor instanceof HTMLInputElement) ||
  !(settingsSwatches instanceof HTMLElement) ||
  !(settingsStatus instanceof HTMLElement) ||
  !(notesCloseBtn instanceof HTMLButtonElement) ||
  !(removeAttachmentBtn instanceof HTMLButtonElement) ||
  !(attachmentThumb instanceof HTMLImageElement) ||
  !(notesListEl instanceof HTMLElement) ||
  !(answerEl instanceof HTMLElement) ||
  !(answerNav instanceof HTMLElement) ||
  !(answerUpBtn instanceof HTMLButtonElement) ||
  !(answerDownBtn instanceof HTMLButtonElement) ||
  !(aiMetaEl instanceof HTMLElement) ||
  !(aiStatusEl instanceof HTMLElement) ||
  !(spinnerEl instanceof HTMLElement)
) {
  throw new Error("Missing UI elements.");
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

let streamingAnswer = "";
let isStreaming = false;
let lastFullAnswer = ""; // for copy button
let lastPrompt = ""; // for save-note
let lastProvider = "";
let lastModel = "";
let attachedImage: string | null = null; // screenshot data URL, if attached
let lastAttempt: { prompt: string; image?: string } | null = null; // for Retry

// ---------------------------------------------------------------------------
// UI helpers
// ---------------------------------------------------------------------------

const setUi = (status: StatusPayload) => {
  document.body.dataset.enabled = status.effectiveProtection ? "on" : "off";
  document.body.dataset.collapsed = status.collapsed ? "on" : "off";
  collapseBtn.dataset.state = status.effectiveProtection ? "on" : "off";
  collapseLabel.textContent = "Hide";

  supportDot.dataset.level = status.protectionSupport;
  nubDot.dataset.level = status.protectionSupport;
  let tooltip = status.protectionDetail;
  if (status.protectionError) {
    tooltip = `Protection failed to apply: ${status.protectionError}`;
  } else if (
    status.effectiveProtection &&
    status.protectionSupport !== "full"
  ) {
    tooltip = `Stealth ON but NOT reliable here — you may still be visible. ${status.protectionDetail}`;
  }
  collapseBtn.title = tooltip;

  // Reflect click-through (mouse pass-through) state in the toggle + hint.
  clickBtn.dataset.active = status.clickThrough ? "on" : "off";
  clickHint.style.display = status.clickThrough ? "block" : "none";
};

// --- Appearance: background colour + opacity ------------------------------

const DEFAULT_THEME = "#282a36";
const rootStyle = document.documentElement.style;

const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return { r: 40, g: 42, b: 54 }; // default charcoal
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};

// Paint the panel/nub background in the chosen colour at an opacity-scaled
// alpha, and flip the text colour to whatever stays readable on it. Done in
// CSS because Electron's setOpacity is a no-op on transparent windows.
const applyAppearance = (bgHex: string, opacity: number) => {
  const { r, g, b } = hexToRgb(bgHex || DEFAULT_THEME);
  const o = Math.min(1, Math.max(0.3, Number.isFinite(opacity) ? opacity : 1));
  const top = (0.9 * o).toFixed(3);
  const bottom = Math.max(0, 0.9 * o - 0.18).toFixed(3);
  rootStyle.setProperty(
    "--panel-bg",
    `linear-gradient(150deg, rgba(${r}, ${g}, ${b}, ${top}), rgba(${r}, ${g}, ${b}, ${bottom}))`,
  );

  // Relative luminance → choose dark text on light backgrounds, light on dark.
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const dark = lum < 0.55;
  rootStyle.setProperty("--text", dark ? "rgba(255,255,255,0.94)" : "rgba(12,14,20,0.96)");
  rootStyle.setProperty("--muted", dark ? "rgba(255,255,255,0.62)" : "rgba(12,14,20,0.6)");
};

const updateAiMeta = (config: AiConfigPayload) => {
  let providerLabel: string;
  if (config.provider === "anthropic") {
    providerLabel = "Claude";
  } else if (config.provider === "ollama") {
    providerLabel = "Ollama";
  } else {
    providerLabel = "OpenRouter";
  }
  const modelLabel = config.model ? config.model : "model unset";
  aiMetaEl.textContent = `AI: ${providerLabel} | ${modelLabel}`;

  const needsKey = config.provider !== "ollama" && !config.apiKeyConfigured;
  if (!config.model || needsKey) {
    aiStatusEl.textContent = needsKey ? "Set API key" : "Set model";
    return;
  }
  aiStatusEl.textContent = "Ready";
};

const setBusy = (isBusy: boolean) => {
  document.body.dataset.busy = isBusy ? "on" : "off";
  askBtn.disabled = isBusy;
  promptInput.disabled = isBusy;
  clearBtn.disabled = isBusy;
  // Show stop button during busy, hide ask button
  askBtn.style.display = isBusy ? "none" : "";
  stopBtn.style.display = isBusy ? "" : "none";
  // Spinner
  spinnerEl.style.display = isBusy ? "inline-block" : "none";
};

const renderMarkdown = (text: string) => {
  try {
    return marked.parse(text) as string;
  } catch {
    return text;
  }
};

// Show the up/down nav arrows only when the answer actually overflows and the
// answer view is showing (not notes/settings).
const updateAnswerNav = () => {
  const view = document.body.dataset.view;
  const inAnswerView = !view || view === "answer";
  const overflowing = answerEl.scrollHeight > answerEl.clientHeight + 4;
  answerNav.style.display = inAnswerView && overflowing ? "flex" : "none";
};

const setAnswer = (
  message: string,
  tone: "ok" | "error" | "idle" = "ok",
  isMarkdown = false,
) => {
  answerEl.dataset.state = tone;
  if (isMarkdown && tone === "ok") {
    answerEl.innerHTML = renderMarkdown(message);
  } else {
    answerEl.textContent = message;
  }
  // Auto-scroll to bottom
  answerEl.scrollTop = answerEl.scrollHeight;
  updateAnswerNav();
};

// --- View switching (answer <-> notes) -------------------------------------

const showAnswerView = () => {
  document.body.dataset.view = "answer";
  notesBtn.dataset.active = "off";
  settingsBtn.dataset.active = "off";
  updateAnswerNav();
};

const showNotesView = () => {
  document.body.dataset.view = "notes";
  notesBtn.dataset.active = "on";
  settingsBtn.dataset.active = "off";
  updateAnswerNav();
};

const showSettingsView = () => {
  document.body.dataset.view = "settings";
  notesBtn.dataset.active = "off";
  settingsBtn.dataset.active = "on";
  updateAnswerNav();
};

// --- Screenshot attachment --------------------------------------------------

// Attach a screenshot: store it and show the preview strip.
const setAttachment = (dataUrl: string) => {
  attachedImage = dataUrl;
  attachmentThumb.src = dataUrl;
  document.body.dataset.attached = "on";
  screenshotBtn.dataset.active = "on";
};

// Drop any attached screenshot and hide the preview strip.
const clearAttachment = () => {
  attachedImage = null;
  attachmentThumb.removeAttribute("src");
  document.body.dataset.attached = "off";
  screenshotBtn.dataset.active = "off";
};

// Capture the screen; returns a data URL or null (and shows the error).
const captureOrError = async (): Promise<string | null> => {
  const result = await window.ghostless.captureScreen();
  if (!result.ok || !result.dataUrl) {
    showAnswerView();
    setAnswer(result.error ?? "Could not capture the screen.", "error");
    return null;
  }
  return result.dataUrl;
};

// --- Notes panel ------------------------------------------------------------

// Format a note's timestamp for display; never throws on a bad value.
const formatDate = (ms: number) => {
  try {
    return new Date(ms).toLocaleString();
  } catch {
    return "";
  }
};

const renderNotes = (notes: Note[]) => {
  notesListEl.innerHTML = "";
  if (notes.length === 0) {
    const empty = document.createElement("div");
    empty.className = "notes-empty";
    empty.textContent = "No saved notes yet. Answer something, then press Save.";
    notesListEl.appendChild(empty);
    return;
  }

  for (const note of notes) {
    const item = document.createElement("div");
    item.className = "note-item";

    const prompt = document.createElement("div");
    prompt.className = "note-prompt";
    prompt.textContent = note.prompt || "(screenshot)";

    const answer = document.createElement("div");
    answer.className = "note-answer";
    answer.textContent = note.answer;

    const foot = document.createElement("div");
    foot.className = "note-foot";

    const date = document.createElement("span");
    date.className = "note-date";
    date.textContent = formatDate(note.createdAt);

    const buttons = document.createElement("div");
    buttons.className = "note-buttons";

    const copyNoteBtn = document.createElement("button");
    copyNoteBtn.className = "ghost";
    copyNoteBtn.textContent = "Copy";
    copyNoteBtn.addEventListener("click", () => {
      void copyText(note.answer);
      copyNoteBtn.textContent = "Copied!";
      setTimeout(() => {
        copyNoteBtn.textContent = "Copy";
      }, 1200);
    });

    const deleteNoteBtn = document.createElement("button");
    deleteNoteBtn.className = "ghost";
    deleteNoteBtn.textContent = "Delete";
    deleteNoteBtn.addEventListener("click", async () => {
      const res = await window.ghostless.deleteNote(note.id);
      renderNotes(res.notes);
    });

    buttons.appendChild(copyNoteBtn);
    buttons.appendChild(deleteNoteBtn);
    foot.appendChild(date);
    foot.appendChild(buttons);

    item.appendChild(prompt);
    item.appendChild(answer);
    item.appendChild(foot);
    notesListEl.appendChild(item);
  }
};

const openNotes = async () => {
  showNotesView();
  const res = await window.ghostless.listNotes();
  renderNotes(res.notes);
};

// Clipboard helper with a textarea fallback for locked-down environments.
const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
};

// --- Settings panel ---------------------------------------------------------

const formatOpacity = (value: number) => `${Math.round(value * 100)}%`;

// Load saved settings into the form and show the panel.
const openSettings = async () => {
  showSettingsView();
  const s = await window.ghostless.getSettings();
  settingsProvider.value = s.provider ?? "";
  settingsKey.value = s.apiKey ?? "";
  settingsKey.type = "password";
  settingsShowKeyBtn.textContent = "Show";
  settingsModel.value = s.model ?? "";
  settingsPrompt.value = s.systemPrompt ?? "";
  const opacity = typeof s.opacity === "number" ? s.opacity : 1;
  settingsOpacity.value = String(opacity);
  settingsOpacityValue.textContent = formatOpacity(opacity);
  settingsColor.value = s.theme || DEFAULT_THEME;
  settingsStatus.textContent = "";
};

// Save the form back to the main process and refresh the header.
const saveSettings = async () => {
  const provider = settingsProvider.value;
  const payload: Partial<AppSettingsPayload> = {
    provider: (provider === "" ? "" : (provider as AiProvider)),
    apiKey: settingsKey.value.trim(),
    model: settingsModel.value.trim(),
    systemPrompt: settingsPrompt.value,
    opacity: Number(settingsOpacity.value),
    theme: settingsColor.value,
  };
  const result = await window.ghostless.saveSettings(payload);
  if (result.ok) {
    updateAiMeta(result.config);
    applyAppearance(settingsColor.value, Number(settingsOpacity.value));
    settingsStatus.textContent = "Saved.";
    setTimeout(() => {
      if (document.body.dataset.view === "settings") {
        settingsStatus.textContent = "";
      }
    }, 2000);
  } else {
    settingsStatus.textContent = result.error ?? "Could not save settings.";
  }
};

// ---------------------------------------------------------------------------
// Ask handler
// ---------------------------------------------------------------------------

// Shared ask path used by the Ask button and by "Read screen".
const runAsk = async (prompt: string, imageDataUrl?: string) => {
  // Remember this attempt so a failed request can be retried without retyping.
  lastAttempt = { prompt, image: imageDataUrl };
  showAnswerView();
  setBusy(true);
  // Hand focus back to the app the user came from the moment they send, so they
  // can keep typing there while the answer streams into ghostless.
  void window.ghostless.returnFocus();
  aiStatusEl.textContent = "Thinking...";
  streamingAnswer = "";
  setAnswer("", "idle");
  copyBtn.style.display = "none";
  saveBtn.style.display = "none";
  retryBtn.style.display = "none";

  const result: AskResult = await window.ghostless.ask(prompt, imageDataUrl);

  if (result.ok && result.answer) {
    lastFullAnswer = result.answer.trim();
    lastPrompt = prompt;
    setAnswer(lastFullAnswer, "ok", true);
    aiStatusEl.textContent = "Ready";
    copyBtn.style.display = "";
    saveBtn.style.display = "";
    if (result.provider && result.model) {
      lastProvider = result.provider;
      lastModel = result.model;
      let label: string;
      if (result.provider === "anthropic") {
        label = "Claude";
      } else if (result.provider === "ollama") {
        label = "Ollama";
      } else {
        label = "OpenRouter";
      }
      aiMetaEl.textContent = `AI: ${label} | ${result.model}`;
    }
    // Clear input and any attached screenshot after a successful ask
    promptInput.value = "";
    clearAttachment();
  } else {
    setAnswer(
      result.error ?? "Something went wrong while asking the assistant.",
      "error",
    );
    aiStatusEl.textContent = "Error";
    // Offer a one-click retry of the same prompt (+ image).
    retryBtn.style.display = "";
  }

  setBusy(false);
};

const handleAsk = async () => {
  const prompt = promptInput.value.trim();
  if (!prompt && !attachedImage) {
    setAnswer("Type a prompt to ask the assistant.", "error");
    return;
  }
  await runAsk(prompt, attachedImage ?? undefined);
};

// ---------------------------------------------------------------------------
// Streaming event handlers
// ---------------------------------------------------------------------------

window.ghostless.onAskStreamStart(() => {
  isStreaming = true;
  streamingAnswer = "";
});

window.ghostless.onAskChunk((chunk: string) => {
  if (!isStreaming) return;
  streamingAnswer += chunk;
  // Render markdown in real-time as chunks arrive
  answerEl.innerHTML = renderMarkdown(streamingAnswer);
  answerEl.scrollTop = answerEl.scrollHeight;
  updateAnswerNav();
});

window.ghostless.onAskStreamEnd(() => {
  isStreaming = false;
  updateAnswerNav();
});

window.ghostless.onHistoryCleared(() => {
  showAnswerView();
  setAnswer("Conversation history cleared.", "idle");
  lastFullAnswer = "";
  copyBtn.style.display = "none";
  saveBtn.style.display = "none";
  retryBtn.style.display = "none";
});

// ---------------------------------------------------------------------------
// Button event handlers
// ---------------------------------------------------------------------------

collapseBtn.addEventListener("click", async () => {
  const status = await window.ghostless.toggleCollapse();
  setUi(status);
});

nubExpand.addEventListener("click", async () => {
  const status = await window.ghostless.toggleCollapse();
  setUi(status);
});

// ✕ close button — quits the whole app.
closeBtn.addEventListener("click", async () => {
  await window.ghostless.quitApp();
});

askBtn.addEventListener("click", async () => {
  await handleAsk();
});

stopBtn.addEventListener("click", async () => {
  await window.ghostless.stopRequest();
  aiStatusEl.textContent = "Stopped";
});

retryBtn.addEventListener("click", async () => {
  if (!lastAttempt) return;
  await runAsk(lastAttempt.prompt, lastAttempt.image);
});

promptInput.addEventListener("keydown", async (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    await handleAsk();
  } else if (event.key === "Escape") {
    // Esc = done here for now: hand focus back to the app you came from.
    event.preventDefault();
    void window.ghostless.returnFocus();
  }
});

clearBtn.addEventListener("click", async () => {
  promptInput.value = "";
  clearAttachment();
  showAnswerView();
  await window.ghostless.clearHistory();
  setAnswer("History cleared. Ask another prompt.", "idle");
  lastFullAnswer = "";
  copyBtn.style.display = "none";
  saveBtn.style.display = "none";
  retryBtn.style.display = "none";
});

copyBtn.addEventListener("click", async () => {
  if (!lastFullAnswer) return;
  await copyText(lastFullAnswer);
  const original = copyBtn.textContent;
  copyBtn.textContent = "Copied!";
  setTimeout(() => {
    copyBtn.textContent = original;
  }, 1500);
});

// --- Save note ---
saveBtn.addEventListener("click", async () => {
  if (!lastFullAnswer) return;
  const result = await window.ghostless.saveNote({
    prompt: lastPrompt,
    answer: lastFullAnswer,
    provider: lastProvider,
    model: lastModel,
  });
  const original = saveBtn.textContent;
  saveBtn.textContent = result.ok ? "Saved!" : "Nothing to save";
  setTimeout(() => {
    saveBtn.textContent = original;
  }, 1500);
});

// --- Screenshot: capture and attach to the next question ---
const takeScreenshot = async () => {
  aiStatusEl.textContent = "Capturing...";
  const dataUrl = await captureOrError();
  aiStatusEl.textContent = "Ready";
  if (dataUrl) {
    setAttachment(dataUrl);
    promptInput.focus();
  }
};

screenshotBtn.addEventListener("click", async () => {
  await takeScreenshot();
});

removeAttachmentBtn.addEventListener("click", () => {
  clearAttachment();
});

// --- Read screen (OCR-style): capture and ask the model to transcribe text ---
const readScreen = async () => {
  aiStatusEl.textContent = "Capturing...";
  const dataUrl = await captureOrError();
  if (!dataUrl) {
    aiStatusEl.textContent = "Error";
    return;
  }
  const prompt = await window.ghostless.getReadScreenPrompt();
  await runAsk(prompt, dataUrl);
};

readBtn.addEventListener("click", async () => {
  await readScreen();
});

// --- Notes panel open/close ---
clickBtn.addEventListener("click", async () => {
  const status = await window.ghostless.toggleClickThrough();
  setUi(status);
});

notesBtn.addEventListener("click", async () => {
  if (document.body.dataset.view === "notes") {
    showAnswerView();
  } else {
    await openNotes();
  }
});

notesCloseBtn.addEventListener("click", () => {
  showAnswerView();
});

// --- Settings panel open/close/save ---
settingsBtn.addEventListener("click", async () => {
  if (document.body.dataset.view === "settings") {
    showAnswerView();
  } else {
    await openSettings();
  }
});

settingsCloseBtn.addEventListener("click", () => {
  showAnswerView();
});

settingsSaveBtn.addEventListener("click", async () => {
  await saveSettings();
});

settingsShowKeyBtn.addEventListener("click", () => {
  const show = settingsKey.type === "password";
  settingsKey.type = show ? "text" : "password";
  settingsShowKeyBtn.textContent = show ? "Hide" : "Show";
});

settingsOpacity.addEventListener("input", () => {
  settingsOpacityValue.textContent = formatOpacity(Number(settingsOpacity.value));
  applyAppearance(settingsColor.value, Number(settingsOpacity.value));
});

settingsColor.addEventListener("input", () => {
  applyAppearance(settingsColor.value, Number(settingsOpacity.value));
});

// Preset swatches: set the colour picker and live-preview immediately.
settingsSwatches.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const color = target.dataset.color;
  if (!color) return;
  settingsColor.value = color;
  applyAppearance(color, Number(settingsOpacity.value));
});

// --- Answer nav arrows: scroll the answer box by ~a page ---
const scrollAnswer = (direction: 1 | -1) => {
  answerEl.scrollBy({
    top: direction * Math.round(answerEl.clientHeight * 0.85),
    behavior: "smooth",
  });
};

answerUpBtn.addEventListener("click", () => scrollAnswer(-1));
answerDownBtn.addEventListener("click", () => scrollAnswer(1));

// The answer box resizes with the window — re-check whether arrows are needed.
window.addEventListener("resize", updateAnswerNav);

// --- Global-shortcut triggers from the main process ---
window.ghostless.onTriggerScreenshot(() => {
  void takeScreenshot();
});

window.ghostless.onTriggerReadScreen(() => {
  void readScreen();
});

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------

const init = async () => {
  const status = await window.ghostless.getStatus();
  setUi(status);

  const aiConfig = await window.ghostless.getAiConfig();
  updateAiMeta(aiConfig);

  // Apply the saved appearance (background colour + opacity) on startup.
  const saved = await window.ghostless.getSettings();
  applyAppearance(saved.theme || DEFAULT_THEME, saved.opacity ?? 1);

  setAnswer("Ask anything. Enter to send, Shift+Enter for a new line.", "idle");

  // Initial button/view state
  stopBtn.style.display = "none";
  retryBtn.style.display = "none";
  copyBtn.style.display = "none";
  saveBtn.style.display = "none";
  spinnerEl.style.display = "none";
  clearAttachment();
  showAnswerView();

  // First-run convenience: if there's no API key yet, drop the user straight
  // into Settings so they can paste one without hunting for the button.
  // Note: we deliberately do NOT focus anything on launch. ghostless is a
  // non-activating overlay — it must never steal focus from the app the user is
  // working in (e.g. a chat they're typing in). Focus happens only when they
  // click into ghostless.
  const needsKey = aiConfig.provider !== "ollama" && !aiConfig.apiKeyConfigured;
  if (needsKey) {
    await openSettings();
  }
};

// Clicking an empty part of the panel (not a button, field, link or the answer
// text) focuses the prompt, so a single click into ghostless lets you type.
document.querySelector(".panel")?.addEventListener("mousedown", (event) => {
  if (document.body.dataset.view !== "answer") return;
  const t = event.target;
  if (
    t instanceof HTMLElement &&
    !t.closest("button, textarea, input, select, a, .answer, .answer-nav")
  ) {
    promptInput.focus();
  }
});

window.ghostless.onStatus((status) => {
  setUi(status);
});

void init();

export {};
