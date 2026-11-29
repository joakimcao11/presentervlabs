import { randomBytes, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { problem, requireStudioUser } from "@/lib/studio/http";
import { validateDraft, type StudioDraft } from "@/lib/studio/model";
import { studioAdminClient, studioLiveEnabled } from "@/lib/studio/supabase";

export async function GET(request: Request) {
  if (!studioLiveEnabled()) return problem("Livefunktionen är inte aktiverad.", 503);
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const projectId = new URL(request.url).searchParams.get("projectId");
  if (!projectId) return problem("Saknar projekt-ID.");
  const admin = studioAdminClient();
  const { data: project } = await admin.from("studio_projects").select("id").eq("id", projectId).eq("owner_id", access.user.id).is("deleted_at", null).maybeSingle();
  if (!project) return problem("Projektet finns inte.", 404);
  const { data: publications } = await admin.from("studio_publications").select("id").eq("project_id", projectId).is("revoked_at", null);
  if (!publications?.length) return NextResponse.json({ sessions: [] });
  const { data: sessions, error } = await admin.from("studio_live_sessions")
    .select("id,code,seq,slide_id,step,status,theme_id,black,expires_at").eq("owner_id", access.user.id)
    .in("publication_id", publications.map(item => item.id)).neq("status", "ended").gt("expires_at", new Date().toISOString()).order("changed_at", { ascending: false }).limit(10);
  return error ? problem("Kunde inte läsa livesessionerna.", 500) : NextResponse.json({ sessions });
}

export async function POST(request: Request) {
  if (!studioLiveEnabled()) return problem("Livefunktionen är inte aktiverad.", 503);
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const body: unknown = await request.json().catch(() => null);
  const projectId = body && typeof body === "object" && "projectId" in body ? body.projectId : null;
  if (typeof projectId !== "string") return problem("Saknar projekt-ID.");
  const admin = studioAdminClient();
  const { data: project, error: projectError } = await admin.from("studio_projects")
    .select("id,revision,draft").eq("id", projectId).eq("owner_id", access.user.id).is("deleted_at", null).maybeSingle();
  if (projectError || !project || !validateDraft(project.draft)) return problem("Projektet finns inte.", 404);
  const { data: version, error: versionError } = await admin.from("studio_versions")
    .select("id").eq("project_id", project.id).eq("revision", project.revision).single();
  if (versionError || !version) return problem("Den sparade versionen saknas. Spara projektet igen.", 409);
  const draft = project.draft as StudioDraft;
  const first = draft.slides.find(slide => slide.visibility === "visible");
  if (!first) return problem("Presentationens alla bilder är dolda.");
  const publicSnapshot: StudioDraft = { schemaVersion: 1, slides: draft.slides.map(slide => ({ ...slide, notes: "", steps: slide.steps.map(step => ({ ...step, notes: "" })) })) };
  const digest = createHash("sha256").update(randomBytes(32)).digest("hex");
  const { data: publication, error: publicationError } = await admin.from("studio_publications")
    .insert({ project_id: project.id, version_id: version.id, public_snapshot: publicSnapshot, token_digest: digest, expires_at: new Date(Date.now() + 2 * 3600000).toISOString() })
    .select("id").single();
  if (publicationError || !publication) return problem("Kunde inte skapa publiceringen.", 500);
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = String(randomBytes(4).readUInt32BE() % 900000 + 100000);
    const { data: session, error } = await admin.from("studio_live_sessions")
      .insert({ owner_id: access.user.id, publication_id: publication.id, code, status: "live", expires_at: new Date(Date.now() + 2 * 3600000).toISOString(), slide_id: first.id, theme_id: first.themeId })
      .select("id,code,seq,slide_id,step,status,theme_id,black,expires_at").single();
    if (!error && session) return NextResponse.json({ session }, { status: 201 });
    if (error?.code !== "23505") break;
  }
  await admin.from("studio_publications").delete().eq("id", publication.id);
  return problem("Kunde inte skapa livesessionen.", 500);
}
