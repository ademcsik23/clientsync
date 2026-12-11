// Exercise names: cleaning up what the client typed, reading the API Ninjas
// response, and filtering the video list by exercise (Story 9).

export const UNCATEGORIZED = "Uncategorized";

/** Trims and collapses spaces. Empty or missing -> null (shown as "Uncategorized"). */
export function normalizeExercise(input: string | null | undefined): string | null {
  if (!input) return null;
  const cleaned = input.trim().replace(/\s+/g, " ");
  return cleaned === "" ? null : cleaned;
}

/** Pulls unique exercise names out of an API Ninjas response. Anything unexpected -> empty list. */
export function parseExerciseResults(data: unknown, limit = 8): string[] {
  if (!Array.isArray(data)) return [];

  const names: string[] = [];
  for (const item of data) {
    const name = normalizeExercise(typeof item?.name === "string" ? item.name : null);
    if (name && !names.some((n) => n.toLowerCase() === name.toLowerCase())) {
      names.push(name);
    }
    if (names.length === limit) break;
  }
  return names;
}

/** The filter choices for a list of videos: each exercise once (A-Z), plus "Uncategorized" if any are untagged. */
export function exerciseOptions(videos: { exercise: string | null }[]): string[] {
  const byLowercase = new Map<string, string>();
  let hasUntagged = false;

  for (const v of videos) {
    const name = normalizeExercise(v.exercise);
    if (!name) hasUntagged = true;
    else if (!byLowercase.has(name.toLowerCase())) byLowercase.set(name.toLowerCase(), name);
  }

  const options = [...byLowercase.values()].sort((a, b) => a.localeCompare(b));
  if (hasUntagged) options.push(UNCATEGORIZED);
  return options;
}

/** Videos for one exercise (case doesn't matter). No choice -> everything. */
export function filterByExercise<T extends { exercise: string | null }>(
  videos: T[],
  choice: string | null | undefined
): T[] {
  if (!choice) return videos;
  if (choice === UNCATEGORIZED) return videos.filter((v) => !normalizeExercise(v.exercise));
  return videos.filter((v) => normalizeExercise(v.exercise)?.toLowerCase() === choice.toLowerCase());
}
