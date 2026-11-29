-- STAGING ONLY; apply after DATABASE-SCHEMA.sql. All writes via verified server routes
-- using service role server-side with explicit ownership and input validation.
-- No broad client INSERT/UPDATE/DELETE grants; server role bypasses RLS, so route checks are mandatory.
begin;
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
commit;
-- Before production: audit existing storage.objects/realtime.messages policies and revoke any broad policies
-- affecting studio assets/channels. Legacy sessions and audience_questions require their own reviewed migration.
