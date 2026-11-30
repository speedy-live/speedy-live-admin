import { FormEvent, useEffect, useState } from "react";

type AdminProfile = {
  id: string;
  email: string;
  role: "admin";
  is_verified: boolean;
};

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "https://speedy-live-api-staging-v2.jkhygccjii.workers.dev").replace(/\/$/, "");

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [engineStatus, setEngineStatus] = useState<Record<string, unknown> | null>(null);
  const [statusError, setStatusError] = useState("");
  const [statusLoading, setStatusLoading] = useState(false);
  const [identitySummary, setIdentitySummary] = useState<Record<string, unknown> | null>(null);
  const [identitySummaryError, setIdentitySummaryError] = useState("");
  const [processingSummary, setProcessingSummary] = useState<Record<string, unknown> | null>(null);
  const [processingSummaryError, setProcessingSummaryError] = useState("");

  useEffect(() => {
    if (!token || !API_BASE) return;
    let active = true;
    const loadIdentitySummary = async () => {
      try {
        const response = await fetch(`${API_BASE}/admin/identities/summary`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(`Identity summary request failed (${response.status}).`);
        const data = await response.json();
        if (active) setIdentitySummary(data);
      } catch (err) {
        if (active) setIdentitySummaryError(err instanceof Error ? err.message : "Unable to load identity summary.");
      }
    };
    const loadProcessingSummary = async () => {
      try {
        const response = await fetch(`${API_BASE}/admin/processing/summary`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (!response.ok) throw new Error(`Processing summary request failed (${response.status}).`);
        const data = await response.json();
        if (active) {
          setProcessingSummary(data);
          setProcessingSummaryError("");
        }
      } catch (err) {
        if (active) setProcessingSummaryError(err instanceof Error ? err.message : "Unable to load processing summary.");
      }
    };
    const loadStatus = async () => {
      setStatusLoading(true);
      setStatusError("");
      try {
        const response = await fetch(`${API_BASE}/admin/engine/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(`Status request failed (${response.status}).`);
        const data = await response.json();
        if (active) setEngineStatus(data);
      } catch (err) {
        if (active) setStatusError(err instanceof Error ? err.message : "Unable to load staging status.");
      } finally {
        if (active) setStatusLoading(false);
      }
    };
    void loadStatus();
    void loadIdentitySummary();
    void loadProcessingSummary();
    const timer = window.setInterval(() => {
      void loadStatus();
      void loadIdentitySummary();
      void loadProcessingSummary();
    }, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [token]);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!API_BASE) {
      setError("Admin API address is not configured for this staging build.");
      return;
    }
    setBusy(true);
    try {
      const loginResponse = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!loginResponse.ok) {
        const data = await loginResponse.json().catch(() => ({}));
        throw new Error(data.detail ?? "Sign-in failed. Check your details.");
      }
      const loginData = await loginResponse.json();
      const accessToken = String(loginData.access_token ?? "");
      if (!accessToken) throw new Error("The API did not return an access token.");

      // This server-side role check is mandatory. A customer account is rejected
      // even if the customer knows the admin dashboard URL.
      const identityResponse = await fetch(`${API_BASE}/admin/auth/me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!identityResponse.ok) {
        await fetch(`${API_BASE}/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        }).catch(() => undefined);
        throw new Error("This account does not have administrator access.");
      }
      const identity = await identityResponse.json();
      setToken(accessToken);
      setProfile(identity as AdminProfile);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect to the API.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (token && API_BASE) {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    }
    setToken("");
    setProfile(null);
    setPassword("");
  }

  if (profile) {
    return (
      <main className="shell">
        <header className="topbar">
          <div className="brand"><span className="brand-mark">S</span><span>SPEEDY <b>LIVE</b><small>ADMIN CONSOLE</small></span></div>
          <button className="quiet-button" onClick={signOut}>Sign out</button>
        </header>
        <section className="welcome-card">
          <div className="eyebrow">ADMINISTRATOR SESSION VERIFIED</div>
          <h1>Welcome to your control centre.</h1>
          <p>Signed in as <strong>{profile.email}</strong>. The API has confirmed administrator privileges.</p>
          <div className="status-row"><span className="status-dot" /> Admin authentication active</div>
        </section>
        <section className="welcome-card" style={{marginTop: 20}}>
          <div className="eyebrow">LIVE STAGING MONITOR</div>
          <h2>Engine and infrastructure status</h2>
          <p>{statusLoading ? "Checking staging services…" : statusError || (engineStatus ? "Latest protected API status. Refreshes every 30 seconds." : "Waiting for the first status check.")}</p>
          {engineStatus && <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:13,lineHeight:1.6}}>{JSON.stringify(engineStatus, null, 2)}</pre>}
          <button className="quiet-button" onClick={() => { setEngineStatus(null); setStatusError(""); }}>Clear status display</button>
        </section>
        <section className="module-grid">
          <article className="module-card"><span>01</span><h2>Customer management</h2><p>Customer tools will appear here after the protected admin API is implemented.</p><em>Not available yet</em></article>
          <article className="module-card"><span>02</span><h2>Photorealistic swap engine</h2><p>Protected staging health is displayed above. Model inference, photo/face/body rendering and processing controls are not deployed yet.</p><em>Foundation only · Not qualified</em></article>
          <article className="module-card"><span>03</span><h2>Photo identities & consent</h2><p>Privacy-safe inventory only. Customer photos and private manifests are never exposed here.</p><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:12}}>{identitySummary ? JSON.stringify(identitySummary, null, 2) : identitySummaryError || "Loading identity inventory…"}</pre><em>Monitoring only · Engine not qualified</em></article>
          <article className="module-card">
            <span>04</span><h2>Processing queue</h2>
            <p>Privacy-safe job totals from the protected API. No customer photos, identities or personal records are exposed.</p>
            {processingSummary ? <>
              <strong>{String(processingSummary.total ?? 0)} total jobs</strong>
              <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:12,lineHeight:1.6}}>{JSON.stringify({by_status:processingSummary.by_status,by_mode:processingSummary.by_mode,queue:processingSummary.processing_queue_binding,inference:processingSummary.model_inference},null,2)}</pre>
            </> : <p>{processingSummaryError || "Loading processing queue summary…"}</p>}
            <em>Read-only operational monitoring</em>
          </article>
          <article className="module-card"><span>05</span><h2>Audit & activity</h2><p>Administrator activity and platform security events.</p><em>Not available yet</em></article>
        </section>
        <footer>STAGING ENVIRONMENT · No customer workloads · SPEEDY LIVE</footer>
      </main>
    );
  }

  return (
    <main className="login-shell">
      <section className="login-panel">
        <div className="brand"><span className="brand-mark">S</span><span>SPEEDY <b>LIVE</b><small>ADMIN CONSOLE</small></span></div>
        <div className="eyebrow">RESTRICTED ACCESS</div>
        <h1>Administrator sign in</h1>
        <p className="subtext">This area is reserved for authorised SPEEDY LIVE administrators.</p>
        <form onSubmit={signIn}>
          <label htmlFor="email">Administrator email</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
          {error && <div className="error-box" role="alert">{error}</div>}
          <button className="primary-button" type="submit" disabled={busy}>{busy ? "Verifying access…" : "Sign in securely"}</button>
        </form>
        <div className="security-note"><span>●</span> Administrator permissions are verified by the backend, not by this page.</div>
        {!API_BASE && <div className="config-note">Staging setup required: configure VITE_API_BASE_URL before connecting this dashboard to the API.</div>}
      </section>
      <footer>PRIVATE ADMIN INTERFACE · STAGING BUILD</footer>
    </main>
  );
}