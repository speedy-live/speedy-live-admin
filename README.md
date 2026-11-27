# SPEEDY LIVE — Admin Dashboard

This is the separate administrator frontend. It is not part of the customer website.

## Implemented on staging
- React/Vite admin application with a restricted sign-in screen.
- Sign-in through the backend `POST /auth/login`.
- Mandatory backend role verification through `GET /admin/auth/me`.
- Customer accounts are rejected by the backend with HTTP 403, even if they know this dashboard URL.
- Access token is held in memory only and is revoked through `POST /auth/logout`.
- Responsive navy-blue admin shell with clearly marked non-functional module placeholders.
- GitHub Actions build verification.

## Not implemented yet
- Customer management and support operations.
- Media review, consent administration and deletion controls.
- Animation engine/model operations and job monitoring.
- Audit log and platform configuration screens.
- Full admin API endpoints and production session controls.

## Security
- Admin role is checked by the API on every protected request. Frontend hiding is not security.
- No public admin registration endpoint exists. Trusted admin provisioning uses the API repository's controlled local script.
- Protect any hosted staging admin hostname with Cloudflare Access or equivalent in addition to API role checks.
- Set `VITE_API_BASE_URL` as a public build-time API origin only. Never put secrets in VITE_ variables.
- Never commit credentials, tokens, private keys, customer data, database files or model weights.

## Deployment
The admin frontend is intended for its own separate Cloudflare Pages project and hostname. Do not deploy to production until all admin API modules, staging access protection, tests and owner approval are complete.
