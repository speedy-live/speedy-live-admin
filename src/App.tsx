import { FormEvent, useCallback, useEffect, useState } from "react";

type AdminProfile = { id: string; email: string; role: "admin"; is_verified: boolean };
type Customer = { id: string; email: string; is_verified: boolean; is_active: boolean; created_at: string };
type AuditEvent = { id: string; actor_account_id: string; actor_email: string | null; action: string; target_type: string; target_id: string; details: Record<string, unknown>; created_at: string };
type ProcessingJob = { id: string; mode: string; status: string; progress: number; stage: string; error_code: string | null; created_at: string; updated_at: string; started_at: string | null; completed_at: string | null; customer_email: string };
type Page<T> = { items: T[]; total: number; limit: number; offset: number };

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "https://speedy-live-api-staging-v2.jkhygccjii.workers.dev").replace(/\/$/, "");

async function request<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers, cache: "no-store" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail ?? `Request failed (${response.status})`);
  return body as T;
}

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [engineStatus, setEngineStatus] = useState<Record<string, unknown> | null>(null);
  const [statusError, setStatusError] = useState("");
  const [identitySummary, setIdentitySummary] = useState<Record<string, unknown> | null>(null);
  const [processingSummary, setProcessingSummary] = useState<Record<string, unknown> | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerTotal, setCustomerTotal] = useState(0);
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerOffset, setCustomerOffset] = useState(0);
  const [customerError, setCustomerError] = useState("");
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditError, setAuditError] = useState("");
  const [processingJobs, setProcessingJobs] = useState<ProcessingJob[]>([]);
  const [processingJobsTotal, setProcessingJobsTotal] = useState(0);
  const [processingStatus, setProcessingStatus] = useState("");
  const [processingJobsError, setProcessingJobsError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadCustomers = useCallback(async (offset = customerOffset, query = customerQuery) => {
    const result = await request<Page<Customer>>(`/admin/customers?limit=25&offset=${offset}&q=${encodeURIComponent(query)}`, token);
    setCustomers(result.items); setCustomerTotal(result.total); setCustomerOffset(offset); setCustomerError("");
  }, [token, customerOffset, customerQuery]);

  const loadAudit = useCallback(async () => {
    const result = await request<Page<AuditEvent>>("/admin/audit?limit=50&offset=0", token);
    setAudit(result.items); setAuditTotal(result.total); setAuditError("");
  }, [token]);

  const loadProcessingJobs = useCallback(async (status = processingStatus) => {
    const query = status ? `?limit=50&offset=0&status=${encodeURIComponent(status)}` : "?limit=50&offset=0";
    const result = await request<Page<ProcessingJob>>(`/admin/processing/jobs${query}`, token);
    setProcessingJobs(result.items); setProcessingJobsTotal(result.total); setProcessingJobsError("");
  }, [token, processingStatus]);

  const loadOverview = useCallback(async () => {
    const [statusResult, identitiesResult, processingResult] = await Promise.all([
      request<Record<string, unknown>>("/admin/engine/status", token),
      request<Record<string, unknown>>("/admin/identities/summary", token),
      request<Record<string, unknown>>("/admin/processing/summary", token),
    ]);
    setEngineStatus(statusResult); setIdentitySummary(identitiesResult); setProcessingSummary(processingResult); setStatusError("");
  }, [token]);

  useEffect(() => {
    if (!token) return;
    void loadCustomers(0).catch(err => setCustomerError(err instanceof Error ? err.message : "Unable to load customers."));
    void loadAudit().catch(err => setAuditError(err instanceof Error ? err.message : "Unable to load audit history."));
    void loadProcessingJobs().catch(err => setProcessingJobsError(err instanceof Error ? err.message : "Unable to load processing jobs."));
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    const refreshJobs = async () => {
      try { await loadProcessingJobs(); }
      catch (err) {
        if (active) setProcessingJobsError(err instanceof Error ? err.message : "Unable to refresh processing jobs.");
      }
    };
    const timer = window.setInterval(() => { void refreshJobs(); }, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [token, loadProcessingJobs]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    const refresh = async () => {
      setRefreshing(true);
      try {
        const [statusResult, identitiesResult, processingResult] = await Promise.all([
          request<Record<string, unknown>>("/admin/engine/status", token),
          request<Record<string, unknown>>("/admin/identities/summary", token),
          request<Record<string, unknown>>("/admin/processing/summary", token),
        ]);
        if (active) { setEngineStatus(statusResult); setIdentitySummary(identitiesResult); setProcessingSummary(processingResult); setStatusError(""); }
      } catch (err) { if (active) setStatusError(err instanceof Error ? err.message : "Unable to refresh system status."); }
      finally { if (active) setRefreshing(false); }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [token]);

  async function signIn(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    if (!API_BASE) { setError("Admin API address is not configured for this staging build."); return; }
    setBusy(true);
    try {
      const loginResponse = await fetch(`${API_BASE}/auth/login`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const loginData = await loginResponse.json().catch(() => ({}));
      if (!loginResponse.ok) throw new Error(loginData.detail ?? "Sign-in failed. Check your details.");
      const accessToken = String(loginData.access_token ?? "");
      if (!accessToken) throw new Error("The API did not return an access token.");
      const identity = await request<AdminProfile>("/admin/auth/me", accessToken);
      if (identity.role !== "admin") throw new Error("Administrator role verification failed.");
      setToken(accessToken); setProfile(identity); setPassword("");
      setNotice("Administrator access verified.");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to connect to the API."); }
    finally { setBusy(false); }
  }

  async function signOut() {
    if (token) await fetch(`${API_BASE}/auth/logout`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => undefined);
    setToken(""); setProfile(null); setPassword(""); setCustomers([]); setAudit([]); setProcessingJobs([]); setEngineStatus(null);
  }

  async function searchCustomers(event: FormEvent) {
    event.preventDefault(); setCustomerError("");
    try { await loadCustomers(0, customerQuery); }
    catch (err) { setCustomerError(err instanceof Error ? err.message : "Unable to load customers."); }
  }

  async function changeCustomerStatus(customer: Customer) {
    const next = !customer.is_active;
    const confirmed = window.confirm(`${next ? "Reactivate" : "Suspend"} ${customer.email}?`);
    if (!confirmed) return;
    setBusy(true); setCustomerError(""); setNotice("");
    try {
      await request(`/admin/customers/${encodeURIComponent(customer.id)}/status`, token, {
        method: "POST", body: JSON.stringify({ is_active: next }),
      });
      await Promise.all([loadCustomers(customerOffset), loadAudit()]);
      setNotice(`Customer account ${next ? "reactivated" : "suspended"}.`);
    } catch (err) { setCustomerError(err instanceof Error ? err.message : "Customer status update failed."); }
    finally { setBusy(false); }
  }

  async function refreshAll() {
    setBusy(true); setError(""); setCustomerError(""); setAuditError("");
    try {
      await Promise.all([loadOverview(), loadCustomers(customerOffset), loadAudit(), loadProcessingJobs()]);
      setNotice("Dashboard data refreshed.");
    } catch (err) { setError(err instanceof Error ? err.message : "Refresh failed."); }
    finally { setBusy(false); }
  }

  if (!profile) return (
    <main className="login-shell"><section className="login-panel">
      <div className="brand"><span className="brand-mark">S</span><span>SPEEDY <b>LIVE</b><small>ADMIN CONSOLE</small></span></div>
      <div className="eyebrow">RESTRICTED ACCESS</div><h1>Administrator sign in</h1>
      <p className="subtext">This area is reserved for authorised SPEEDY LIVE administrators.</p>
      <form onSubmit={signIn}>
        <label htmlFor="email">Administrator email</label><input id="email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required />
        <label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
        {error && <div className="error-box" role="alert">{error}</div>}
        <button className="primary-button" type="submit" disabled={busy}>{busy ? "Verifying access…" : "Sign in securely"}</button>
      </form>
      <div className="security-note"><span>●</span> Administrator permissions are verified by the backend.</div>
      {!API_BASE && <div className="config-note">Configure VITE_API_BASE_URL in the staging build environment.</div>}
    </section><footer>PRIVATE ADMIN INTERFACE · STAGING BUILD</footer></main>
  );

  const engine = (engineStatus?.photorealistic_swap_engine ?? {}) as Record<string, unknown>;
  const statusValue = (key: string) => String(engineStatus?.[key] ?? "unknown");
  const totalPages = Math.max(1, Math.ceil(customerTotal / 25));

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="brand-mark">S</span><span>SPEEDY <b>LIVE</b><small>ADMIN CONSOLE</small></span></div><div className="top-actions"><span className="admin-email">{profile.email}</span><button className="quiet-button" onClick={refreshAll} disabled={busy}>Refresh</button><button className="quiet-button" onClick={signOut}>Sign out</button></div></header>
    <section className="welcome-card"><div className="eyebrow">ADMINISTRATOR SESSION VERIFIED</div><h1>Control centre</h1><p>Protected operational tools for the SPEEDY LIVE staging environment.</p><div className="status-row"><span className="status-dot" /> Admin authentication active <span className="refresh-label">{refreshing ? "Refreshing…" : "Auto-refresh every 15 seconds"}</span></div></section>
    {notice && <div className="success-box" role="status">{notice}</div>}{error && <div className="error-box" role="alert">{error}</div>}
    <section className="overview-grid">
      <article className="metric-card"><span>API</span><strong>{statusValue("api")}</strong><small>Cloudflare control plane</small></article>
      <article className="metric-card"><span>DATABASE</span><strong>{statusValue("database")}</strong><small>D1 availability</small></article>
      <article className="metric-card"><span>AI ENGINE</span><strong>{String(engine.status ?? "unknown")}</strong><small>{engine.qualified === true ? "Qualified modes enabled" : "No qualified model modes"}</small></article>
      <article className="metric-card"><span>CUSTOMER IDENTITIES</span><strong>{String(identitySummary?.active_identities ?? "—")}</strong><small>Active records · no photos exposed</small></article>
    </section>
    <section className="admin-section">
      <div className="section-heading"><div><div className="eyebrow">CUSTOMER OPERATIONS</div><h2>Customer management</h2><p>Search customer accounts and suspend or reactivate access. Passwords and private media are never shown.</p></div></div>
      <form className="customer-search" onSubmit={searchCustomers}><input aria-label="Search customers by email" placeholder="Search by customer email…" value={customerQuery} onChange={e => setCustomerQuery(e.target.value)} /><button className="primary-button" type="submit">Search</button><button className="quiet-button" type="button" onClick={() => { setCustomerQuery(""); void loadCustomers(0, ""); }}>Clear</button></form>
      {customerError && <div className="error-box">{customerError}</div>}
      <div className="table-wrap"><table><thead><tr><th>Customer</th><th>Verified</th><th>Account status</th><th>Joined</th><th>Action</th></tr></thead><tbody>
        {customers.map(customer => <tr key={customer.id}><td><strong>{customer.email}</strong><small>{customer.id.slice(0, 8)}</small></td><td>{customer.is_verified ? "Verified" : "Unverified"}</td><td><span className={customer.is_active ? "pill-active" : "pill-suspended"}>{customer.is_active ? "Active" : "Suspended"}</span></td><td>{new Date(customer.created_at).toLocaleDateString()}</td><td><button className={customer.is_active ? "danger-button" : "quiet-button"} disabled={busy} onClick={() => void changeCustomerStatus(customer)}>{customer.is_active ? "Suspend" : "Reactivate"}</button></td></tr>)}
        {customers.length === 0 && <tr><td colSpan={5} className="empty-cell">Search for a customer or load the list.</td></tr>}
      </tbody></table></div>
      <div className="pagination"><span>{customerTotal} customer account(s) · Page {Math.floor(customerOffset / 25) + 1} of {totalPages}</span><div><button className="quiet-button" disabled={customerOffset === 0 || busy} onClick={() => void loadCustomers(Math.max(0, customerOffset - 25))}>Previous</button><button className="quiet-button" disabled={customerOffset + 25 >= customerTotal || busy} onClick={() => void loadCustomers(customerOffset + 25)}>Next</button></div></div>
    </section>
    <section className="admin-section"><div className="eyebrow">AI INFRASTRUCTURE</div><h2>Engine and service health</h2><p className="section-description">{statusError || "Protected infrastructure status. Model availability is read from the inference service, never inferred from a running server."}</p>
      <div className="detail-grid">
        <div><span>Private media</span><strong>{statusValue("private_media_binding")}</strong></div><div><span>Processing queue</span><strong>{statusValue("processing_queue_binding")}</strong></div><div><span>Deletion queue</span><strong>{statusValue("deletion_queue_binding")}</strong></div><div><span>Live calling</span><strong>{statusValue("live_calling")}</strong></div><div><span>Recording</span><strong>{statusValue("recording")}</strong></div><div><span>Qualified modes</span><strong>{Array.isArray(engine.supported_modes) && engine.supported_modes.length ? (engine.supported_modes as string[]).join(", ") : "None"}</strong></div>
      </div>
      <details className="raw-details"><summary>View full engine diagnostics</summary><pre>{JSON.stringify(engineStatus, null, 2)}</pre></details>
    </section>
    <section className="admin-section"><div className="eyebrow">PROCESSING OPERATIONS</div><h2>Queue overview</h2><p className="section-description">Recent job activity with customer and status details. Source photos, identity references and private storage keys are never exposed.</p>
      <div className="detail-grid">{Object.entries((processingSummary?.by_status ?? {}) as Record<string, unknown>).map(([key,value]) => <div key={key}><span>{key.replace(/_/g," ")}</span><strong>{String(value)}</strong></div>)}<div><span>Total jobs</span><strong>{String(processingSummary?.total ?? "—")}</strong></div><div><span>Model inference</span><strong>{String(processingSummary?.model_inference ?? "unknown")}</strong></div></div>
      <form className="customer-search" onSubmit={event => { event.preventDefault(); void loadProcessingJobs(); }}>
        <select aria-label="Filter processing jobs by status" value={processingStatus} onChange={event => setProcessingStatus(event.target.value)}>
          <option value="">All statuses</option><option value="queued">Queued</option><option value="processing">Processing</option><option value="completed">Completed</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option>
        </select><button className="primary-button" type="submit">Filter jobs</button>
      </form>
      {processingJobsError && <div className="error-box">{processingJobsError}</div>}
      <div className="table-wrap"><table><thead><tr><th>Job</th><th>Customer</th><th>Mode</th><th>Status / progress</th><th>Created</th><th>Error</th></tr></thead><tbody>
        {processingJobs.map(job => <tr key={job.id}><td><strong>{job.id.slice(0,10)}</strong><small>{job.stage}</small></td><td>{job.customer_email}</td><td>{job.mode}</td><td><span className={job.status === "failed" ? "pill-suspended" : job.status === "completed" ? "pill-active" : ""}>{job.status}</span><small>{job.progress}%</small></td><td>{new Date(job.created_at).toLocaleString()}</td><td>{job.error_code ?? "—"}</td></tr>)}
        {processingJobs.length === 0 && <tr><td colSpan={6} className="empty-cell">No processing jobs found.</td></tr>}
      </tbody></table></div>
      <div className="pagination"><span>{processingJobsTotal} matching job(s) · Showing latest 50</span><button className="quiet-button" type="button" onClick={() => void loadProcessingJobs()}>Refresh jobs</button></div>
    </section>
    <section className="admin-section"><div className="eyebrow">SECURITY & GOVERNANCE</div><h2>Administrator audit history</h2><p className="section-description">Administrative account changes are recorded with actor, target and timestamp.</p>
      {auditError && <div className="error-box">{auditError}</div>}
      <div className="table-wrap"><table><thead><tr><th>Action</th><th>Administrator</th><th>Target</th><th>Time</th></tr></thead><tbody>{audit.map(event => <tr key={event.id}><td><strong>{event.action.replace(/_/g," ")}</strong></td><td>{event.actor_email ?? event.actor_account_id}</td><td>{event.target_type} · {event.target_id.slice(0,8)}</td><td>{new Date(event.created_at).toLocaleString()}</td></tr>)}{audit.length === 0 && <tr><td colSpan={4} className="empty-cell">No audit events recorded yet.</td></tr>}</tbody></table></div><div className="pagination"><span>{auditTotal} audit event(s)</span><button className="quiet-button" onClick={() => void loadAudit()}>Refresh audit log</button></div>
    </section>
    <footer>STAGING ENVIRONMENT · ADMINISTRATOR ACTIONS ARE AUDITED · SPEEDY LIVE</footer>
  </main>;
}
