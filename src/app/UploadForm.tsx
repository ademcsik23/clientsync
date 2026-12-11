"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { checkVideoFile, videoStoragePath } from "@/lib/videos";
import { normalizeExercise } from "@/lib/exercises";

// Story 7: client sends a video in a few taps. If it fails, the file stays
// selected and they get a Retry button instead of losing it.
// The exercise box suggests names from API Ninjas as they type (Story 9).
export default function UploadForm({ clientId, trainerId }: { clientId: string; trainerId: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [exercise, setExercise] = useState("");
  const [details, setDetails] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestionsDown, setSuggestionsDown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sent, setSent] = useState(false);

  // Ask for suggestions once they've typed 3+ letters and paused for a moment
  useEffect(() => {
    const typed = exercise.trim();
    if (typed.length < 3) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/exercises?name=${encodeURIComponent(typed)}`);
        if (!res.ok) throw new Error();
        setSuggestions(await res.json());
        setSuggestionsDown(false);
      } catch {
        // API Ninjas down or no key: they can still type the name themselves
        setSuggestions([]);
        setSuggestionsDown(true);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [exercise]);

  async function sendVideo() {
    setError(null);
    setCanRetry(false);
    setSent(false);

    const problem = checkVideoFile(file);
    if (problem || !file) {
      setError(problem);
      return;
    }

    setUploading(true);
    const supabase = createClient();
    const path = videoStoragePath(clientId, file.name);

    // 1. put the file in the private bucket
    const upload = await supabase.storage.from("videos").upload(path, file);
    if (upload.error) {
      setUploading(false);
      setError("Upload failed. Check your connection and try again.");
      setCanRetry(true);
      return;
    }

    // 2. record it so the trainer sees it
    const exerciseName = normalizeExercise(exercise);
    const insert = await supabase.from("videos").insert({
      client_id: clientId,
      trainer_id: trainerId,
      storage_path: path,
      exercise: exerciseName,
      title: details.trim() || exerciseName || file.name,
    });
    setUploading(false);
    if (insert.error) {
      setError("Your video uploaded but couldn't be sent to your trainer. Try again.");
      setCanRetry(true);
      return;
    }

    setFile(null);
    setExercise("");
    setDetails("");
    setSent(true);
    router.refresh(); // reload the list below
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendVideo();
  }

  return (
    <form className="card upload-form" onSubmit={handleSubmit}>
      <h2 className="card-title">Send a check-in</h2>

      <label className="field">
        <span>Video</span>
        <input
          type="file"
          accept="video/*"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setSent(false);
          }}
        />
      </label>

      <label className="field">
        <span>Exercise</span>
        <input
          list="exercise-suggestions"
          placeholder="Start typing, e.g. squat"
          value={exercise}
          onChange={(e) => setExercise(e.target.value)}
        />
        <datalist id="exercise-suggestions">
          {suggestions.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {suggestionsDown && <small className="hint">Suggestions aren&apos;t available right now. Just type the name.</small>}
      </label>

      <label className="field">
        <span>Details (optional)</span>
        <input
          placeholder="e.g. top set, felt my lower back"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </label>

      <button type="submit" className="primary" disabled={uploading}>
        {uploading ? "Sending…" : "Send to my trainer"}
      </button>

      {error && (
        <p className="error">
          {error}{" "}
          {canRetry && (
            <button type="button" onClick={sendVideo} disabled={uploading}>
              Retry
            </button>
          )}
        </p>
      )}
      {sent && <p className="success">Sent! Your trainer can see it now.</p>}
    </form>
  );
}
