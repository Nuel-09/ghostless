// ---------------------------------------------------------------------------
// notes.ts — a tiny "database without a database".
//
// We don't want to ship or run a real database (SQLite, Postgres, etc.) for a
// lightweight desktop overlay. Instead we treat a single JSON file as a small
// document store:
//
//   * one file:  <userData>/notes.json   (per-user app data dir, survives updates)
//   * one record per saved answer, each with a stable id + timestamp
//   * reads are defensive — a corrupt or hand-edited file never crashes the app,
//     it just yields the records that still parse
//   * writes are atomic — we write a temp file then rename over the real one, so
//     a crash mid-write can't leave a half-written (corrupt) notes file
//   * the list is capped so the file can't grow without bound
//
// This gives us the useful parts of a database (durable, structured, queryable
// in memory) with none of the operational weight.
// ---------------------------------------------------------------------------

import { app } from "electron";
import * as fs from "fs";
import * as path from "path";

export type Note = {
  id: string;
  createdAt: number; // epoch ms
  prompt: string;
  answer: string;
  provider?: string;
  model?: string;
};

export type NewNote = {
  prompt?: string;
  answer?: string;
  provider?: string;
  model?: string;
};

// Keep at most this many notes. Oldest fall off the end.
const MAX_NOTES = 500;

const notesFilePath = (): string =>
  path.join(app.getPath("userData"), "notes.json");

const isNote = (value: unknown): value is Note => {
  if (typeof value !== "object" || value === null) return false;
  const n = value as Record<string, unknown>;
  return (
    typeof n.id === "string" &&
    typeof n.createdAt === "number" &&
    typeof n.answer === "string" &&
    typeof n.prompt === "string"
  );
};

/** Read all notes. Never throws — a missing/corrupt file yields []. */
export const loadNotes = (): Note[] => {
  try {
    const file = notesFilePath();
    if (!fs.existsSync(file)) return [];
    const raw = fs.readFileSync(file, "utf-8");
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isNote);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[ghostless] Could not read notes: ${message}`);
    return [];
  }
};

/** Atomic write: temp file + rename, so a crash can't corrupt notes.json. */
const writeNotes = (notes: Note[]): void => {
  const file = notesFilePath();
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(notes, null, 2), "utf-8");
  fs.renameSync(tmp, file);
};

/** Save a new note at the top of the list and return the updated list. */
export const saveNote = (input: NewNote): Note[] => {
  const notes = loadNotes();
  const note: Note = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    prompt: (input.prompt ?? "").trim(),
    answer: (input.answer ?? "").trim(),
    provider: input.provider,
    model: input.model,
  };
  const next = [note, ...notes].slice(0, MAX_NOTES);
  writeNotes(next);
  return next;
};

/** Delete one note by id and return the updated list. */
export const deleteNote = (id: string): Note[] => {
  const next = loadNotes().filter((n) => n.id !== id);
  writeNotes(next);
  return next;
};
