# SPEEDY LIVE Admin — implementation status

This repository is reserved for the separate operator dashboard. It is intentionally not connected to the customer website.

## Current state
- Repository and staging branch are established.
- No working admin frontend has been migrated or implemented yet.
- No login, session management, user-management controls, engine controls, media review, audit log, or operational dashboard is available.

## Security requirement before UI integration
The API must first provide real server-side administrator authentication, trusted admin provisioning, role checks on every admin endpoint, session revocation, audit logging, and tests proving customer tokens cannot access admin resources. Hiding controls in a browser is not access control.

Do not deploy an unauthenticated admin panel. Do not expose secrets, customer media, or internal API credentials in this public repository.
