# Habit Diary — Frontend

React 19 + Vite single-page app for Habit Diary: yearly goals, milestones, tasks, habits, a private daily journal, habit insights, email reminders with optional web push, bilingual legal pages and an optional AI planning assistant. The UI is bilingual (English/French), responsive on mobile and desktop, and built for WCAG AA keyboard and screen-reader use.

## Stack

- React 19, `react-router-dom` v7, Vite 8
- Plain CSS with custom properties; Font Awesome kit icons
- Oxlint for linting
- Playwright for end-to-end smoke tests

## Local development

Requirements: Node.js 20+ (22 recommended) and the Habit Diary API running (see the backend repository).

```bash
npm install
cp .env.example .env.local   # optional; see Environment variables
npm run dev
```

Vite serves the app at `http://localhost:5173` by default. The app uses same-origin `/v1/*` requests, and the Vite dev server proxies `/v1/*` to the hosted backend at `https://habit-diary-offw.onrender.com` so the session cookie stays first-party. If the backend's `CORS_ORIGINS` is restricted, include `http://localhost:5173` there to allow local dev writes through the proxy.

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint |
| `npm run test:e2e` | Run the Playwright smoke suite (see End-to-end tests) |
| `npm run test:e2e:report` | Open the last HTML Playwright report |
| `npm run verify` | `lint` + `build` + `test:e2e` |

## Environment variables

