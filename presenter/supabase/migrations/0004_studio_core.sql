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
create table public.studio_join_attempts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 window_start timestamptz not null default now(), attempts integer not null default 0 check(attempts>=0)
);
-- Fail closed while grants and row policies below are applied in this transaction.
alter table public.studio_projects enable row level security;
alter table public.studio_versions enable row level security;
alter table public.studio_publications enable row level security;
alter table public.studio_assets enable row level security;
alter table public.studio_live_sessions enable row level security;
alter table public.studio_live_members enable row level security;
alter table public.studio_join_attempts enable row level security;
revoke all on public.studio_projects,public.studio_versions,public.studio_publications,public.studio_assets,public.studio_live_sessions,public.studio_live_members,public.studio_join_attempts from anon,authenticated;
grant all on public.studio_projects,public.studio_versions,public.studio_publications,public.studio_assets,public.studio_live_sessions,public.studio_live_members,public.studio_join_attempts to service_role;
-- STAGING ONLY; schema and policies are installed together. All writes via verified server routes
-- using service role server-side with explicit ownership and input validation.
-- No broad client INSERT/UPDATE/DELETE grants; server role bypasses RLS, so route checks are mandatory.
grant select on public.studio_projects,public.studio_versions,public.studio_assets,public.studio_live_sessions to authenticated;
create policy studio_project_read on public.studio_projects for select to authenticated using (owner_id=(select auth.uid()));
create policy studio_version_read on public.studio_versions for select to authenticated using (exists(select 1 from public.studio_projects p where p.id=project_id and p.owner_id=(select auth.uid())));
create policy studio_asset_read on public.studio_assets for select to authenticated using(owner_id=(select auth.uid()));
-- Narrow security-definer predicate: no user parameter, no data returned.
create function public.studio_can_follow(sid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.studio_live_members m join public.studio_live_sessions s on s.id=m.session_id join public.studio_publications p on p.id=s.publication_id
 where m.session_id=sid and m.user_id=(select auth.uid()) and m.expires_at>now() and s.expires_at>now() and s.status<>'ended' and p.revoked_at is null and (p.expires_at is null or p.expires_at>now()));
$$;
revoke all on function public.studio_can_follow(uuid) from public,anon;
grant execute on function public.studio_can_follow(uuid) to authenticated;
create policy studio_live_read on public.studio_live_sessions for select to authenticated using(owner_id=(select auth.uid()) or public.studio_can_follow(id));
-- No direct read of publications or membership; server selects only safe snapshot after checking access.
-- Private bucket; server creates validated signed uploads/downloads. Do not grant public object reads.
insert into storage.buckets(id,name,public) values ('studio-private','studio-private',false) on conflict(id) do nothing;
-- Realtime: prefer postgres_changes with row SELECT RLS for MVP; ensure session table is in publication in staging.
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='studio_live_sessions') then
   alter publication supabase_realtime add table public.studio_live_sessions;
 end if;
end $$;
-- Before production: audit existing storage.objects/realtime.messages policies and revoke any broad policies
-- affecting studio assets/channels. Legacy sessions and audience_questions require their own reviewed migration.

-- Optional server-only functions, after schema. Server must verify actual caller and validate JSON against schema.
create function public.studio_save_project(pid uuid, caller uuid, expected_revision bigint, new_title text, new_draft jsonb)
returns bigint language plpgsql security invoker set search_path='' as $$
declare next_revision bigint;
begin
 update public.studio_projects set draft=new_draft,title=new_title,revision=revision+1,updated_at=now()
 where id=pid and owner_id=caller and revision=expected_revision and deleted_at is null returning revision into next_revision;
 if next_revision is not null then
   insert into public.studio_versions(project_id,revision,snapshot) values(pid,next_revision,new_draft);
 end if;
 return next_revision;
end;
$$;
revoke all on function public.studio_save_project(uuid,uuid,bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.studio_save_project(uuid,uuid,bigint,text,jsonb) to service_role;
create function public.studio_advance_session(sid uuid, caller uuid, expected_seq bigint, new_slide text, new_step integer, new_theme text, new_status text, new_black boolean)
returns bigint language sql security invoker set search_path='' as $$
 update public.studio_live_sessions s set slide_id=new_slide,step=new_step,theme_id=new_theme,status=new_status,black=new_black,seq=seq+1,changed_at=now(),animation_start_at=now()
 where s.id=sid and s.owner_id=caller and s.seq=expected_seq and s.status<>'ended' and s.expires_at>now()
 and exists(select 1 from public.studio_publications p where p.id=s.publication_id and p.revoked_at is null and (p.expires_at is null or p.expires_at>now())) returning seq;
$$;
revoke all on function public.studio_advance_session(uuid,uuid,bigint,text,integer,text,text,boolean) from public,anon,authenticated;
grant execute on function public.studio_advance_session(uuid,uuid,bigint,text,integer,text,text,boolean) to service_role;
create function public.studio_record_failed_join(caller uuid)
returns integer language sql security invoker set search_path='' as $$
 insert into public.studio_join_attempts(user_id,window_start,attempts) values(caller,now(),1)
 on conflict(user_id) do update set window_start=case when public.studio_join_attempts.window_start < now()-interval '10 minutes' then now() else public.studio_join_attempts.window_start end,
 attempts=case when public.studio_join_attempts.window_start < now()-interval '10 minutes' then 1 else public.studio_join_attempts.attempts+1 end
 returning attempts;
$$;
revoke all on function public.studio_record_failed_join(uuid) from public,anon,authenticated;
grant execute on function public.studio_record_failed_join(uuid) to service_role;
commit;
-- NULL result => conflict or forbidden; do not retry blindly. Validate slideId/step/theme against pinned snapshot.
