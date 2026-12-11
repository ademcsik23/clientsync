// Story 2: a client's videos and feedback stored together, in order, out of ordinary chat
import { describe, it, expect } from "vitest";
import { groupByClient, sortForReview, statusLabel } from "@/lib/videos";

const v = (id: string, clientId: string, status: string, created_at: string) => ({
  id,
  clientId,
  clientName: clientId === "c1" ? "Client One" : "Client Two",
  status,
  created_at,
});

const videos = [
  v("old-reviewed", "c1", "reviewed", "2026-11-01T10:00:00Z"),
  v("new-reviewed", "c1", "reviewed", "2026-11-10T10:00:00Z"),
  v("pending", "c1", "pending", "2026-11-05T10:00:00Z"),
  v("two-done", "c2", "reviewed", "2026-11-12T10:00:00Z"),
];

describe("Story 2 acceptance criteria", () => {
  it("AC1: each client's videos appear together, under that client", () => {
    const groups = groupByClient(videos);
    expect(groups.map((g) => g.clientName)).toEqual(["Client One", "Client Two"]);
    expect(groups[0].videos.map((x) => x.id)).toEqual(["pending", "new-reviewed", "old-reviewed"]);
  });

  it("AC1: within a history, waiting videos come first, then newest to oldest", () => {
    expect(sortForReview(videos).map((x) => x.id)).toEqual([
      "pending",
      "two-done",
      "new-reviewed",
      "old-reviewed",
    ]);
  });

  it("AC2: the newest unreviewed video shows as waiting, not missing", () => {
    const [clientOne] = groupByClient(videos);
    expect(clientOne.pendingCount).toBe(1);
    expect(statusLabel(clientOne.videos[0].status)).toBe("Not yet reviewed");
  });

  it("clients with videos waiting come first in the trainer's queue", () => {
    const queue = groupByClient([v("c2-wait", "c2", "pending", "2026-11-12T10:00:00Z"), ...videos.slice(0, 2)]);
    expect(queue[0].clientName).toBe("Client Two");
  });

  it("negative: no videos means no groups, not a crash", () => {
    expect(groupByClient([])).toEqual([]);
  });
});