Vite only exposes variables prefixed with `VITE_`, and **inlines them at build time**. Rebuild after changing them; setting them on the static host at runtime has no effect.

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/` | Public base URL of the Habit Diary API, including scheme. Use `/` when the host proxies `/v1/*` to the API on the same origin (required for hosted `*.onrender.com` sites so the session cookie stays first-party). A trailing slash is stripped automatically. |

Create `.env.local` (ignored by git) for local overrides:

```bash
VITE_API_BASE_URL=/
```

Web Push configuration lives entirely on the backend (`PUSH_ENABLED` and the
`VAPID_*` variables). The frontend reads the VAPID public key from
`GET /v1/notifications` at runtime, so no push keys belong in frontend env files.

## Production build and deployment

```bash
VITE_API_BASE_URL=/ npm run build
```

Build with `VITE_API_BASE_URL=/` when the static host proxies `/v1/*` to
`https://habit-diary-offw.onrender.com` on the same origin (as in the Render,
Netlify and Vercel examples below). A direct cross-origin
`VITE_API_BASE_URL=https://habit-diary-offw.onrender.com` only works when the
frontend and API share a site (for example custom domains under the same
registrable domain), because the session cookie is `SameSite=Lax`.

Deploy the contents of `dist/` to any static host. The app uses client-side routing, so the host must serve `index.html` for every unknown path (SPA fallback) while continuing to serve hashed files from `/assets/` directly. The build also emits `/sw.js` (the Web Push service worker); serve it from the site root with `Cache-Control: no-cache` so notification clicks and payload updates take effect without stale worker scripts.

### Render: separate free static site and free API service

Two separate `*.onrender.com` services are different **sites** (`onrender.com`
is a public suffix), so a direct cross-origin API call would not send the
session cookie (`SameSite=Lax`). Instead, deploy the frontend as a **static
site** and rewrite `/v1/*` on the frontend origin to the backend service:

- A `render.yaml` Blueprint is included at the repository root. It builds with
  `npm ci --include=dev && npm run build`, publishes `./dist`, sets
  `VITE_API_BASE_URL=/` (same-origin relative requests), serves `/sw.js` with
  `no-cache`, and adds the routes:

  | Source | Destination | Action |
  | --- | --- | --- |
  | `/v1/*` | `https://habit-diary-offw.onrender.com/v1/*` | Rewrite |
  | `/*` | `/index.html` | Rewrite |

  Replace the API hostname in `render.yaml` if Render assigns a different URL
  to the backend service. Render forwards the method, body, query string,
  `Cookie` header and response `Set-Cookie` unchanged, so the session cookie is
  stored on and sent to the frontend origin.
- On the backend, set `CORS_ORIGINS` and `APP_URL` to the exact frontend origin
  (`https://habit-diary-web.onrender.com`). The API's CSRF guard still checks
  the browser's `Origin` header, so this allow-list is required even through
  the rewrite.
- Do **not** set `VITE_API_BASE_URL` directly to a different `onrender.com`
  subdomain. If you must call the API cross-origin (for example custom domains
  under the same registrable site), the session cookie must be same-site; then
  the direct API URL is possible with `CORS_ORIGINS` set accordingly.
- Render's free web service spins down after about 15 minutes without inbound
  traffic, pausing the backend's Web Push reminder dispatcher. Ping the backend
  `https://<backend>.onrender.com/healthz` every 10 minutes from an uptime
  monitor (or use an always-on plan) if reminders must fire on schedule. See
  the backend README for the full Render environment checklist, including VAPID
  keys and Neon database/RLS setup.

### SPA fallback examples

**Netlify** (`public/_redirects`, copied into `dist/` by Vite; build with
`VITE_API_BASE_URL=/`):

```text
/v1/*  https://habit-diary-offw.onrender.com/v1/:splat  200
/*     /index.html                                      200
```

**Vercel** (`vercel.json`; build with `VITE_API_BASE_URL=/`):

```json
{
  "rewrites": [
    { "source": "/v1/:path*", "destination": "https://habit-diary-offw.onrender.com/v1/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

**nginx**:

```nginx
server {
    listen 443 ssl;
    server_name app.example.com;
    root /var/www/habit-diary;
    index index.html;

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    location = /sw.js {
        add_header Cache-Control "no-cache";
        try_files $uri =404;
    }

    location / {
        add_header Cache-Control "no-cache";
        try_files $uri $uri/ /index.html;
    }
}
```

### Backend configuration checklist

The frontend is served from one origin and reaches the API either through a same-origin `/v1/*` proxy/rewrite or, when both share a site, directly. Both sides must agree:

1. **Build-time API URL** — build with `VITE_API_BASE_URL=/` when the static host proxies `/v1/*` to the API (as in the Render, Netlify and Vercel setups above). Use the public API origin (for example `https://api.example.com`) only when the frontend and API are same-site.
2. **CORS** — set the backend's `CORS_ORIGINS` to the exact frontend origin(s), comma-separated (for example `https://app.example.com`). Requests use `credentials: 'include'`; the backend allows credentials only for listed origins and rejects cross-origin state-changing requests. Keep it set even when using a same-origin `/v1/*` rewrite, because the API still validates the browser's `Origin` header on writes.
3. **Cookies and origin layout** — authentication uses an `HttpOnly`, `SameSite=Lax`, `Secure` (on HTTPS) session cookie. Serve the frontend and API on the same site, such as `https://app.example.com` and `https://api.example.com`, or behind one origin with a reverse proxy (recommended on Render). Browsers will not send a `SameSite=Lax` cookie on cross-site `fetch` requests, and separate `*.onrender.com` services are cross-site, so proxy `/v1/*` from the static site instead of calling the backend subdomain directly.
4. **Auth links** — set the backend's `APP_URL` to the deployed frontend origin so password-reset emails link back to the app.
5. **Production requirements** — the backend additionally requires `NODE_ENV=production`, a non-empty `CORS_ORIGINS`, and either Sendliberty (`SL_API_KEY` + `SL_FROM`) or SMTP settings (`SMTP_HOST`, etc.). Serve everything over HTTPS and proxy `/healthz` if your platform checks API health.
6. **AI assistant** — optional; configure it on the backend (`AI_ENABLED`, provider/base URL/key/model). The frontend degrades gracefully when AI is disabled.
7. **Reminders and notifications** — enabled daily/weekly preferences are delivered by email through the backend mail transport at the user's local time, even when `PUSH_ENABLED=false`. Optional browser Web Push can be added with `PUSH_ENABLED=true`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`. Serve the frontend over HTTPS (browsers only allow service workers and Push on HTTPS, with `localhost` as the local exception) and keep the API on the same site so session cookies accompany notification requests. While push is disabled, the Settings UI still saves reminder preferences and explains that browser push is off while email reminders continue to work. Changing VAPID keys invalidates existing browser subscriptions; users must disable and re-enable notifications on each browser.

The static host should also set gzip/Brotli compression, long-lived caching for `/assets/*` (hashed filenames), and no-cache for `index.html` and `/sw.js`.

## Reminders and notifications (email + optional Web Push)

Reminder preferences are stored on the backend and delivered by email at the configured local time. Optional browser Web Push adds a second channel through the browser Push API and a service worker; native mobile app push is not implemented or required. Browser push works in current desktop and Android browsers over HTTPS; on iOS/iPadOS, Web Push requires adding the web app to the Home Screen (Safari 16.4+).

- `public/sw.js` handles `push` (shows a notification with title/body/icon/tag) and `notificationclick` (focuses or opens the app at the payload's in-app URL). It is registered on app start from `src/main.jsx`.
- `src/lib/push.js` wraps support/secure-context checks, VAPID public-key decoding (base64url to `Uint8Array`), subscription creation/removal, and the localStorage endpoint-to-server-id map used to recognise this browser among the account's subscriptions.
- `src/components/SettingsNotifications.jsx` loads `GET /v1/notifications`, saves reminder preferences (delivered by email; optional browser push) via `PATCH /v1/notifications/preferences`, and manages browser subscriptions through `POST /v1/notifications/subscriptions` and `DELETE /v1/notifications/subscriptions/{id}`. It handles disabled push (`503 push_disabled`), denied permission, unsupported browsers, missing VAPID keys and already-subscribed browsers.
- Subscriptions are tied to the signed-in session on the backend, so logging out, revoking a device session or signing out everywhere removes them automatically. Old endpoints are also pruned by the backend when a push service reports them gone.

## Legal pages

`/terms` and `/privacy` are public, lazy-loaded, bilingual routes backed by `src/lib/legalContent.js` and rendered by `LegalLayout.jsx`. They describe the actual data model and processors (accounts, diary content, AI context, sessions, email/Web Push delivery, export and deletion, retention windows and security). Links appear on the auth screens, the app sidebar, the Settings privacy card and the legal page headers. Keep the copy aligned when data handling or providers change.

## End-to-end tests

Playwright starts the whole stack and mocks the AI provider; no real AI calls or SMTP emails are made:

- mock OpenAI-compatible AI server on `127.0.0.1:4010`
- backend API on `127.0.0.1:3101` with test env overrides
- Vite dev server on `http://localhost:4174`

`reuseExistingServer` is `false`, so stop anything already bound to those ports before running the suite. All servers are stopped when the run finishes.

### Prerequisites

1. The backend repository is checked out next to this repository (at `../` relative to `frontend/`) with its dependencies installed. If it lives elsewhere, set `E2E_BACKEND_DIR=/absolute/path/to/backend`.
2. A **disposable** PostgreSQL database is available and migrated. The backend loads its normal `.env` for shared settings, but E2E should not point at production or shared remote data. Create a local database and restricted runtime role (matching `scripts/test-schema.sh` in the backend):

```bash
# From the backend repository root (adjust credentials for your PostgreSQL setup)
createdb habit_diary_e2e
psql -d habit_diary_e2e -c \
  "CREATE ROLE habit_diary_e2e_app LOGIN PASSWORD 'e2e_password' NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;"
DATABASE_URL="postgresql://$(whoami)@localhost/habit_diary_e2e" npx prisma migrate deploy
psql "postgresql://$(whoami)@localhost/habit_diary_e2e" \
  -v ON_ERROR_STOP=1 -v app_role=habit_diary_e2e_app -f scripts/setup-rls-role.sql
```

Then export the runtime connection string before running Playwright:

```bash
export DATABASE_URL_POOLED="postgresql://habit_diary_e2e_app:e2e_password@localhost:5432/habit_diary_e2e"
# If the backend has no .env file, also export DATABASE_URL pointing at the migrated owner connection:
export DATABASE_URL="postgresql://$(whoami)@localhost:5432/habit_diary_e2e"
```

3. Browsers: locally, the config uses your installed Google Chrome channel. If Chrome is unavailable, install Playwright's bundled Chromium (`npx playwright install chromium`) and run with `PLAYWRIGHT_CHANNEL=` (empty) so the `channel` override is skipped. CI runs without a channel and installs bundled Chromium.

### Run

```bash
npm run test:e2e
# or full check
npm run verify
```

Useful options:

```bash
npx playwright test e2e/goals.spec.js       # single spec
npx playwright test --headed                # watch locally
npx playwright test --project=mobile        # mobile checks only
npm run test:e2e:report                     # open HTML report
```

### What is covered

The smoke suite runs against a shared test account created through the API in a `setup` project and removed in a `teardown` project. Destructive auth tests use a separate ephemeral account.

- Guest registration, validation, forgot-password response, login and account deletion; reset-password missing-token state; public Terms/Privacy pages in English and French
- Today dashboard: done/skip/undo, measurable amount check-in, task completion, milestone highlight, journal snippet
- Goals: status/year filters, custom animated year dropdown (mouse, keyboard, Escape) and goal creation/restore
- Goal detail: milestones, tasks, linked habits, toggling and adding a task
- Habits: filters, creation, detail calendar, monthly plan completion, backfill and rename
- Journal: save, persistence across SPA navigation, delete confirmation
- Insights: summary cards, trend, heatmap, habit breakdown, streaks, goal health and range switching (`30d`/`90d`/`12m`)
- Settings: profile/preferences persistence (timezone restored), reminder preference saving and push-disabled state, JSON/CSV export downloads, session list with non-current device revoke, sign-out-all dialog, account-delete password guard
- AI assistant: plan a goal, selective proposal acceptance, created entities on goal detail, milestone breakdown, reject all
- Mobile viewport: bottom navigation (including Insights), shell bar, no horizontal overflow on goals/habits/insights, year dropdown and modal fit
- Every test fails on unexpected `console.error`/`pageerror` output (Font Awesome kit/offline noise, expected guest 401 and favicon noise are ignored by the fixture)

The backend resets in-memory rate limits on each run because Playwright starts a fresh backend process. The suite keeps `/v1/auth` traffic under the backend's per-IP limit; avoid adding full-page reloads to specs without checking that budget.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes and pull requests to `main`. It:

1. checks out this repository and the public backend repository (`Joseph-Scripture/habit-diary`),
2. starts an ephemeral PostgreSQL service, applies migrations and grants the restricted runtime role,
3. installs dependencies and Playwright Chromium,
4. runs `npm run verify` (lint, production build, full E2E suite),
5. uploads the Playwright report and failure artifacts.

If the backend repository is renamed or made private, update the checkout step (and token permissions) in the workflow.

## Project structure

```text
src/
  App.jsx              route table with lazy-loaded pages
  main.jsx             providers (router, i18n, auth)
  components/          shell, dialogs, form fields, cards, skeletons, LegalLayout,
                       SettingsNotifications, SettingsDevices, SettingsDataExport
  context/             auth session state
  lib/                 API client, i18n, legalContent, formatting, validation,
                       errors, push helpers, device description
  pages/               Today, Goals, GoalDetail, Habits, HabitDetail, Journal,
                       Insights, AI, Settings, Terms, Privacy and auth pages
  index.css            design tokens, layout and responsive styles
public/
  sw.js                Web Push service worker (served at /sw.js)
e2e/
  config.js            ports, URLs and test credentials helpers
  mock-ai-server.mjs   deterministic OpenAI-compatible mock server
  fixtures.js          Playwright test with console/page error guard
  helpers.js           API seeding and request helpers
  setup.setup.js       creates shared test account
  cleanup.teardown.js  deletes shared test account
  *.spec.js            desktop smoke specs
  *.mobile.spec.js     mobile viewport spec
playwright.config.js   web server stack and projects
```
