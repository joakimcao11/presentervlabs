import { NextResponse } from "next/server";
import { problem, requireStudioUser } from "@/lib/studio/http";
import { validateDraft } from "@/lib/studio/model";
import { studioAdminClient } from "@/lib/studio/supabase";

type Context = { params: Promise<{ id: string }> };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request, context: Context) {
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const { id } = await context.params;
  if (!uuid.test(id)) return problem("Ogiltigt projekt-ID.");
  const { data, error } = await studioAdminClient().from("studio_projects")
    .select("id,title,revision,draft,updated_at").eq("id", id).eq("owner_id", access.user.id).is("deleted_at", null).maybeSingle();
  return error ? problem("Kunde inte läsa projektet.", 500) : data ? NextResponse.json({ project: data }) : problem("Projektet finns inte.", 404);
}

export async function PATCH(request: Request, context: Context) {
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const { id } = await context.params;
  if (!uuid.test(id)) return problem("Ogiltigt projekt-ID.");
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("draft" in body) || !("title" in body) || !("expectedRevision" in body)) return problem("Saknar sparningsdata.");
  const { draft, title, expectedRevision } = body;
  if (!validateDraft(draft) || typeof title !== "string" || !title.trim() || title.length > 250 || !Number.isSafeInteger(expectedRevision) || Number(expectedRevision) < 0) return problem("Ogiltig presentation eller revision.");
  const admin = studioAdminClient();
  const { data: revision, error } = await admin.rpc("studio_save_project", { pid: id, caller: access.user.id, expected_revision: expectedRevision, new_title: title.trim(), new_draft: draft });
  if (error) return problem("Kunde inte spara projektet.", 500);
  if (revision === null) return problem("Projektet har ändrats på en annan enhet. Ladda om innan du sparar.", 409);
  return NextResponse.json({ revision });
}
