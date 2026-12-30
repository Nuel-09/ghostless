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
  quitApp: () => ipcRenderer.invoke("quit-app") as Promise<void>,
  returnFocus: () =>
    ipcRenderer.invoke("return-focus") as Promise<{ ok: boolean }>,

  // --- AI ---
  getAiConfig: () =>
    ipcRenderer.invoke("get-ai-config") as Promise<AiConfigPayload>,
  getSettings: () =>
    ipcRenderer.invoke("get-settings") as Promise<AppSettingsPayload>,
  saveSettings: (settings: Partial<AppSettingsPayload>) =>
    ipcRenderer.invoke("save-settings", settings) as Promise<SaveSettingsResult>,
  ask: (prompt: string, imageDataUrl?: string) =>
    ipcRenderer.invoke("ask", prompt, imageDataUrl) as Promise<AskResult>,
  stopRequest: () =>
    ipcRenderer.invoke("stop-request") as Promise<{ ok: boolean; stopped: boolean }>,
  clearHistory: () =>
    ipcRenderer.invoke("clear-history") as Promise<{ ok: boolean }>,

  // --- Screenshot / screen reading ---
  captureScreen: () =>
    ipcRenderer.invoke("capture-screen") as Promise<CaptureResult>,
  getReadScreenPrompt: () =>
    ipcRenderer.invoke("read-screen-prompt") as Promise<string>,

  // --- Notes store ---
  saveNote: (note: NewNote) =>
    ipcRenderer.invoke("save-note", note) as Promise<NotesResult>,
  listNotes: () => ipcRenderer.invoke("list-notes") as Promise<NotesResult>,
  deleteNote: (id: string) =>
    ipcRenderer.invoke("delete-note", id) as Promise<NotesResult>,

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

  onTriggerScreenshot: (listener: () => void) => {
    const wrapped = () => listener();
    ipcRenderer.on("trigger-screenshot", wrapped);
    return () => ipcRenderer.removeListener("trigger-screenshot", wrapped);
  },

  onTriggerReadScreen: (listener: () => void) => {
    const wrapped = () => listener();
    ipcRenderer.on("trigger-read-screen", wrapped);
    return () => ipcRenderer.removeListener("trigger-read-screen", wrapped);
  },
};

contextBridge.exposeInMainWorld("ghostless", api);
