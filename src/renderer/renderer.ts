declare global {
  interface Window {
    clueless: {
      toggleProtection: () => Promise<StatusPayload>;
      toggleCollapse: () => Promise<StatusPayload>;
      toggleAutoHide: () => Promise<StatusPayload>;
      toggleClickThrough: () => Promise<StatusPayload>;
      getStatus: () => Promise<StatusPayload>;
      getAiConfig: () => Promise<AiConfigPayload>;
      ask: (prompt: string) => Promise<AskResult>;
      stopRequest: () => Promise<{ ok: boolean; stopped: boolean }>;
      clearHistory: () => Promise<{ ok: boolean }>;
      onStatus: (listener: (status: StatusPayload) => void) => () => void;
      onAskChunk: (listener: (chunk: string) => void) => () => void;
      onAskStreamStart: (listener: () => void) => () => void;
      onAskStreamEnd: (listener: () => void) => () => void;
      onHistoryCleared: (listener: () => void) => () => void;
    };
  }
}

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
const nubExpand = document.getElementById("nub-expand");
const promptInput = document.getElementById("prompt-input");
const askBtn = document.getElementById("ask-button");
const stopBtn = document.getElementById("stop-button");
const clearBtn = document.getElementById("clear-button");
const copyBtn = document.getElementById("copy-button");
const answerEl = document.getElementById("answer");
const aiMetaEl = document.getElementById("ai-meta");
const aiStatusEl = document.getElementById("ai-status");
const spinnerEl = document.getElementById("spinner");

if (
  !(collapseLabel instanceof HTMLElement) ||
  !(supportDot instanceof HTMLElement) ||
  !(nubDot instanceof HTMLElement) ||
  !(collapseBtn instanceof HTMLButtonElement) ||
  !(nubExpand instanceof HTMLButtonElement) ||
  !(promptInput instanceof HTMLTextAreaElement) ||
  !(askBtn instanceof HTMLButtonElement) ||
  !(stopBtn instanceof HTMLButtonElement) ||
  !(clearBtn instanceof HTMLButtonElement) ||
  !(copyBtn instanceof HTMLButtonElement) ||
  !(answerEl instanceof HTMLElement) ||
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
};

// ---------------------------------------------------------------------------
// Ask handler
// ---------------------------------------------------------------------------

const handleAsk = async () => {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    setAnswer("Type a prompt to ask the assistant.", "error");
    return;
  }

  setBusy(true);
  aiStatusEl.textContent = "Thinking...";
  streamingAnswer = "";
  setAnswer("", "idle");

  const result: AskResult = await window.clueless.ask(prompt);

  if (result.ok && result.answer) {
    lastFullAnswer = result.answer.trim();
    setAnswer(lastFullAnswer, "ok", true);
    aiStatusEl.textContent = "Ready";
    copyBtn.style.display = "";
    if (result.provider && result.model) {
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
    // Clear input after successful ask
    promptInput.value = "";
  } else {
    setAnswer(
      result.error ?? "Something went wrong while asking the assistant.",
      "error",
    );
    aiStatusEl.textContent = "Error";
  }

  setBusy(false);
};

// ---------------------------------------------------------------------------
// Streaming event handlers
// ---------------------------------------------------------------------------

window.clueless.onAskStreamStart(() => {
  isStreaming = true;
  streamingAnswer = "";
});

window.clueless.onAskChunk((chunk: string) => {
  if (!isStreaming) return;
  streamingAnswer += chunk;
  // Render markdown in real-time as chunks arrive
  answerEl.innerHTML = renderMarkdown(streamingAnswer);
  answerEl.scrollTop = answerEl.scrollHeight;
});

window.clueless.onAskStreamEnd(() => {
  isStreaming = false;
});

window.clueless.onHistoryCleared(() => {
  setAnswer("Conversation history cleared.", "idle");
  lastFullAnswer = "";
  copyBtn.style.display = "none";
});

// ---------------------------------------------------------------------------
// Button event handlers
// ---------------------------------------------------------------------------

collapseBtn.addEventListener("click", async () => {
  const status = await window.clueless.toggleCollapse();
  setUi(status);
});

nubExpand.addEventListener("click", async () => {
  const status = await window.clueless.toggleCollapse();
  setUi(status);
});

askBtn.addEventListener("click", async () => {
  await handleAsk();
});

stopBtn.addEventListener("click", async () => {
  await window.clueless.stopRequest();
  aiStatusEl.textContent = "Stopped";
});

promptInput.addEventListener("keydown", async (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    await handleAsk();
  }
});

clearBtn.addEventListener("click", async () => {
  promptInput.value = "";
  await window.clueless.clearHistory();
  setAnswer("History cleared. Ask another prompt.", "idle");
  lastFullAnswer = "";
  copyBtn.style.display = "none";
});

copyBtn.addEventListener("click", async () => {
  if (!lastFullAnswer) return;
  try {
    await navigator.clipboard.writeText(lastFullAnswer);
    const original = copyBtn.textContent;
    copyBtn.textContent = "Copied!";
    setTimeout(() => {
      copyBtn.textContent = original;
    }, 1500);
  } catch {
    // Fallback
    const textarea = document.createElement("textarea");
    textarea.value = lastFullAnswer;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
    const original = copyBtn.textContent;
    copyBtn.textContent = "Copied!";
    setTimeout(() => {
      copyBtn.textContent = original;
    }, 1500);
  }
});

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------

const init = async () => {
  const status = await window.clueless.getStatus();
  setUi(status);

  const aiConfig = await window.clueless.getAiConfig();
  updateAiMeta(aiConfig);
  setAnswer("Ask anything. Enter to send, Shift+Enter for a new line.", "idle");

  // Hide stop button and copy button initially
  stopBtn.style.display = "none";
  copyBtn.style.display = "none";
  spinnerEl.style.display = "none";
};

window.clueless.onStatus((status) => {
  setUi(status);
});

void init();

export {};
