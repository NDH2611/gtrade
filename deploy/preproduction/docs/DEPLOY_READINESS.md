# MILA GLOBAL — Production-prep v1 (not a production deployment)

Source snapshot audited: `origin/main` at `515be8f`, before later README-only commit `bafba40`.

## What is installed

- `run-checks.ps1`: checks required application/deployment files, Git whitespace, Node version; optional build & test commands.
- `docker/compose.postgres.yml`: **optional isolated database sandbox** on `127.0.0.1:55432`, named volume; does not affect an existing local PostgreSQL installation on port 5432.
- `start-sandbox-db.ps1`: generate private sandbox password and start/stop/check the test database if Docker Desktop is available.

No frontend/backend source files, existing `deploy/` files, `.env` files, real PostgreSQL, Docker volumes or data are changed by the installer. The Docker sandbox is only created when explicitly started.

## Quickstart (Windows PowerShell)

```powershell
cd C:\gtrade
powershell -ExecutionPolicy Bypass -File .\deploy\preproduction\run-checks.ps1 -Repo C:\gtrade -Build
```

To run the database sandbox *only if Docker Desktop is already installed and running*:

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy\preproduction\start-sandbox-db.ps1
powershell -ExecutionPolicy Bypass -File .\deploy\preproduction\start-sandbox-db.ps1 -Status
# stop container without deleting the database volume:
powershell -ExecutionPolicy Bypass -File .\deploy\preproduction\start-sandbox-db.ps1 -Stop
```

## Important source-specific blockers, not hidden by PASS results

1. `backend/data-source.ts` imports `dotenv/config`, but `backend/package.json` does not directly declare `dotenv`. The current migration command must be separately validated with the actual toolchain and a **disposable** database; do not run on live data yet.
2. Existing migration files are in `backend/src/migrations/`; `backend/migrations/` also contains an older partial set. Confirm the intended TypeORM glob and run migrations against a dedicated test database first.
3. Existing `deploy/scripts/install-services.sh` assumes Linux `/opt/mila`, `/etc/mila`, `/usr/bin/npm`, `systemd`, Nginx and populated environment files. This pack does not call it.
4. `frontend` uses build-time `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`. For a real domain, configure **before** `npm run build`.
5. `backend` requires `DATABASE_URL` and `JWT_SECRET`; production also requires `FRONTEND_URLS`. Never commit values. Seed admin requires `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
6. The backend serves uploads from `backend/uploads`; persistent storage and off-site backups are mandatory in production.
7. Local builds and a sandbox DB **do not** prove end-to-end Admin, CMS, media, contact forms, security, DNS or HTTPS. UAT and Linux deployment remain outstanding.
8. Do not set `NODE_ENV=production` for a local browser session unless you have validated cookie `Secure` behavior and the site origin; HTTP cookie logins differ from HTTPS production.

## Once VPS + domain are acquired

1. Obtain Ubuntu VPS and secure SSH/firewall; provision runtime and PostgreSQL, back up config and DB.
2. Check out a tagged `main` release. Verify actual Node/npm path for systemd and install dependencies using lockfiles.
3. Populate private env files, run reviewed migrations and verify DB before starting services.
4. Configure Nginx/reverse proxy; set GoDaddy A/AAAA records only to real VPS IP.
5. Issue TLS certificate after DNS propagation and port 80/443 reachability.
6. Execute `deploy/scripts/verify.sh DOMAIN` plus authenticated Admin/CMS/upload/contact/manual UAT and restore test.
7. Configure monitoring, automatic renewal, off-site backups and rollbacks before announcing public readiness.

## Safety rules for AI and maintainers

- Work on `main` or a feature branch created from current `main`; never silently merge the old standalone `feature/backend` tree over newer source.
- Preserve Figma layout, logo, shared gutters, transition CSS, and CMS publication rules.
- Check Git diff before staging; stage only `deploy/preproduction/` for this package.
- Never commit real `.env` secrets, `docker/.env`, database volumes or uploaded user content.
- This release adds **preparation tooling**, not production readiness certification.
