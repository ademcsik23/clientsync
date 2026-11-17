"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { checkVideoFile, videoStoragePath } from "@/lib/videos";

// Story 7: client sends a video in a few taps. If it fails, the file stays
// selected and they get a Retry button instead of losing it.
export default function UploadForm({ clientId, trainerId }: { clientId: string; trainerId: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sent, setSent] = useState(false);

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
    const insert = await supabase.from("videos").insert({
      client_id: clientId,
      trainer_id: trainerId,
      storage_path: path,
      title: title.trim() || file.name,
    });
    setUploading(false);
    if (insert.error) {
      setError("Your video uploaded but couldn't be sent to your trainer. Try again.");
      setCanRetry(true);
      return;
    }

    setFile(null);
    setTitle("");
    setSent(true);
    router.refresh(); // reload the list below
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendVideo();
  }

  return (
    <form className="upload-form" onSubmit={handleSubmit}>
      <input
        type="file"
        accept="video/*"
        onChange={(e) => {
          setFile(e.target.files?.[0] ?? null);
          setSent(false);
        }}
        aria-label="Video file"
      />
      <input
        className="text-input"
        placeholder="What is it? e.g. Squat, top set"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Video title"
      />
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
