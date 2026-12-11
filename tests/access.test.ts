// Story 6: private, trainer-only sharing. These run against the real Supabase
// database and log in as the three demo accounts, so they prove the RLS rules in
// supabase/schema.sql, not just the app code. Skipped if TEST_USER_PASSWORD isn't set.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const password = process.env.TEST_USER_PASSWORD;

type Account = { db: SupabaseClient; id: string };

async function logIn(email: string): Promise<Account> {
  const db = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.auth.signInWithPassword({ email, password: password! });
  if (error) throw new Error(`Couldn't log in as ${email}: ${error.message}`);
  return { db, id: data.user.id };
}

describe.skipIf(!url || !key || !password)("Story 6 access rules (real database)", () => {
  let trainer: Account;
  let client1: Account;
  let client2: Account;
  let videoId: string;

  beforeAll(async () => {
    trainer = await logIn("trainer@clientsync.test");
    client1 = await logIn("client1@clientsync.test");
    client2 = await logIn("client2@clientsync.test");

    // Client One sends a video to their trainer
    const { data, error } = await client1.db
      .from("videos")
      .insert({
        client_id: client1.id,
        trainer_id: trainer.id,
        storage_path: `${client1.id}/access-test.mp4`,
        title: "access test video",
      })
      .select()
      .single();
    if (error) throw new Error(`Setup failed: ${error.message}`);
    videoId = data.id;
  });

  afterAll(async () => {
    if (videoId) await client1.db.from("videos").delete().eq("id", videoId);
  });

  it("AC1: the client who sent the video can see it", async () => {
    const { data } = await client1.db.from("videos").select("id").eq("id", videoId).maybeSingle();
    expect(data?.id).toBe(videoId);
  });

  it("AC1: the assigned trainer can see it", async () => {
    const { data } = await trainer.db.from("videos").select("id").eq("id", videoId).maybeSingle();
    expect(data?.id).toBe(videoId);
  });

  it("AC2: another client can't see it, even when asking for it by id", async () => {
    const { data } = await client2.db.from("videos").select("id").eq("id", videoId).maybeSingle();
    expect(data).toBeNull();
  });

  it("AC2: another client can't put files in this client's private folder", async () => {
    const fakeVideo = new Blob(["not really a video"], { type: "video/mp4" });
    const { error } = await client2.db.storage
      .from("videos")
      .upload(`${client1.id}/sneaky.mp4`, fakeVideo);
    expect(error).not.toBeNull();
  });

  it("negative: a client can't send a video pretending to be someone else", async () => {
    const { error } = await client2.db.from("videos").insert({
      client_id: client1.id,
      trainer_id: trainer.id,
      storage_path: `${client1.id}/fake.mp4`,
    });
    expect(error).not.toBeNull();
  });

  it("negative: the client can't write feedback on their own video, only the trainer can", async () => {
    const { error } = await client1.db
      .from("notes")
      .insert({ video_id: videoId, timestamp_seconds: 1, text: "looks great to me" });
    expect(error).not.toBeNull();
  });

  it("the trainer can leave a note on it", async () => {
    const { error } = await trainer.db
      .from("notes")
      .insert({ video_id: videoId, timestamp_seconds: 1, text: "brace before the pull" });
    expect(error).toBeNull();
  });

  it("Story 3 AC1: the trainer can mark it reviewed, and the client then sees that", async () => {
    const { data } = await trainer.db
      .from("videos")
      .update({ status: "reviewed", reviewed_at: new Date().toISOString() })
      .eq("id", videoId)
      .select();
    expect(data).toHaveLength(1);

    const seenByClient = await client1.db.from("videos").select("status").eq("id", videoId).single();
    expect(seenByClient.data?.status).toBe("reviewed");
  });

  it("Story 10: only the client who sent it can stamp it 'seen' (runs after it's reviewed)", async () => {
    await client2.db.rpc("mark_video_seen", { vid: videoId });
    const afterStranger = await trainer.db.from("videos").select("seen_at").eq("id", videoId).single();
    expect(afterStranger.data?.seen_at).toBeNull();

    await client1.db.rpc("mark_video_seen", { vid: videoId });
    const afterOwner = await trainer.db.from("videos").select("seen_at").eq("id", videoId).single();
    expect(afterOwner.data?.seen_at).not.toBeNull();
  });

  it("negative: another client can't mark it reviewed", async () => {
    const { data } = await client2.db
      .from("videos")
      .update({ status: "reviewed" })
      .eq("id", videoId)
      .select();
    expect(data ?? []).toHaveLength(0);
  });
});
