"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import { studioFetch } from "@/lib/studio/client";
import { SceneStage } from "@/components/studio/SceneStage";
import { type StudioDraft } from "@/lib/studio/model";
import "../../studio-cloud/studio.css";

type Session = { id: string; code: string; seq: number; slide_id: string; step: number; status: string; black: boolean; expires_at: string };

export default function StudioPresenter() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [draft, setDraft] = useState<StudioDraft | null>(null);
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reload = useCallback(async () => {
    const response = await studioFetch(`/live/${id}`);
    const result = await response.json(); setSession(result.session); setDraft(result.draft);
    QRCode.toDataURL(`${location.origin}/studio-live/${result.session.code}`, { width: 180, margin: 1 }).then(setQr);
  }, [id]);
  useEffect(() => { reload().catch(cause => setError(cause instanceof Error ? cause.message : "Kunde inte öppna föreläsarvyn.")); }, [reload]);
  const scenes = useMemo(() => draft?.slides.filter(item => item.visibility === "visible") ?? [], [draft]);
  const index = scenes.findIndex(item => item.id === session?.slide_id);
  const scene = scenes[index];
  const nextScene = scenes[index + 1];
  const advance = useCallback(async (slideId: string, step: number, status?: string, black?: boolean) => {
    if (!session || busy) return;
    setBusy(true); setError("");
    try {
      const response = await studioFetch(`/live/${id}`, { method: "PATCH", body: JSON.stringify({ expectedSeq: session.seq, slideId, step, status: status ?? session.status, black: black ?? session.black }) });
      const result = await response.json(); setSession({ ...session, seq: result.seq, slide_id: slideId, step, status: status ?? session.status, black: black ?? session.black });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Kunde inte uppdatera livesessionen."); await reload().catch(() => {}); }
    finally { setBusy(false); }
  }, [session, busy, id, reload]);
  const next = useCallback(() => { if (!session || !scene || session.status === "ended") return; if (session.step < scene.steps.length) advance(scene.id, session.step + 1); else if (nextScene) advance(nextScene.id, 0); }, [session, scene, nextScene, advance]);
  const previous = useCallback(() => { if (!session || !scene || session.status === "ended") return; if (session.step > 0) advance(scene.id, session.step - 1); else if (index > 0) advance(scenes[index - 1].id, scenes[index - 1].steps.length); }, [session, scene, index, scenes, advance]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (["ArrowRight", " ", "PageDown"].includes(event.key)) { event.preventDefault(); next(); }
      if (["ArrowLeft", "PageUp"].includes(event.key)) { event.preventDefault(); previous(); }
      if (event.key.toLowerCase() === "b" && session) { event.preventDefault(); advance(session.slide_id, session.step, session.status, !session.black); }
    };
    window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler);
  }, [next, previous, session, advance]);
  return <main className="studio-presenter"><header><Link href="/studio-cloud">← Molnbibliotek</Link><strong>Föreläsarvy</strong><span>{session?.status ?? "Ansluter"}</span></header>
    {error && <p className="studio-presenter-error" role="alert">{error}</p>}
    {session && scene && <div className="studio-presenter-grid"><section><div className="studio-presenter-label">AKTUELL BILD · {index + 1} / {scenes.length} · KLICK {session.step} / {scene.steps.length}</div>{session.black ? <div className="studio-black">Svart bild</div> : <SceneStage scene={scene} step={session.step} />}<div className="studio-presenter-controls"><button disabled={busy || session.status === "ended"} onClick={previous}>← Föregående</button><button disabled={busy || session.status === "ended"} onClick={next}>Nästa →</button><button disabled={busy || session.status === "ended"} onClick={() => advance(session.slide_id, session.step, session.status, !session.black)}>{session.black ? "Visa bild" : "Svart bild"}</button><button disabled={busy || session.status === "ended"} onClick={() => advance(session.slide_id, session.step, session.status === "paused" ? "live" : "paused")}>{session.status === "paused" ? "Fortsätt" : "Pausa"}</button><button disabled={busy || session.status === "ended"} onClick={() => advance(session.slide_id, session.step, "ended")}>Avsluta</button></div><p className="studio-keyhint">Tangentbord: → nästa · ← föregående · B svart bild</p></section><aside><div className="studio-presenter-label">MANUS</div><p className="studio-presenter-notes">{scene.notes || "Inget manus för den här bilden."}</p><div className="studio-presenter-label">NÄSTA BILD</div>{nextScene ? <SceneStage scene={nextScene} /> : <p>Presentationens sista bild.</p>}<div className="studio-presenter-join"><div><strong>Publiken följer här</strong><p>Kod: {session.code}</p><a href={`/studio-live/${session.code}`} target="_blank" rel="noreferrer">{typeof window !== "undefined" ? `${location.origin}/studio-live/${session.code}` : "Publiklänk"}</a></div>{qr && <Image unoptimized src={qr} alt={`QR-kod till livesession ${session.code}`} width={120} height={120} />}</div></aside></div>}
  </main>;
}
