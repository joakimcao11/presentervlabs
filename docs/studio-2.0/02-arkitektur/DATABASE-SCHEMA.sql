-- ADDITIVT STAGING-FÖRSLAG; kör inte i produktion utan inventering/backup.
-- Supabase PostgreSQL, befintligt auth.users. Separat studio_-namnrymd.
begin;
create table public.studio_projects (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check (length(title) between 1 and 250), folder text, favorite boolean not null default false,
 draft jsonb not null check(jsonb_typeof(draft)='object'), revision bigint not null default 0 check(revision>=0),
 deleted_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index studio_projects_owner_idx on public.studio_projects(owner_id, updated_at desc);
create table public.studio_versions (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.studio_projects(id) on delete cascade,
 revision bigint not null, snapshot jsonb not null check(jsonb_typeof(snapshot)='object'), created_at timestamptz not null default now(),
 unique(project_id,revision)
);
create table public.studio_publications (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.studio_projects(id) on delete cascade,
 version_id uuid not null references public.studio_versions(id) on delete cascade,
 public_snapshot jsonb not null check(jsonb_typeof(public_snapshot)='object'), token_digest text not null unique,
 revoked_at timestamptz, expires_at timestamptz, created_at timestamptz not null default now()
);
create table public.studio_assets (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 object_path text not null unique, mime text not null, byte_size bigint not null check(byte_size>=0), created_at timestamptz not null default now()
);
create table public.studio_live_sessions (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 publication_id uuid not null references public.studio_publications(id) on delete cascade,
 code text not null check(code ~ '^[0-9]{6}$'), status text not null default 'waiting' check(status in ('waiting','live','paused','ended')),
 expires_at timestamptz not null, slide_id text not null, step integer not null default 0 check(step>=0), theme_id text not null,
 black boolean not null default false, seq bigint not null default 0 check(seq>=0), changed_at timestamptz not null default now(), animation_start_at timestamptz
);
create unique index studio_live_active_code on public.studio_live_sessions(code) where status <> 'ended';
create table public.studio_live_members (
 session_id uuid not null references public.studio_live_sessions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, expires_at timestamptz not null,
 primary key(session_id,user_id)
);
-- Fail closed until RLS-POLICIES.sql is reviewed and applied.
alter table public.studio_projects enable row level security;
alter table public.studio_versions enable row level security;
alter table public.studio_publications enable row level security;
alter table public.studio_assets enable row level security;
alter table public.studio_live_sessions enable row level security;
alter table public.studio_live_members enable row level security;
revoke all on public.studio_projects,public.studio_versions,public.studio_publications,public.studio_assets,public.studio_live_sessions,public.studio_live_members from anon,authenticated;
commit;
