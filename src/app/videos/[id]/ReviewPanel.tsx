"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatTimestamp, parseTimestamp } from "@/lib/time";
import { statusLabel } from "@/lib/videos";
import StatusIcon from "../../StatusIcon";

type Note = {
  id: string;
  timestamp_seconds: number | null;
  general: boolean;
  text: string;
};

type Props = {
  videoId: string;
  videoUrl: string | null;
  status: string;
  isTrainer: boolean;
  notes: Note[];
};

// Video player + feedback notes. Trainers can add, edit and delete notes and
// mark the video reviewed. Clients just read the notes and can jump to each moment.
export default function ReviewPanel({ videoId, videoUrl, status, isTrainer, notes }: Props) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  // New-note form
  const [newTimestamp, setNewTimestamp] = useState("");
  const [newText, setNewText] = useState("");
  const [newGeneral, setNewGeneral] = useState(false);

  // Editing a note
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTimestamp, setEditTimestamp] = useState("");
  const [editText, setEditText] = useState("");

  // Furthest point actually played (Story 1 AC3)
  const [watchedUntil, setWatchedUntil] = useState(0);
  const lastTimeRef = useRef(0);

  // For the tape strip under the video
  const [duration, setDuration] = useState(0);
  const [stamped, setStamped] = useState(false); // the "Reviewed" stamp after Mark reviewed
  const [currentTime, setCurrentTime] = useState(0);

  function handleTimeUpdate() {
    // timeupdate fires every ~0.25s while playing, so a bigger jump means
    // the scrubber was dragged ahead, and that doesn't count as watching
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    const step = v.currentTime - lastTimeRef.current;
    if (step > 0 && step < 1.5) {
      setWatchedUntil((prev) => Math.max(prev, v.currentTime));
    }
    lastTimeRef.current = v.currentTime;
  }

  function jumpTo(seconds: number | null) {
    if (seconds === null || !videoRef.current) return;
    videoRef.current.currentTime = seconds;
    videoRef.current.play();
  }

  function useCurrentVideoTime() {
    setNewTimestamp(formatTimestamp(videoRef.current?.currentTime ?? 0));
  }

  // Sends a request and shows the server's error message if it fails
  async function send(url: string, method: string, body?: object): Promise<boolean> {
    setError(null);
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong. Try again.");
      return false;
    }
    router.refresh(); // reload notes and status from the server
    return true;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newText.trim()) {
      setError("Note text can't be empty.");
      return;
    }

    let body;
    if (newGeneral) {
      body = { general: true, text: newText };
    } else {
      const timestampSeconds = parseTimestamp(newTimestamp);
      if (timestampSeconds === null) {
        setError('Enter a timestamp like 0:42, or check "General note".');
        return;
      }
      body = { timestampSeconds, watchedUntilSeconds: watchedUntil, text: newText };
    }

    if (await send(`/api/videos/${videoId}/notes`, "POST", body)) {
      setNewTimestamp("");
      setNewText("");
      setNewGeneral(false);
    }
  }

  function startEdit(note: Note) {
    setEditingId(note.id);
    setEditTimestamp(note.general ? "" : formatTimestamp(note.timestamp_seconds));
    setEditText(note.text);
  }

  async function handleUpdate(e: React.FormEvent, id: string) {
    e.preventDefault();
    if (!editText.trim()) {
      setError("Note text can't be empty.");
      return;
    }

    // Leaving the time blank keeps a general note general
    let body;
    if (editTimestamp.trim() === "") {
      body = { text: editText };
    } else {
      const timestampSeconds = parseTimestamp(editTimestamp);
      if (timestampSeconds === null) {
        setError("Enter a timestamp like 0:42 or 42 (seconds).");
        return;
      }
      body = { timestampSeconds, watchedUntilSeconds: watchedUntil, text: editText };
    }

    if (await send(`/api/notes/${id}`, "PUT", body)) setEditingId(null);
  }

  return (
    <>
      <div className="card video-card">
      {stamped && (
        <div className="stamp" role="status">
          Reviewed
        </div>
      )}
      {videoUrl ? (
        <video
          ref={videoRef}
          controls
          playsInline
          src={videoUrl}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={() => setDuration(videoRef.current?.duration ?? 0)}
        />
      ) : (
        <p className="error">This video couldn&apos;t be loaded. Try refreshing the page.</p>
      )}

      {/* Tape strip: how far the trainer has really watched (Story 1 AC3), and a marker per note */}
      {videoUrl && duration > 0 && (
        <div className="tape" aria-label="Video timeline with feedback markers">
          <div className="tape-track">
            {isTrainer && (
              <div className="tape-watched" style={{ width: `${Math.min(100, (watchedUntil / duration) * 100)}%` }} />
            )}
            <div className="tape-playhead" style={{ left: `${Math.min(100, (currentTime / duration) * 100)}%` }} />
            {notes
              .filter((n) => n.timestamp_seconds !== null)
              .map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className="tape-marker"
                  style={{ left: `${Math.min(100, ((n.timestamp_seconds ?? 0) / duration) * 100)}%` }}
                  onClick={() => jumpTo(n.timestamp_seconds)}
                  title={`${formatTimestamp(n.timestamp_seconds)}: ${n.text}`}
                  aria-label={`Jump to ${formatTimestamp(n.timestamp_seconds)}: ${n.text}`}
                />
              ))}
          </div>
          <div className="tape-labels">
            <span>0:00</span>
            {isTrainer && <span className="tape-watched-label">Watched to {formatTimestamp(watchedUntil)}</span>}
            <span>{formatTimestamp(duration)}</span>
          </div>
        </div>
      )}

      <div className="review-status-row">
        <span className={`status status-${status}`}>
          <StatusIcon tone={status} />
          {statusLabel(status)}
        </span>
        {isTrainer && status === "pending" && (
          <button
            type="button"
            className="primary"
            onClick={async () => {
              if (await send(`/api/videos/${videoId}/review`, "POST")) {
                setStamped(true);
                setTimeout(() => setStamped(false), 1800);
              }
            }}
          >
            Mark reviewed
          </button>
        )}
        {isTrainer && (
          <button type="button" onClick={useCurrentVideoTime}>
            Use current video time
          </button>
        )}
      </div>
      </div>

      {isTrainer && (
        <form className="card note-form" onSubmit={handleCreate}>
          <input
            className="ts-input"
            placeholder="0:42"
            value={newTimestamp}
            onChange={(e) => setNewTimestamp(e.target.value)}
            aria-label="Timestamp"
            disabled={newGeneral}
          />
          <label>
            <input type="checkbox" checked={newGeneral} onChange={(e) => setNewGeneral(e.target.checked)} />{" "}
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
      )}
      {error && <p className="error">{error}</p>}

      <h2 className="group-title">Feedback ({notes.length})</h2>
      {notes.length === 0 ? (
        <p className="empty">{isTrainer ? "No notes yet. Add one above." : "Your trainer hasn't left feedback yet."}</p>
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
                    <button type="button" onClick={() => setEditingId(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              </li>
            ) : (
              <li key={note.id} className="note">
                <button
                  type="button"
                  className="note-time"
                  onClick={() => jumpTo(note.timestamp_seconds)}
                  disabled={note.general}
                  title={note.general ? "General note" : "Jump to this moment"}
                >
                  {formatTimestamp(note.timestamp_seconds)}
                </button>
                <span className="note-text">{note.text}</span>
                {isTrainer && (
                  <div className="note-actions">
                    <button type="button" onClick={() => startEdit(note)}>
                      Edit
                    </button>
                    <button type="button" className="danger" onClick={() => send(`/api/notes/${note.id}`, "DELETE")}>
                      Delete
                    </button>
                  </div>
                )}
              </li>
            )
          )}
        </ul>
      )}
    </>
  );
}
