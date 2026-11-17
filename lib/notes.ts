import { promises as fs } from "fs";
import path from "path";

// A single placeholder video stands in for a real upload this week.
export const DEMO_VIDEO_ID = "demo-video-1";

export type Note = {
  id: string;
  videoId: string;
  timestampSeconds: number | null; // null when the note is marked general
  general: boolean;
  text: string;
  createdAt: string;
  updatedAt: string;
};

const DATA_FILE = path.join(process.cwd(), "data", "notes.json");

async function readAllNotes(): Promise<Note[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    return JSON.parse(raw) as Note[];
  } catch (err: any) {
    // First run, or someone deleted the file — start fresh.
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function writeAllNotes(notes: Note[]): Promise<void> {
  await fs.writeFile(DATA_FILE, JSON.stringify(notes, null, 2), "utf-8");
}

/** All notes for a video, sorted earliest-timestamp first. */
export async function getNotes(videoId: string = DEMO_VIDEO_ID): Promise<Note[]> {
  const notes = await readAllNotes();
  return notes
    .filter((n) => n.videoId === videoId)
    // general notes (no timestamp) go first, then earliest moment first
    .sort((a, b) => (a.timestampSeconds ?? -1) - (b.timestampSeconds ?? -1));
}

export async function createNote(input: {
  videoId?: string;
  timestampSeconds: number | null;
  general?: boolean;
  text: string;
}): Promise<Note> {
  const notes = await readAllNotes();
  const now = new Date().toISOString();
  const note: Note = {
    id: crypto.randomUUID(),
    videoId: input.videoId ?? DEMO_VIDEO_ID,
    timestampSeconds: input.general ? null : input.timestampSeconds,
    general: input.general === true,
    text: input.text,
    createdAt: now,
    updatedAt: now,
  };
  notes.push(note);
  await writeAllNotes(notes);
  return note;
}

export async function updateNote(
  id: string,
  patch: { timestampSeconds?: number; text?: string }
): Promise<Note | null> {
  const notes = await readAllNotes();
  const idx = notes.findIndex((n) => n.id === id);
  if (idx === -1) return null;

  const updated: Note = {
    ...notes[idx],
    // giving a general note a timestamp turns it into a normal timestamped note
    ...(patch.timestampSeconds !== undefined && { timestampSeconds: patch.timestampSeconds, general: false }),
    ...(patch.text !== undefined && { text: patch.text }),
    updatedAt: new Date().toISOString(),
  };
  notes[idx] = updated;
  await writeAllNotes(notes);
  return updated;
}

export async function deleteNote(id: string): Promise<boolean> {
  const notes = await readAllNotes();
  const next = notes.filter((n) => n.id !== id);
  if (next.length === notes.length) return false; // nothing removed
  await writeAllNotes(next);
  return true;
}
