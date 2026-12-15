import { NextResponse } from "next/server";
import { problem } from "@/lib/studio/http";
import { studioAdminClient, studioLiveEnabled, studioUser } from "@/lib/studio/supabase";

export async function POST(request: Request) {
  if (!studioLiveEnabled()) return problem("Livefunktionen är inte aktiverad.", 503);
  const user = await studioUser(request).catch(() => null);
  if (!user) return problem("Anslut med ett gästkonto eller logga in.", 401);
  const body: unknown = await request.json().catch(() => null);
  const code = body && typeof body === "object" && "code" in body ? body.code : null;
  if (typeof code !== "string" || !/^[0-9]{6}$/.test(code)) return problem("Ange en sexsiffrig kod.");
  const admin = studioAdminClient();
  const { data: attempts } = await admin.from("studio_join_attempts").select("attempts,window_start").eq("user_id", user.id).maybeSingle();
  if (attempts && attempts.attempts >= 12 && new Date(attempts.window_start).getTime() > Date.now() - 600000) return problem("För många kodförsök. Försök igen om en stund.", 429);
  const { data: session } = await admin.from("studio_live_sessions")
    .select("id,publication_id,code,seq,slide_id,step,status,theme_id,black,expires_at")
    .eq("code", code).neq("status", "ended").gt("expires_at", new Date().toISOString()).maybeSingle();
  if (!session) {
    await admin.rpc("studio_record_failed_join", { caller: user.id });
    return problem("Koden är ogiltig eller sessionen har avslutats.", 404);
  }
  const { data: publication } = await admin.from("studio_publications")
    .select("public_snapshot,revoked_at,expires_at").eq("id", session.publication_id).single();
  if (!publication || publication.revoked_at || (publication.expires_at && new Date(publication.expires_at).getTime() < Date.now())) return problem("Publiceringen är inte längre aktiv.", 410);
  const { error } = await admin.from("studio_live_members").upsert({ session_id: session.id, user_id: user.id, expires_at: session.expires_at }, { onConflict: "session_id,user_id" });
  if (error) return problem("Kunde inte ansluta till sessionen.", 500);
  return NextResponse.json({ session, draft: publication.public_snapshot });
}
