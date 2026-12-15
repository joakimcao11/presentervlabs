import { NextResponse } from "next/server";
import { problem } from "@/lib/studio/http";
import { studioAdminClient, studioLiveEnabled, studioUser } from "@/lib/studio/supabase";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!studioLiveEnabled()) return problem("Livefunktionen är inte aktiverad.", 503);
  const user = await studioUser(request).catch(() => null);
  if (!user) return problem("Logga in för att följa sessionen.", 401);
  const { id } = await params;
  const admin = studioAdminClient();
  const { data: member } = await admin.from("studio_live_members").select("session_id,expires_at").eq("session_id", id).eq("user_id", user.id).maybeSingle();
  if (!member || new Date(member.expires_at).getTime() <= Date.now()) return problem("Din åtkomst till sessionen har löpt ut.", 403);
  const { data: session } = await admin.from("studio_live_sessions").select("id,code,seq,slide_id,step,status,theme_id,black,expires_at,publication_id").eq("id", id).maybeSingle();
  if (!session) return problem("Livesessionen finns inte.", 404);
  const { data: publication } = await admin.from("studio_publications").select("revoked_at,expires_at").eq("id", session.publication_id).maybeSingle();
  if (!publication || publication.revoked_at || (publication.expires_at && new Date(publication.expires_at).getTime() <= Date.now())) return problem("Publiceringen har upphört.", 410);
  return NextResponse.json({ session: { id: session.id, code: session.code, seq: session.seq, slide_id: session.slide_id, step: session.step, status: session.status, theme_id: session.theme_id, black: session.black, expires_at: session.expires_at } });
}
