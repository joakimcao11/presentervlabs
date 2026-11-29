"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { studioClient, studioFetch, studioPublicConfigured } from "@/lib/studio/client";
import "./studio.css";

type ProjectItem = { id: string; title: string; revision: number; updated_at: string };

export default function StudioCloudHome() {
  const [email, setEmail] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [message, setMessage] = useState(studioPublicConfigured ? "" : "Supabase för Studio 2.0 är ännu inte konfigurerat i den här miljön.");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!studioPublicConfigured) return;
    const client = studioClient();
    const refresh = () => client.auth.getUser().then(({ data }) => { setSignedIn(!!data.user && !data.user.is_anonymous); if (data.user && !data.user.is_anonymous) studioFetch("/projects").then(response => response.json()).then(result => setProjects(result.projects)).catch(error => setMessage(error.message)); });
    refresh();
    const { data } = client.auth.onAuthStateChange(() => { setTimeout(refresh, 0); });
    return () => data.subscription.unsubscribe();
  }, []);
  async function sendLink() {
    setBusy(true); setMessage("");
    const { error } = await studioClient().auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/studio-cloud` } });
    setMessage(error ? error.message : "Inloggningslänken har skickats till din e-post."); setBusy(false);
  }
  async function createProject() {
    setBusy(true); setMessage("");
    try {
      const response = await studioFetch("/projects", { method: "POST", body: JSON.stringify({ title: "Ny presentation" }) });
      const { project } = await response.json();
      location.href = `/studio-cloud/${project.id}`;
    } catch (error) { setMessage(error instanceof Error ? error.message : "Kunde inte skapa presentationen."); setBusy(false); }
  }
  return <main className="studio-home">
    <aside className="studio-sidebar"><div className="studio-brand">Vägledarlabbet<span>Presentation Studio 2.0</span></div><nav><Link href="/">Befintligt bibliotek</Link><Link href="/studio-cloud">Molnbibliotek</Link></nav></aside>
    <section className="studio-home-main"><p className="studio-eyebrow">DINA PRESENTATIONER</p><h1>Skapa rum för lärande.</h1><p className="studio-lead">Bygg en tanke i taget, spara i molnet och låt publiken följa med.</p>
      {!signedIn ? <div className="studio-card studio-login"><h2>Logga in</h2><p>Få en säker inloggningslänk via e-post och öppna dina presentationer från valfri enhet.</p><label>E-postadress<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="namn@exempel.se" /></label><button disabled={busy || !email.includes("@") || !studioPublicConfigured} onClick={sendLink}>Skicka inloggningslänk</button></div>
      : <><div className="studio-actions"><button onClick={createProject} disabled={busy}>+ Ny presentation</button><button className="studio-subtle" onClick={() => studioClient().auth.signOut()}>Logga ut</button></div><div className="studio-grid">{projects.map(project => <Link className="studio-project" href={`/studio-cloud/${project.id}`} key={project.id}><span>Presentation</span><h2>{project.title}</h2><small>Version {project.revision} · {new Date(project.updated_at).toLocaleDateString("sv-SE")}</small></Link>)}</div>{!projects.length && <p>Inga molnpresentationer ännu. Skapa den första ovan.</p>}</>}
      {message && <p role="status" className="studio-message">{message}</p>}
    </section>
  </main>;
}
