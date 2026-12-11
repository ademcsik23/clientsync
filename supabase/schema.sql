-- ClientSync database schema
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.

-- ============ Tables ============

-- One row per user. Clients point at their assigned trainer.
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('trainer', 'client')),
  full_name text not null,
  trainer_id uuid references profiles (id)
);

-- A client's check-in video. The file itself lives in the private "videos" storage bucket.
create table videos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles (id) default auth.uid(),
  trainer_id uuid not null references profiles (id),
  storage_path text not null,
  title text,
  status text not null default 'pending' check (status in ('pending', 'reviewed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- Trainer feedback on a video. Either tied to a moment, or explicitly general (Story 1 AC2).
create table notes (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references videos (id) on delete cascade,
  timestamp_seconds numeric check (timestamp_seconds >= 0),
  general boolean not null default false,
  text text not null check (length(trim(text)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (general or timestamp_seconds is not null)
);

-- ============ Helper ============

-- The logged-in client's trainer. "security definer" lets policies use it
-- without the profiles policy checking itself in a loop.
create function my_trainer_id() returns uuid
language sql stable security definer set search_path = public as $$
  select trainer_id from profiles where id = auth.uid()
$$;

-- ============ Access rules (Story 6: private, trainer-only) ============

alter table profiles enable row level security;
alter table videos enable row level security;
alter table notes enable row level security;

-- You can see yourself, your own clients (if you're a trainer), and your trainer (if you're a client)
create policy "see related profiles" on profiles for select
  using (id = auth.uid() or trainer_id = auth.uid() or id = my_trainer_id());

-- A video is visible only to the client who sent it and their assigned trainer
create policy "client or their trainer can see video" on videos for select
  using (client_id = auth.uid() or trainer_id = auth.uid());

-- A client can only send a video as themselves, and only to their own trainer
create policy "client sends to own trainer" on videos for insert
  with check (client_id = auth.uid() and trainer_id = my_trainer_id());

-- Only the assigned trainer can mark a video reviewed (Story 3)
create policy "trainer updates own clients' videos" on videos for update
  using (trainer_id = auth.uid());

-- Notes follow the video: both people can read them, only the trainer can write them
create policy "read notes on visible videos" on notes for select
  using (exists (select 1 from videos v where v.id = video_id
                 and (v.client_id = auth.uid() or v.trainer_id = auth.uid())));

create policy "trainer writes notes" on notes for insert
  with check (exists (select 1 from videos v where v.id = video_id and v.trainer_id = auth.uid()));

create policy "trainer edits notes" on notes for update
  using (exists (select 1 from videos v where v.id = video_id and v.trainer_id = auth.uid()));

create policy "trainer deletes notes" on notes for delete
  using (exists (select 1 from videos v where v.id = video_id and v.trainer_id = auth.uid()));

-- ============ Video file storage ============

-- Private bucket: no public links. Files are stored as <client id>/<file name>.
insert into storage.buckets (id, name, public) values ('videos', 'videos', false);

create policy "client uploads to own folder" on storage.objects for insert
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "client or their trainer can view file" on storage.objects for select
  using (
    bucket_id = 'videos' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (select 1 from profiles p
                 where p.id::text = (storage.foldername(name))[1] and p.trainer_id = auth.uid())
    )
  );

-- A client can delete their own video (also lets the access tests clean up after themselves)
create policy "client deletes own video" on videos for delete
  using (client_id = auth.uid());

create policy "client deletes own file" on storage.objects for delete
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Story 9 / exercise picker (added Dec 11): which exercise a video is of.
-- null shows as "Uncategorized".
alter table videos add column exercise text;

-- Story 10 "seen" receipt (added Dec 11): when the client opens their reviewed feedback.
alter table videos add column seen_at timestamptz;

-- Clients can't update videos directly (only the trainer can), so this function
-- lets a client stamp ONLY seen_at, ONLY on their own reviewed video.
create function mark_video_seen(vid uuid) returns void
language sql security definer set search_path = public as $$
  update videos set seen_at = now()
  where id = vid and client_id = auth.uid() and status = 'reviewed' and seen_at is null
$$;
