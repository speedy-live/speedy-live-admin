# SPEEDY LIVE — Admin Dashboard

This repository is reserved for the separate, private operator/admin application.

## Intended admin responsibilities
- Admin sign-in and role-protected operator sessions.
- Customer/account management and support.
- Platform health, processing jobs, usage and operational monitoring.
- Approved model/engine release controls and audit history.
- Service configuration that must never be exposed to customers.

## Security requirements
- This application must be protected by server-side admin authorization on every privileged API route.
- Customer registration must never create admin accounts.
- Admin provisioning must be performed through a trusted operator-only process.
- Protect staging previews with an access gate as well as application login.
- Never commit credentials, tokens, private keys, customer data, database files, or model weights.

## Current status
No finished admin dashboard has been migrated into this repository yet. The original development prototype contains engine/research status panels, not a complete admin application. A real admin UI and its protected API operations still need to be implemented.

## Deployment policy
Deploy only to a separate admin staging project first. Do not expose production admin access or deploy to production without explicit owner approval.
