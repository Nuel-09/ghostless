// ---------------------------------------------------------------------------
// settings.ts — small persisted settings (currently just the window position).
//
// Same "JSON file as a tiny store" approach as notes.ts: one file in the
// per-user app data dir, defensive reads (never throws), atomic writes.
// ---------------------------------------------------------------------------

import { app } from "electron";
import * as fs from "fs";
import * as path from "path";

export type WindowBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type AiProviderSetting = "openai-compatible" | "anthropic" | "ollama";

// User-editable app settings, set from the in-app Settings panel instead of
// editing .env or the source. Every field is optional: an unset field falls
// back to the matching env var, then to a built-in default (see main.ts).
export type AppSettings = {
  provider?: AiProviderSetting;
  apiKey?: string;
  model?: string;
  systemPrompt?: string;
  opacity?: number; // panel background opacity, 0.3–1
  theme?: string; // panel background colour, "#rrggbb"
};

const HEX_COLOUR = /^#[0-9a-fA-F]{6}$/;

type Settings = {
  windowBounds?: WindowBounds;
  app?: AppSettings;
};

const MIN_OPACITY = 0.3;
const MAX_OPACITY = 1;

/** Clamp an opacity to a safe, still-visible range; null if not a number. */
export const clampOpacity = (value: unknown): number | null => {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(MAX_OPACITY, Math.max(MIN_OPACITY, value));
};

const settingsPath = (): string =>
  path.join(app.getPath("userData"), "settings.json");

const isBounds = (value: unknown): value is WindowBounds => {
  if (typeof value !== "object" || value === null) return false;
  const b = value as Record<string, unknown>;
  return (
    typeof b.x === "number" &&
    typeof b.y === "number" &&
    typeof b.width === "number" &&
    typeof b.height === "number"
  );
};

const loadSettings = (): Settings => {
  try {
    const file = settingsPath();
    if (!fs.existsSync(file)) return {};
    const parsed: unknown = JSON.parse(fs.readFileSync(file, "utf-8"));
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Settings)
      : {};
  } catch {
    return {};
  }
};

const saveSettings = (settings: Settings): void => {
  try {
    const file = settingsPath();
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(settings, null, 2), "utf-8");
    fs.renameSync(tmp, file);
  } catch {
    // best-effort — a failed settings write must never crash the app
  }
};

/** The last saved window position/size, or null if none/invalid. */
export const loadWindowBounds = (): WindowBounds | null => {
  const bounds = loadSettings().windowBounds;
  return isBounds(bounds) ? bounds : null;
};

/** Persist the window position/size. */
export const saveWindowBounds = (bounds: WindowBounds): void => {
  const settings = loadSettings();
  settings.windowBounds = bounds;
  saveSettings(settings);
};

const VALID_PROVIDERS: AiProviderSetting[] = [
  "openai-compatible",
  "anthropic",
  "ollama",
];

// Coerce an untrusted object (from the renderer) into clean AppSettings,
// dropping anything of the wrong type so a bad payload can never corrupt
// the stored config.
const coerceAppSettings = (value: unknown): AppSettings => {
  const out: AppSettings = {};
  if (typeof value !== "object" || value === null) return out;
  const v = value as Record<string, unknown>;

  if (
    typeof v.provider === "string" &&
    (VALID_PROVIDERS as string[]).includes(v.provider)
  ) {
    out.provider = v.provider as AiProviderSetting;
  }
  if (typeof v.apiKey === "string") out.apiKey = v.apiKey.trim();
  if (typeof v.model === "string") out.model = v.model.trim();
  if (typeof v.systemPrompt === "string") {
    out.systemPrompt = v.systemPrompt.slice(0, 8000);
  }
  const opacity = clampOpacity(v.opacity);
  if (opacity !== null) out.opacity = opacity;
  if (typeof v.theme === "string" && HEX_COLOUR.test(v.theme)) {
    out.theme = v.theme.toLowerCase();
  }

  return out;
};

/** The saved app settings (provider/key/model/prompt/opacity), always valid. */
export const loadAppSettings = (): AppSettings =>
  coerceAppSettings(loadSettings().app);

/** Replace the saved app settings; returns the cleaned value that was stored. */
export const saveAppSettings = (next: unknown): AppSettings => {
  const clean = coerceAppSettings(next);
  const settings = loadSettings();
  settings.app = clean;
  saveSettings(settings);
  return clean;
};
