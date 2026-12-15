import { NextResponse } from "next/server";
import { problem, requireStudioUser } from "@/lib/studio/http";
import { studioAdminClient, studioLiveEnabled } from "@/lib/studio/supabase";
import { validateDraft, type StudioDraft } from "@/lib/studio/model";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  if (!studioLiveEnabled()) return problem("Livefunktionen är inte aktiverad.", 503);
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const { id } = await context.params;
  const admin = studioAdminClient();
  const { data: session } = await admin.from("studio_live_sessions").select("id,owner_id,publication_id,code,seq,slide_id,step,status,theme_id,black,expires_at").eq("id", id).eq("owner_id", access.user.id).maybeSingle();
  if (!session) return problem("Livesessionen finns inte.", 404);
  if (new Date(session.expires_at).getTime() <= Date.now()) return problem("Livesessionen har löpt ut.", 410);
  const { data: publication } = await admin.from("studio_publications").select("public_snapshot,version_id,revoked_at,expires_at").eq("id", session.publication_id).single();
  if (!publication || publication.revoked_at || (publication.expires_at && new Date(publication.expires_at).getTime() < Date.now())) return problem("Publiceringen är inte längre aktiv.", 410);
  const { data: version } = await admin.from("studio_versions").select("snapshot").eq("id", publication.version_id).single();
  return NextResponse.json({ session, draft: version?.snapshot ?? publication.public_snapshot });
}

export async function PATCH(request: Request, context: Context) {
  if (!studioLiveEnabled()) return problem("Livefunktionen är inte aktiverad.", 503);
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const { id } = await context.params;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("expectedSeq" in body) || !("slideId" in body) || !("step" in body) || !("status" in body) || !("black" in body)) return problem("Saknar livesessionens tillstånd.");
  const { expectedSeq, slideId, step, status, black } = body;
  if (!Number.isSafeInteger(expectedSeq) || !Number.isSafeInteger(step) || Number(step) < 0 || typeof slideId !== "string" || !["live", "paused", "ended"].includes(String(status)) || typeof black !== "boolean") return problem("Ogiltigt tillstånd.");
  const admin = studioAdminClient();
  const { data: session } = await admin.from("studio_live_sessions").select("id,publication_id").eq("id", id).eq("owner_id", access.user.id).maybeSingle();
  if (!session) return problem("Livesessionen finns inte.", 404);
  const { data: publication } = await admin.from("studio_publications").select("public_snapshot").eq("id", session.publication_id).single();
  if (!publication || !validateDraft(publication.public_snapshot)) return problem("Publiceringen saknas.", 410);
  const scene = (publication.public_snapshot as StudioDraft).slides.find(slide => slide.id === slideId && slide.visibility === "visible");
  if (!scene || Number(step) > scene.steps.length) return problem("Bild eller klicksteg saknas.");
  const { data: seq, error } = await admin.rpc("studio_advance_session", { sid: id, caller: access.user.id, expected_seq: expectedSeq, new_slide: slideId, new_step: step, new_theme: scene.themeId, new_status: status, new_black: black });
  if (error) return problem("Kunde inte uppdatera livesessionen.", 500);
  if (seq === null) return problem("Livesessionen har ändrats eller löpt ut.", 409);
  return NextResponse.json({ seq });
}
