"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { studioFetch } from "@/lib/studio/client";
import { newScene, validateDraft, type StudioDraft, type StudioProject, type StudioScene } from "@/lib/studio/model";
import { sceneFromTemplate, studioTemplates } from "@/lib/studio/templates";
import { SceneStage } from "@/components/studio/SceneStage";
import "../studio.css";

type Version = { id: string; revision: number; created_at: string };
type LiveSession = { id: string; code: string; seq: number; slide_id: string; step: number; status: string; theme_id: string; black: boolean; expires_at: string };

export default function StudioEditor() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<StudioProject | null>(null);
  const [draft, setDraft] = useState<StudioDraft | null>(null);
  const [selected, setSelected] = useState(0);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("Laddar…");
  const [versions, setVersions] = useState<Version[]>([]);
  const [session, setSession] = useState<LiveSession | null>(null);
  const [restore, setRestore] = useState<StudioDraft | null>(null);
  const [restoreRevision, setRestoreRevision] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [includeExportNotes, setIncludeExportNotes] = useState(false);
  const draftRef = useRef<StudioDraft | null>(null);
  const revisionRef = useRef(0);
  const titleRef = useRef("");
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const blockedRef = useRef(false);
  const key = `studio-draft-${id}`;

  const loadVersions = useCallback(async () => {
    const response = await studioFetch(`/projects/${id}/versions`);
    const result = await response.json(); setVersions(result.versions);
  }, [id]);
  useEffect(() => {
    studioFetch(`/projects/${id}`).then(response => response.json()).then(({ project }: { project: StudioProject }) => {
      setProject(project); setDraft(project.draft); draftRef.current = project.draft; revisionRef.current = project.revision; titleRef.current = project.title; setStatus("Sparad i molnet");
      const backup = localStorage.getItem(key);
      if (backup) { try { const parsed = JSON.parse(backup); if (validateDraft(parsed.draft) && JSON.stringify(parsed.draft) !== JSON.stringify(project.draft)) { setRestore(parsed.draft); setRestoreRevision(parsed.revision); } } catch { /* ignore invalid local backup */ } }
      loadVersions().catch(() => {});
      studioFetch(`/live?projectId=${id}`).then(response => response.json()).then(result => { if (result.sessions?.length) setSession(result.sessions[0]); }).catch(() => {});
    }).catch(cause => setError(cause instanceof Error ? cause.message : "Kunde inte öppna presentationen."));
  }, [id, key, loadVersions]);

  const save = useCallback(async () => {
    if (!dirtyRef.current || savingRef.current || blockedRef.current || !draftRef.current) return;
    savingRef.current = true; setStatus("Sparar…");
    const snapshot = draftRef.current;
    const title = titleRef.current;
    let succeeded = false;
    try {
      const response = await studioFetch(`/projects/${id}`, { method: "PATCH", body: JSON.stringify({ title, draft: snapshot, expectedRevision: revisionRef.current }) });
      const result = await response.json(); revisionRef.current = result.revision;
      succeeded = true;
      setProject(previous => previous ? { ...previous, revision: result.revision, title, draft: snapshot } : previous);
      if (draftRef.current === snapshot && titleRef.current === title) { dirtyRef.current = false; localStorage.removeItem(key); setStatus("Sparad i molnet"); } else setStatus("Väntar på nästa sparning…");
      loadVersions().catch(() => {});
    } catch (cause) {
      if (cause instanceof Error && "status" in cause && cause.status === 409) { blockedRef.current = true; setStatus("Konflikt – ladda om och jämför den lokala kopian"); }
      else setStatus("Ej sparad online – lokal kopia finns kvar");
      setError(cause instanceof Error ? cause.message : "Sparningen misslyckades.");
    } finally { savingRef.current = false; if (succeeded && dirtyRef.current && !blockedRef.current && navigator.onLine) setTimeout(save, 1500); }
  }, [id, key, loadVersions]);

  useEffect(() => {
    if (!draft || !dirtyRef.current) return;
    const timer = setTimeout(save, 1200);
    return () => clearTimeout(timer);
  }, [draft, save]);
  useEffect(() => {
    const retry = () => save();
    const warn = (event: BeforeUnloadEvent) => { if (dirtyRef.current) event.preventDefault(); };
    window.addEventListener("online", retry); window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("online", retry); window.removeEventListener("beforeunload", warn); };
  }, [save]);

  function update(next: StudioDraft, title = titleRef.current) {
    draftRef.current = next; titleRef.current = title; dirtyRef.current = true; setDraft({ ...next }); setStatus("Ändringar väntar på sparning");
    try { localStorage.setItem(key, JSON.stringify({ revision: revisionRef.current, draft: next, title })); } catch { setError("Lokal backup kunde inte skrivas. Spara manuellt."); }
  }
  function updateScene(change: (scene: StudioScene) => StudioScene) {
    if (!draft) return;
    update({ ...draft, slides: draft.slides.map((scene, index) => index === selected ? change(scene) : scene) });
  }
  function updateText(objectId: string, value: string) {
    updateScene(scene => ({ ...scene, title: objectId === "heading" ? value || scene.title : scene.title, objects: scene.objects.map(object => object.id === objectId ? { ...object, text: value } : object) }));
  }
  async function exportPptx(mode: "editable" | "steps" | "visual") {
    if (dirtyRef.current) { await save(); if (dirtyRef.current) { setError("Spara presentationen online före export."); return; } }
    try {
      const response = await studioFetch("/export", { method: "POST", body: JSON.stringify({ projectId: id, mode, includeNotes: includeExportNotes }) });
      const blob = await response.blob(); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${titleRef.current || "presentation"}.pptx`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Exporten misslyckades."); }
  }
  async function startLive() {
    if (dirtyRef.current) { await save(); if (dirtyRef.current) { setError("Spara presentationen online före live-start."); return; } }
    try {
      const response = await studioFetch("/live", { method: "POST", body: JSON.stringify({ projectId: id }) });
      const result = await response.json(); setSession(result.session); setStatus("Livesession startad");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Livesessionen kunde inte startas."); }
  }
  async function restoreVersion(version: Version) {
    if (dirtyRef.current) { setError("Spara eller behåll den lokala kopian innan du återställer en äldre version."); return; }
    if (!window.confirm(`Återställ version ${version.revision} som en ny version?`)) return;
    try {
      const response = await studioFetch(`/projects/${id}/versions/${version.id}/restore`, { method: "POST", body: JSON.stringify({ expectedRevision: revisionRef.current }) });
      const result = await response.json();
      revisionRef.current = result.revision; draftRef.current = result.draft; setDraft(result.draft); setSelected(0); setStep(0);
      setProject(previous => previous ? { ...previous, revision: result.revision, draft: result.draft } : previous);
      setStatus(`Version ${version.revision} återställd som version ${result.revision}`);
      await loadVersions();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Återställningen misslyckades."); }
  }
  async function advance(nextSlide: string, nextStep: number, nextStatus = "live", black = false) {
    if (!session) return;
    try {
      const response = await studioFetch(`/live/${session.id}`, { method: "PATCH", body: JSON.stringify({ expectedSeq: session.seq, slideId: nextSlide, step: nextStep, status: nextStatus, black }) });
      const result = await response.json(); setSession({ ...session, seq: result.seq, slide_id: nextSlide, step: nextStep, status: nextStatus, black });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Liveuppdateringen misslyckades."); }
  }
  if (!draft || !project) return <main className="studio-loading">{error || status} <Link href="/studio-cloud">Till biblioteket</Link></main>;
  const scene = draft.slides[selected] ?? draft.slides[0];
  return <main className="studio-editor">
    <header className="studio-topbar"><Link href="/studio-cloud">← Bibliotek</Link><input aria-label="Presentationens titel" value={titleRef.current} onChange={event => { titleRef.current = event.target.value; update(draft, event.target.value); }} /><span role="status">{status}</span><button onClick={save}>Spara nu</button><button onClick={startLive}>Starta live</button></header>
    <aside className="studio-slide-list"><p className="studio-eyebrow">BILDER · {draft.slides.length}</p>{draft.slides.map((item, index) => <button className={selected === index ? "selected" : ""} key={item.id} onClick={() => { setSelected(index); setStep(0); }}><span>{index + 1}</span>{item.title}</button>)}<button className="studio-add" onClick={() => { update({ ...draft, slides: [...draft.slides, newScene()] }); setSelected(draft.slides.length); setStep(0); }}>+ Tom bild</button><label>Välj pedagogisk mall<select defaultValue="" onChange={event => { const template = sceneFromTemplate(event.target.value); if (template) { update({ ...draft, slides: [...draft.slides, template] }); setSelected(draft.slides.length); setStep(0); } event.target.value = ""; }}><option value="">Välj mall…</option>{studioTemplates.map(template => <option key={template.id} value={template.id}>{template.name}</option>)}</select></label></aside>
    <section className="studio-workspace"><div className="studio-canvas-head"><span>SCEN · 16:9</span><span>{scene.templateId} · {scene.themeId}</span></div><SceneStage scene={scene} step={step} onClick={() => setStep(Math.min(step + 1, scene.steps.length))} /><div className="studio-stage-controls"><button onClick={() => setStep(Math.max(0, step - 1))}>← Föregående klick</button><span>Klick {step} / {scene.steps.length}</span><button onClick={() => setStep(Math.min(scene.steps.length, step + 1))}>Nästa klick →</button></div><label className="studio-notes">Föreläsarmanus<textarea value={scene.notes} onChange={event => updateScene(item => ({ ...item, notes: event.target.value }))} placeholder="Skriv det du vill säga till den här bilden…" /></label><details className="studio-version-list"><summary>Versionshistorik · {versions.length} versioner</summary>{versions.map(version => <div key={version.id}><span>v{version.revision} · {new Date(version.created_at).toLocaleString("sv-SE")}</span><button onClick={() => restoreVersion(version)}>Återställ som ny version</button></div>)}</details></section>
    <aside className="studio-inspector"><p className="studio-eyebrow">INNEHÅLL</p>{scene.objects.filter(object => object.kind === "text").map(object => <label key={object.id}>{object.id}<textarea value={object.text ?? ""} onChange={event => updateText(object.id, event.target.value)} /></label>)}<label>Övergång<select value={scene.transition} onChange={event => updateScene(item => ({ ...item, transition: event.target.value }))}>{["cut", "fade", "slide-left", "slide-right", "zoom", "pan", "crossfade"].map(value => <option key={value}>{value}</option>)}</select></label><button onClick={() => updateScene(item => { const objectId = `thought_${crypto.randomUUID().slice(0, 8)}`; return { ...item, objects: [...item.objects, { id: objectId, kind: "text", x: 120, y: 610, w: 1300, h: 170, visible: false, text: "Ny tanke", fill: "accent", fontSize: 42 }], steps: [...item.steps, { id: `step_${crypto.randomUUID().slice(0, 8)}`, label: "Visa ny tanke", patches: [{ objectId, set: { visible: true } }], animations: [{ objectId, effect: "fade-in", durationMs: 450, delayMs: 0, trigger: "on-click", easing: "ease-out" }], notes: "" }] }; })}>+ Tanke på nästa klick</button><p className="studio-eyebrow">POWERPOINT</p><label><input type="checkbox" checked={includeExportNotes} onChange={event => setIncludeExportNotes(event.target.checked)} /> Ta med föreläsarmanus i filen</label><button onClick={() => exportPptx("editable")}>Ladda ner redigerbar .pptx</button><button onClick={() => exportPptx("steps")}>Ladda ner klicksteg som bilder</button><button onClick={() => exportPptx("visual")}>Ladda ner visuell .pptx</button><p className="studio-eyebrow">VERSIONER</p><ul>{versions.map(version => <li key={version.id}>v{version.revision} · {new Date(version.created_at).toLocaleString("sv-SE")}</li>)}</ul></aside>
    {session && <div className="studio-live-panel"><strong>Live · kod {session.code}</strong><a href={`/studio-live/${session.code}`} target="_blank" rel="noreferrer">Publiklänk ↗</a><a href={`/studio-presenter/${session.id}`} target="_blank" rel="noreferrer">Föreläsarvy ↗</a><span>{session.status} · steg {session.step}</span><button onClick={() => { const current = draft.slides.find(item => item.id === session.slide_id); if (current && session.step < current.steps.length) advance(current.id, session.step + 1); else { const next = draft.slides.findIndex(item => item.id === session.slide_id) + 1; if (draft.slides[next]) advance(draft.slides[next].id, 0); } }}>Nästa i live →</button><button onClick={() => advance(session.slide_id, Math.max(0, session.step - 1))}>← Föregående</button><button onClick={() => advance(session.slide_id, session.step, session.status, !session.black)}>{session.black ? "Visa bild" : "Svart bild"}</button><button onClick={() => advance(session.slide_id, session.step, "ended", session.black)}>Avsluta</button></div>}
    {restore && <div className="studio-restore"><p>Det finns en lokal kopia med osparade ändringar. {restoreRevision !== project.revision ? "Molnversionen har också ändrats. Återställning skriver över den när du sparar." : ""}</p><button onClick={() => { update(restore); setRestore(null); }}>Återställ lokal kopia</button><button onClick={() => { localStorage.removeItem(key); setRestore(null); }}>Behåll molnversion</button></div>}
    {error && <div className="studio-error" role="alert">{error}<button onClick={() => setError("")}>Stäng</button></div>}
  </main>;
}
