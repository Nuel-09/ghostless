import { contextBridge, ipcRenderer } from "electron";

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

const api = {
  // --- Protection & window controls ---
  toggleProtection: () =>
    ipcRenderer.invoke("toggle-protection") as Promise<StatusPayload>,
  toggleCollapse: () =>
    ipcRenderer.invoke("toggle-collapse") as Promise<StatusPayload>,
  toggleAutoHide: () =>
    ipcRenderer.invoke("toggle-auto-hide") as Promise<StatusPayload>,
  toggleClickThrough: () =>
    ipcRenderer.invoke("toggle-click-through") as Promise<StatusPayload>,
  getStatus: () =>
    ipcRenderer.invoke("get-status") as Promise<StatusPayload>,

  // --- AI ---
  getAiConfig: () =>
    ipcRenderer.invoke("get-ai-config") as Promise<AiConfigPayload>,
  ask: (prompt: string) =>
    ipcRenderer.invoke("ask", prompt) as Promise<AskResult>,
  stopRequest: () =>
    ipcRenderer.invoke("stop-request") as Promise<{ ok: boolean; stopped: boolean }>,
  clearHistory: () =>
    ipcRenderer.invoke("clear-history") as Promise<{ ok: boolean }>,

  // --- Events from main process ---
  onStatus: (listener: (status: StatusPayload) => void) => {
    const wrapped = (
      _event: Electron.IpcRendererEvent,
      status: StatusPayload,
    ) => {
      listener(status);
    };
    ipcRenderer.on("status", wrapped);
    return () => ipcRenderer.removeListener("status", wrapped);
  },

  onAskChunk: (listener: (chunk: string) => void) => {
    const wrapped = (_event: Electron.IpcRendererEvent, chunk: string) => {
      listener(chunk);
    };
    ipcRenderer.on("ask-chunk", wrapped);
    return () => ipcRenderer.removeListener("ask-chunk", wrapped);
  },

  onAskStreamStart: (listener: () => void) => {
    const wrapped = () => listener();
    ipcRenderer.on("ask-stream-start", wrapped);
    return () => ipcRenderer.removeListener("ask-stream-start", wrapped);
  },

  onAskStreamEnd: (listener: () => void) => {
    const wrapped = () => listener();
    ipcRenderer.on("ask-stream-end", wrapped);
    return () => ipcRenderer.removeListener("ask-stream-end", wrapped);
  },

  onHistoryCleared: (listener: () => void) => {
    const wrapped = () => listener();
    ipcRenderer.on("history-cleared", wrapped);
    return () => ipcRenderer.removeListener("history-cleared", wrapped);
  },
};

contextBridge.exposeInMainWorld("clueless", api);
