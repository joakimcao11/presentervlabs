import { NextResponse } from "next/server";
import { problem, requireStudioUser } from "@/lib/studio/http";
import { studioAdminClient } from "@/lib/studio/supabase";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const { id } = await params;
  const admin = studioAdminClient();
  const { data: project } = await admin.from("studio_projects").select("id").eq("id", id).eq("owner_id", access.user.id).is("deleted_at", null).maybeSingle();
  if (!project) return problem("Projektet finns inte.", 404);
  const { data, error } = await admin.from("studio_versions").select("id,revision,created_at").eq("project_id", id).order("revision", { ascending: false }).limit(50);
  return error ? problem("Kunde inte läsa versionshistoriken.", 500) : NextResponse.json({ versions: data });
}
