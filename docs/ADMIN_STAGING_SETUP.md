# Admin staging frontend

This is a separate administrator-only frontend. It does not contain customer pages.

## Local/staging build configuration
Set `VITE_API_BASE_URL` to the HTTPS origin of the staging FastAPI service in the build environment. The value is public configuration, not a secret.

## Sign-in flow
1. The admin submits credentials to the API's `POST /auth/login`.
2. The frontend calls `GET /admin/auth/me` using the returned short-lived bearer token.
3. The backend checks the current account role and verification/active state. Customer accounts receive HTTP 403 and are not shown the admin shell.
4. Sign-out calls `POST /auth/logout` to revoke the token.

The access token is kept in component memory only; a page refresh requires signing in again.

## Current limitations
The dashboard shell is functional as a separate frontend, but customer management, media review, engine operations, audit logs and other admin modules are not implemented. Do not treat the placeholder module cards as working controls.

Before hosting this public staging UI, protect the staging hostname with Cloudflare Access or equivalent administrator identity gating as an additional layer. Backend role checks remain mandatory. Do not use a VITE_ variable for secrets.
