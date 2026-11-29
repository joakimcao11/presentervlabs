-- Optional server-only functions, after schema. Server must verify actual caller and validate JSON against schema.
begin;
create function public.studio_save_project(pid uuid, caller uuid, expected_revision bigint, new_title text, new_draft jsonb)
returns bigint language sql security invoker set search_path='' as $$
 update public.studio_projects set draft=new_draft,title=new_title,revision=revision+1,updated_at=now()
 where id=pid and owner_id=caller and revision=expected_revision and deleted_at is null returning revision;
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
commit;
-- NULL result => conflict or forbidden; do not retry blindly. Validate slideId/step/theme against pinned snapshot.
