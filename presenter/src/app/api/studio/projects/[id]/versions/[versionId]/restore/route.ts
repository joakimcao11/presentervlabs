import { NextResponse } from "next/server";
import { problem, requireStudioUser } from "@/lib/studio/http";
import { studioAdminClient } from "@/lib/studio/supabase";
import { validateDraft } from "@/lib/studio/model";

export async function POST(request: Request, { params }: { params: Promise<{ id: string; versionId: string }> }) {
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const { id, versionId } = await params;
  const body: unknown = await request.json().catch(() => null);
  const expectedRevision = body && typeof body === "object" && "expectedRevision" in body ? body.expectedRevision : null;
  if (!Number.isSafeInteger(expectedRevision) || Number(expectedRevision) < 0) return problem("Saknar giltig revision.");
  const admin = studioAdminClient();
  const { data: project } = await admin.from("studio_projects").select("id,title").eq("id", id).eq("owner_id", access.user.id).is("deleted_at", null).maybeSingle();
  if (!project) return problem("Projektet finns inte.", 404);
  const { data: version } = await admin.from("studio_versions").select("snapshot").eq("id", versionId).eq("project_id", id).maybeSingle();
  if (!version || !validateDraft(version.snapshot)) return problem("Versionen finns inte.", 404);
  const { data: revision, error } = await admin.rpc("studio_save_project", { pid: id, caller: access.user.id, expected_revision: expectedRevision, new_title: project.title, new_draft: version.snapshot });
  if (error) return problem("Kunde inte återställa versionen.", 500);
  if (revision === null) return problem("Projektet har ändrats på en annan enhet.", 409);
  return NextResponse.json({ revision, draft: version.snapshot });
}
