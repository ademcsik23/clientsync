"use client";

import { useEffect, useRef, useState } from "react";

type Note = {
  id: string;
  videoId: string;
  timestampSeconds: number | null;
  general: boolean;
  text: string;
  createdAt: string;
  updatedAt: string;
};

// The old googleapis sample bucket now returns 403 (confirmed via curl -I),
// which is why the video stayed black. MDN's CC0 sample clip serves with the
// right content-type, Accept-Ranges, and CORS headers, so it actually plays.
const VIDEO_URL =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

/** "42" or "0:42" or "1:05" -> seconds. Returns null if unparseable. */
function parseTimestamp(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (trimmed.includes(":")) {
    const [minStr, secStr] = trimmed.split(":");
    const min = Number(minStr);
    const sec = Number(secStr);
    if (!Number.isFinite(min) || !Number.isFinite(sec) || min < 0 || sec < 0 || sec >= 60) {
      return null;
    }
    return min * 60 + sec;
  }

  const seconds = Number(trimmed);
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  return seconds;
}

function formatTimestamp(totalSeconds: number | null): string {
  if (totalSeconds === null) return "General";
  const whole = Math.floor(totalSeconds);
  const min = Math.floor(whole / 60);
  const sec = whole % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

export default function Home() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New-note form state
  const [newTimestamp, setNewTimestamp] = useState("");
  const [newText, setNewText] = useState("");
  const [newGeneral, setNewGeneral] = useState(false);

  // Furthest point the trainer has actually played to (Story 1 AC3)
  const [watchedUntil, setWatchedUntil] = useState(0);
  const lastTimeRef = useRef(0);

  // Which note is being edited, and its draft values
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTimestamp, setEditTimestamp] = useState("");
  const [editText, setEditText] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);

  async function loadNotes() {
    setLoading(true);
    try {
      const res = await fetch("/api/notes");
      if (!res.ok) throw new Error("Failed to load notes");
      const data = await res.json();
      setNotes(data);
    } catch (err) {
      setError("Could not load notes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotes();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!newText.trim()) {
      setError("Note text can't be empty.");
      return;
    }

    let body;
    if (newGeneral) {
      body = { general: true, text: newText.trim() };
    } else {
      const timestampSeconds = parseTimestamp(newTimestamp);
      if (timestampSeconds === null) {
        setError("Enter a timestamp like 0:42, or check \"General note\".");
        return;
      }
      body = { timestampSeconds, watchedUntilSeconds: watchedUntil, text: newText.trim() };
    }

    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Failed to create note.");
      return;
    }

    setNewTimestamp("");
    setNewText("");
    setNewGeneral(false);
    await loadNotes();
  }

  function startEdit(note: Note) {
    setEditingId(note.id);
    setEditTimestamp(note.general ? "" : formatTimestamp(note.timestampSeconds));
    setEditText(note.text);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditTimestamp("");
    setEditText("");
  }

  async function handleUpdate(e: React.FormEvent, id: string) {
    e.preventDefault();
    setError(null);

    if (!editText.trim()) {
      setError("Note text can't be empty.");
      return;
    }

    // A general note can stay general (leave the time blank) or get a timestamp added
    let body;
    if (editTimestamp.trim() === "") {
      body = { text: editText.trim() };
    } else {
      const timestampSeconds = parseTimestamp(editTimestamp);
      if (timestampSeconds === null) {
        setError("Enter a timestamp like 0:42 or 42 (seconds).");
        return;
      }
      body = { timestampSeconds, watchedUntilSeconds: watchedUntil, text: editText.trim() };
    }

    const res = await fetch(`/api/notes/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Failed to update note.");
      return;
    }

    cancelEdit();
    await loadNotes();
  }

  async function handleDelete(id: string) {
    setError(null);
    const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Failed to delete note.");
      return;
    }
    await loadNotes();
  }

  function useCurrentVideoTime() {
    const current = videoRef.current?.currentTime ?? 0;
    setNewTimestamp(formatTimestamp(current));
  }

  return (
    <main>
      <h1>Check-in video feedback</h1>
      <p className="subtitle">
        Add timestamped notes while reviewing the client&apos;s video. (No login this week —
        single trainer, single demo video.)
      </p>

      <video
        ref={videoRef}
        controls
        src={VIDEO_URL}
        onTimeUpdate={() => {
          // Only count time that actually played. timeupdate fires every ~0.25s during
          // playback, so a jump bigger than that means the scrubber was dragged ahead.
          const v = videoRef.current;
          if (!v) return;
          const step = v.currentTime - lastTimeRef.current;
          if (step > 0 && step < 1.5) {
            setWatchedUntil((prev) => Math.max(prev, v.currentTime));
          }
          lastTimeRef.current = v.currentTime;
        }}
      />
      <div className="video-controls-row">
        <button type="button" onClick={useCurrentVideoTime}>
          Use current video time
        </button>
      </div>

      <form className="note-form" onSubmit={handleCreate}>
        <input
          className="ts-input"
          placeholder="0:42"
          value={newTimestamp}
          onChange={(e) => setNewTimestamp(e.target.value)}
          aria-label="Timestamp"
          disabled={newGeneral}
        />
        <label>
          <input
            type="checkbox"
            checked={newGeneral}
            onChange={(e) => setNewGeneral(e.target.checked)}
          />{" "}
          General note
        </label>
        <input
          className="text-input"
          placeholder="knees caving on rep 3"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          aria-label="Note text"
        />
        <button type="submit" className="primary">
          Add note
        </button>
      </form>
      {error && <p className="error">{error}</p>}

      <h2>Notes ({notes.length})</h2>
      {loading ? (
        <p className="empty">Loading…</p>
      ) : notes.length === 0 ? (
        <p className="empty">No notes yet. Add one above.</p>
      ) : (
        <ul className="note-list">
          {notes.map((note) =>
            editingId === note.id ? (
              <li key={note.id} className="note">
                <form className="edit-row" onSubmit={(e) => handleUpdate(e, note.id)}>
                  <input
                    className="ts-input"
                    value={editTimestamp}
                    onChange={(e) => setEditTimestamp(e.target.value)}
                    aria-label="Edit timestamp"
                  />
                  <input
                    className="text-input"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    aria-label="Edit note text"
                  />
                  <div className="note-actions">
                    <button type="submit" className="primary">
                      Save
                    </button>
                    <button type="button" onClick={cancelEdit}>
                      Cancel
                    </button>
                  </div>
                </form>
              </li>
            ) : (
              <li key={note.id} className="note">
                <span className="note-time">{formatTimestamp(note.timestampSeconds)}</span>
                <span className="note-text">{note.text}</span>
                <div className="note-actions">
                  <button type="button" onClick={() => startEdit(note)}>
                    Edit
                  </button>
                  <button type="button" className="danger" onClick={() => handleDelete(note.id)}>
                    Delete
                  </button>
                </div>
              </li>
            )
          )}
        </ul>
      )}
    </main>
  );
}
