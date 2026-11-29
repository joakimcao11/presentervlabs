import { NextResponse } from "next/server";
import { newScene, type StudioDraft } from "@/lib/studio/model";
import { problem, requireStudioUser } from "@/lib/studio/http";
import { studioAdminClient } from "@/lib/studio/supabase";

export async function GET(request: Request) {
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const { data, error } = await studioAdminClient().from("studio_projects")
    .select("id,title,revision,updated_at").eq("owner_id", access.user.id).is("deleted_at", null).order("updated_at", { ascending: false });
  return error ? problem("Kunde inte läsa projekten.", 500) : NextResponse.json({ projects: data });
}

export async function POST(request: Request) {
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const body: unknown = await request.json().catch(() => null);
  const title = typeof body === "object" && body !== null && "title" in body && typeof body.title === "string" ? body.title.trim() : "Ny presentation";
  if (!title || title.length > 250) return problem("Titeln måste vara 1–250 tecken.");
  const draft: StudioDraft = { schemaVersion: 1, slides: [newScene(title)] };
  const { data, error } = await studioAdminClient().from("studio_projects")
    .insert({ owner_id: access.user.id, title, draft }).select("id,title,revision,draft,updated_at").single();
  if (error || !data) return problem("Kunde inte skapa projektet.", 500);
  const { error: versionError } = await studioAdminClient().from("studio_versions").insert({ project_id: data.id, revision: 0, snapshot: draft });
  if (versionError) {
    await studioAdminClient().from("studio_projects").delete().eq("id", data.id).eq("owner_id", access.user.id);
    return problem("Kunde inte skapa projektets första version.", 500);
  }
  return NextResponse.json({ project: data }, { status: 201 });
}
