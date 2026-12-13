"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { studioClient, studioFetch, studioPublicConfigured } from "@/lib/studio/client";
import "./studio.css";

type ProjectItem = { id: string; title: string; revision: number; updated_at: string };

function authError(message: string) {
  if (message === "Failed to fetch") return "Kunde inte nå inloggningstjänsten. Försök igen om en stund.";
  if (message.toLowerCase().includes("rate limit")) return "För många mejl har skickats. Vänta en stund innan du försöker igen.";
  return message;
}

export default function StudioCloudHome() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [passwordSetup, setPasswordSetup] = useState(false);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [message, setMessage] = useState(studioPublicConfigured ? "" : "Supabase för Studio 2.0 är ännu inte konfigurerat i den här miljön.");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!studioPublicConfigured) return;
    const client = studioClient();
    let active = true;
    const refresh = async () => {
      try {
        const { data } = await client.auth.getUser();
        if (!active) return;
        const user = data.user && !data.user.is_anonymous ? data.user : null;
        setSignedIn(!!user);
        setAccountEmail(user?.email ?? "");
        if (!user) { setProjects([]); return; }
        const response = await studioFetch("/projects");
        const result = await response.json();
        if (active) setProjects(result.projects);
      } catch (error) {
        if (active) setMessage(authError(error instanceof Error ? error.message : "Kunde inte läsa kontot."));
      }
    };
    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setPasswordSetup(true);
        setSignedIn(!!session?.user && !session.user.is_anonymous);
        setAccountEmail(session?.user?.email ?? "");
        setMessage("Välj nu ett nytt lösenord för ditt konto.");
      }
      if (event === "SIGNED_OUT") {
        setSignedIn(false);
        setPasswordSetup(false);
        setPassword("");
        setConfirmPassword("");
        setProjects([]);
      }
      setTimeout(refresh, 0);
    });
    refresh();
    const hashError = new URLSearchParams(location.hash.slice(1)).get("error_code");
    if (hashError === "otp_expired") setMessage("Mejllänken har gått ut eller har redan använts. Begär en ny länk eller återställ lösenordet.");
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage("");
    try {
      const { error } = await studioClient().auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      setPassword("");
      setMessage("Du är inloggad.");
    } catch (error) {
      setMessage(error instanceof Error && error.message === "Invalid login credentials"
        ? "E-postadress eller lösenord stämmer inte."
        : authError(error instanceof Error ? error.message : "Kunde inte logga in."));
    } finally { setBusy(false); }
  }

  async function sendLink() {
    setBusy(true); setMessage("");
    try {
      const { error } = await studioClient().auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${location.origin}/studio-cloud` } });
      if (error) throw error;
      setMessage("Om adressen finns får du en inloggningslänk via e-post.");
    } catch (error) {
      setMessage(authError(error instanceof Error ? error.message : "Kunde inte skicka länken."));
    } finally { setBusy(false); }
  }

  async function sendResetLink() {
    setBusy(true); setMessage("");
    try {
      const { error } = await studioClient().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/studio-cloud` });
      if (error) throw error;
      setMessage("Om adressen finns får du en länk för att välja lösenord.");
    } catch (error) {
      setMessage(authError(error instanceof Error ? error.message : "Kunde inte skicka återställningslänken."));
    } finally { setBusy(false); }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 12) { setMessage("Välj ett lösenord med minst 12 tecken."); return; }
    if (password !== confirmPassword) { setMessage("Lösenorden stämmer inte överens."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await studioClient().auth.updateUser({ password });
      if (error) throw error;
      setPassword(""); setConfirmPassword(""); setPasswordSetup(false);
      setMessage("Lösenordet är sparat. Du kan nu logga in med e-postadress och lösenord.");
    } catch (error) {
      setMessage(authError(error instanceof Error ? error.message : "Kunde inte spara lösenordet."));
    } finally { setBusy(false); }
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
    <aside className="studio-sidebar">
      <div className="studio-brand">Vägledarlabbet<span>Presentation Studio 2.0</span></div>
      <nav><Link href="/">Befintligt bibliotek</Link><Link href="/studio-cloud">Molnbibliotek</Link></nav>
    </aside>
    <section className="studio-home-main">
      <p className="studio-eyebrow">DINA PRESENTATIONER</p>
      <h1>Skapa rum för lärande.</h1>
      <p className="studio-lead">Bygg en tanke i taget, spara i molnet och låt publiken följa med.</p>
      {!signedIn ? <div className="studio-card studio-login">
        <h2>Logga in</h2>
        <p>Öppna dina presentationer från valfri enhet.</p>
        <form onSubmit={signIn}>
          <label>E-postadress<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="namn@exempel.se" /></label>
          <label>Lösenord<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
          <button type="submit" disabled={busy || !email.includes("@") || !password || !studioPublicConfigured}>Logga in med lösenord</button>
        </form>
        <div className="studio-auth-alternatives">
          <button type="button" className="studio-subtle" disabled={busy || !email.includes("@") || !studioPublicConfigured} onClick={sendResetLink}>Skapa eller återställ lösenord</button>
          <button type="button" className="studio-subtle" disabled={busy || !email.includes("@") || !studioPublicConfigured} onClick={sendLink}>Skicka inloggningslänk</button>
        </div>
      </div> : <>
        <div className="studio-actions">
          <button onClick={createProject} disabled={busy}>+ Ny presentation</button>
          <div className="studio-account-actions"><span>{accountEmail}</span><button className="studio-subtle" onClick={() => { setPasswordSetup(value => !value); setPassword(""); setConfirmPassword(""); }}>Skapa eller byt lösenord</button><button className="studio-subtle" onClick={() => studioClient().auth.signOut()}>Logga ut</button></div>
        </div>
        {passwordSetup && <form className="studio-card studio-login studio-password-setup" onSubmit={savePassword}>
          <h2>Välj ett lösenord</h2>
          <p>Minst 12 tecken. Skriv lösenordet här; det skickas direkt till Supabase Auth.</p>
          <label>Nytt lösenord<input type="password" autoComplete="new-password" minLength={12} required value={password} onChange={event => setPassword(event.target.value)} /></label>
          <label>Upprepa lösenordet<input type="password" autoComplete="new-password" minLength={12} required value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} /></label>
          <button type="submit" disabled={busy}>Spara lösenord</button>
        </form>}
        <div className="studio-grid">{projects.map(project => <Link className="studio-project" href={`/studio-cloud/${project.id}`} key={project.id}><span>Presentation</span><h2>{project.title}</h2><small>Version {project.revision} · {new Date(project.updated_at).toLocaleDateString("sv-SE")}</small></Link>)}</div>
        {!projects.length && <p>Inga molnpresentationer ännu. Skapa den första ovan.</p>}
      </>}
      {message && <p role="status" className="studio-message">{message}</p>}
    </section>
  </main>;
}
