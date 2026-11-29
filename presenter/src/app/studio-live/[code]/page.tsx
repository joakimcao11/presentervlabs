"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { studioClient, studioFetch } from "@/lib/studio/client";
import { SceneStage } from "@/components/studio/SceneStage";
import { type StudioDraft } from "@/lib/studio/model";
import "../../studio-cloud/studio.css";

type Session = { id: string; code: string; seq: number; slide_id: string; step: number; status: string; black: boolean; expires_at: string };

export default function StudioAudience() {
  const { code } = useParams<{ code: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [draft, setDraft] = useState<StudioDraft | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    let channel: ReturnType<ReturnType<typeof studioClient>["channel"]> | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let sessionId: string | null = null;
    async function join() {
      const client = studioClient();
      let { data } = await client.auth.getSession();
      if (!data.session) {
        const result = await client.auth.signInAnonymously();
        if (result.error) throw new Error("Gäståtkomst är inte aktiverad. Kontakta föreläsaren.");
        data = { session: result.data.session };
      }
      const response = await studioFetch("/live/join", { method: "POST", body: JSON.stringify({ code }) });
      const result = await response.json();
      if (!active) return;
      setSession(previous => previous && previous.seq > result.session.seq ? previous : result.session);
      setDraft(result.draft);
      sessionId = result.session.id;
      if (!channel) {
        channel = client.channel(`studio-session-${result.session.id}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "studio_live_sessions", filter: `id=eq.${result.session.id}` }, payload => {
          const next = payload.new as Session;
          if (active) setSession(previous => previous && previous.seq >= next.seq ? previous : next);
        }).subscribe();
      }
    }
    join().catch(cause => active && setError(cause instanceof Error ? cause.message : "Kunde inte ansluta."));
    timer = setInterval(() => { if (sessionId) studioFetch(`/live/${sessionId}/follow`).then(response => response.json()).then(result => { if (active) setSession(previous => previous && previous.seq > result.session.seq ? previous : result.session); }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Livesessionen är inte tillgänglig."); }); }, 5000);
    return () => { active = false; if (timer) clearInterval(timer); if (channel) studioClient().removeChannel(channel); };
  }, [code]);
  const scene = draft?.slides.find(item => item.id === session?.slide_id);
  const slideNumber = draft && scene ? draft.slides.findIndex(item => item.id === scene.id) + 1 : 0;
  return <main className="studio-audience"><header><strong>Vägledarlabbet</strong><span>Följ föreläsningen · {code}</span></header>{error && <p role="alert">{error}</p>}{session?.status === "ended" ? <p>Föreläsningen är avslutad.</p> : session?.black ? <div className="studio-black">Föreläsaren har pausat bilden.</div> : scene ? <SceneStage scene={scene} step={session?.step ?? 0} /> : <p>Ansluter till föreläsningen…</p>}<footer>Bild {slideNumber} av {draft?.slides.length ?? 0} · Klick {session?.step ?? 0}</footer></main>;
}
