# MILA GLOBAL — V4 Ubuntu VPS Deployment Runbook (Pre-purchase)

**Status:** Preparation only. No VPS has been configured or publicly verified. Based on `main` source archived at commit `515be8f` plus confirmed V1/V2/V3 test logs (V3 `936cb1f`). Verify file paths and dependencies again at deployment time.

## Architecture

Browser -> GoDaddy DNS -> VPS Nginx (ports 80/443) -> Next.js `127.0.0.1:3000`, NestJS `127.0.0.1:3001` (`/api/v1/`, `/uploads/`); backend -> PostgreSQL local port 5432. Service code lives under `/opt/mila`; configurations in `/etc/mila/*.env`; uploads in `/opt/mila/backend/uploads`.

## Before purchase (Windows)

1. V1/V2/V3 are already committed on `main`; keep sandbox credentials **out of Git**.
2. Install V4 files without touching app code. Run `run-v4.ps1` on Windows (structural checks). If WSL is available, additionally run `bash -n` for each `.sh` file and render a sample domain into temporary files. This is a rehearsal, not a live Linux deployment.
3. Check Git status and commit only `deploy/preproduction/v4/` after inspection.

## Once VPS is purchased (Ubuntu 24.04 LTS)

1. **Provision securely:** create a non-root SSH user, restrict SSH access, enable firewall (public 22/80/443, with 22 restricted where feasible), install security updates. Configure provider firewall too. Do not expose 3000, 3001 or PostgreSQL 5432 publicly.
2. Install compatible Node.js >=22, PostgreSQL, Nginx, Python3, Git, `pg_dump`/`pg_restore`, certbot. Confirm exact package versions and commands for the chosen Ubuntu environment.
3. Clone a pinned release commit into `/opt/mila`; do not deploy directly from mutable branch without tracking the SHA. Create `mila` service account and ensure ownership. Separate persistent uploads from disposable code for safe rollback; **current service configuration assumes `/opt/mila/backend/uploads`**.
4. Create PostgreSQL role/db with least privilege. Restrict DB to localhost. Do not reuse sandbox credentials. Generate strong unique passwords and JWT_SECRET. Keep secrets in `/etc/mila/backend.env` and `/etc/mila/frontend.env` with restrictive permissions; never commit them. Verify both are readable by the service account under the final systemd permissions.
5. Set **public** `SITE_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL`, `FRONTEND_URLS` to HTTPS values; `API_INTERNAL_URL` to `http://127.0.0.1:3001/api/v1`. `NEXT_PUBLIC_*` is embedded at frontend build time. Before DNS is live, build on a rehearsal host with an intended final domain but **do not call it fully tested**.
6. Run `bash deploy/preproduction/v4/ubuntu-preflight.sh /opt/mila`. Expect failures until software and env files are provisioned. Run `bash deploy/preproduction/v4/build-release.sh --check /opt/mila` (no changes). After review, run build explicitly as service user with `MILA_CONFIRM_BUILD=YES`, `SITE_URL=https://your-domain`, `NEXT_PUBLIC_SITE_URL=https://your-domain`, and `NEXT_PUBLIC_API_URL=https://your-domain/api/v1` in the process environment and `--apply`. Do not source root-only private secrets into the build shell.
7. **Backup before migrations**, inspect source migrations for backward compatibility, apply them manually to the intended production DB only after confirming `DATABASE_URL`, and keep a verified rollback plan. `build-release.sh` deliberately does NOT migrate.
8. Render config via `bash deploy/preproduction/v4/render-nginx.sh example.org /opt/mila /tmp/mila.nginx.conf` (use actual domain). Review `server_name`, routes, HTTPS and headers. Existing `deploy/scripts/install-services.sh` installs systemd/Nginx files and is **not a zero-risk dry-run**. Invoke only on a new VPS after reading every line and validating config, including whether existing Nginx sites/defaults conflict.
9. Test Nginx (`nginx -t`) before reload. Start only verified services; inspect `journalctl -u mila-backend -u mila-frontend`. Test localhost `/api/v1/health` and browser routes before public release.
10. GoDaddy DNS: A record for root -> public IPv4; optional `www` record. Allow DNS propagation. Issue Let's Encrypt certificate **only after domain resolves to VPS and ports 80/443 work**. Re-test renewal and redirects. Review CSP/CORS/cookies, upload persistence, robots and sitemap.
11. Final production UAT: login, media persistence, CMS Draft/Publish, Product/News translations, contact Leads, backup and **actual test restore** to a separate DB, mobile UI, permissions, HTTPS. Only then call it production-accepted.

## Backup and rollback

- Existing `deploy/scripts/backup.sh` saves custom-format PostgreSQL dump and uploads archive. Copy encrypted copies off-server with a retention policy.
- `check-backup.sh` verifies **format only**, not a successful data recovery. Rehearse `pg_restore` into an isolated database using non-production credentials; compare counts and test file reads. Never restore over live database as part of V4.
- Source rollback: pin and retain previous Git SHA / release tree, rebuild with the correct environment, switch after checks, restart services. **Database migration rollback is separate**; do not automatically `migration:revert` on production. For destructive migrations a verified DB restore may be required.
- Record all commands, restore locations, and recovery time in a deployment log. Stop services before replacing live code only in a scheduled maintenance window.

## Known risks to validate before production

- `deploy/scripts/install-services.sh` uses `ln -sfn` to configure Nginx. Review against live sites and make backups first.
- Systemd backend/frontend run from `/opt/mila/*`, with env in `/etc/mila`; ensure runtime permissions and `npm` path match the actual Node install.
- Site content drafts and media must not be exposed; test with non-admin identities.
- `backend/data-source.ts` imports `dotenv/config` and uses `DATABASE_URL`; verify exact migration invocation on the VPS and install required dependencies. Keep prod credentials out of logs.
- Frontend assets and logo/UI: confirm with real browser and mobile screenshots, not build output alone.
- Legal/privacy content requires business sign-off; production monitoring and incident response remain to be designed.

## Success criteria for V4

Offline checks of source path/layout, Nginx routing, service env paths, release build script safety, Bash syntax on Linux, and backup format validation (with a sample dump). Production implementation and disaster recovery drill are **V5**.
