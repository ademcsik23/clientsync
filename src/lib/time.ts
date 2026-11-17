// Converting between what the trainer types ("1:05") and seconds stored in the database.

/** "42" or "0:42" or "1:05" -> seconds. Returns null if it can't be read. */
export function parseTimestamp(input: string): number | null {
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

/** 65 -> "1:05". A null timestamp means a general note. */
export function formatTimestamp(totalSeconds: number | null): string {
  if (totalSeconds === null) return "General";
  const whole = Math.floor(totalSeconds);
  const min = Math.floor(whole / 60);
  const sec = whole % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}
