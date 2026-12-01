# SPEEDY LIVE — Admin Dashboard

This is the separate administrator frontend. Its active development branch is `staging-organization`; it is not part of the customer website.

## Implemented on staging
- Restricted sign-in through `POST /auth/login` and mandatory server-side administrator verification through `GET /admin/auth/me`.
- Access token held in memory and revoked through `POST /auth/logout`.
- Protected infrastructure and engine status, identity inventory totals and processing queue summaries.
- Customer search and paginated account listing.
- Customer account suspension/reactivation through protected API operations.
- Administrator audit history for account status changes.
- Responsive navy-blue admin console and GitHub Actions build verification.

## Not yet implemented or qualified
- Real model weight deployment, model qualification controls and GPU scheduling.
- Media review, consent administration and customer data deletion operations.
- Full administrator support inbox, platform configuration and advanced operational controls.
- Production session hardening, MFA and complete security review.

## Security
- Admin role is checked by the API on every protected request. Frontend hiding is not a security boundary.
- No public admin registration endpoint exists. Trusted admin provisioning uses the API repository's controlled operator process.
- Customer photos and identity manifests are never returned by admin list or summary endpoints.
- Customer account status changes are recorded in the API audit table; apply migration `0006_admin_audit_events.sql` to the staging D1 database before using those operations.
- Protect the staging admin hostname with Cloudflare Access or equivalent in addition to API role checks.
- Set `VITE_API_BASE_URL` as a public build-time API origin only. Never put secrets in VITE_ variables.
- Never commit credentials, tokens, private keys, customer data, database files or model weights.

## Deployment
The admin frontend is intended for its own separate Cloudflare Pages project and hostname. Work on `staging-organization` only. A successful frontend build does not prove API deployment or production readiness.
