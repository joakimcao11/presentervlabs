import { problem, requireStudioUser } from "@/lib/studio/http";
import { validateDraft } from "@/lib/studio/model";
import { studioPptx, type ExportMode } from "@/lib/studio/pptx";
import { studioAdminClient } from "@/lib/studio/supabase";

export async function POST(request: Request) {
  const access = await requireStudioUser(request);
  if (access.error) return access.error;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("projectId" in body) || typeof body.projectId !== "string" || !("mode" in body) || !["editable", "steps", "visual"].includes(String(body.mode))) return problem("Välj projekt och exportläge.");
  if ("includeNotes" in body && typeof body.includeNotes !== "boolean") return problem("Ogiltigt val för manus.");
  const includeNotes = "includeNotes" in body && body.includeNotes === true;
  const { data: project } = await studioAdminClient().from("studio_projects")
    .select("title,draft").eq("id", body.projectId).eq("owner_id", access.user.id).is("deleted_at", null).maybeSingle();
  if (!project || !validateDraft(project.draft)) return problem("Projektet finns inte.", 404);
  try {
    const buffer = await studioPptx(project.draft, body.mode as ExportMode, includeNotes);
    const filename = project.title.replace(/[^a-zA-Z0-9åäöÅÄÖ_-]+/g, "-").slice(0, 80) || "presentation";
    return new Response(new Uint8Array(buffer), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation", "Content-Disposition": `attachment; filename="${filename}.pptx"`, "Cache-Control": "no-store" } });
  } catch {
    return problem("PowerPoint-exporten misslyckades.", 500);
  }
}
