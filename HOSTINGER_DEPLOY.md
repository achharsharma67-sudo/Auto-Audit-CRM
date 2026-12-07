# Deploying Unified Victor Growth CRM (Audit + Calling) on Hostinger Managed Node.js

## 1. Prerequisites
- A **Browserless.io** account for remote Chromium PDF rendering (`BROWSER_WS_ENDPOINT`):
  - Use the root CDP WebSocket URL (NOT `/chromium/playwright`):
    `wss://production-lon.browserless.io?token=YOUR_BROWSERLESS_TOKEN`
- A **Supabase** project with the existing Calling CRM tables (`leads`, `call_logs`, `recordings`, `caller_shifts`, `skipped_leads`) and Storage bucket (`recordings`).
- API keys: `GEMINI_API_KEY`, `SERPER_API_KEY`, and optionally `GOOGLE_API_KEY`.
- Strong `ADMIN_KEY` (minimum 20 characters) and `SESSION_SECRET` (minimum 32 characters).

## 2. Build the Upload Package Locally
Run inside the `HOSTINGER` project folder:
```bash
npm install
npm run package:hostinger
```
This creates **`hostinger-deploy.zip`** (including bundled `public/fonts/*.ttf`, `public/report-assets/`, and `public/calling-logo.jpg`; excluding `node_modules`, `.next`, `.env`, `calling-source/`, and `*.db`).

## 3. Hostinger hPanel Setup
1. Open **hPanel → Websites → Create/Manage → Node.js Web App** → **Upload your app files**.
2. Upload **`hostinger-deploy.zip`**.
3. **Node.js Version**: Select **Node 24** (recommended) or Node 22 / 20+.
4. **Build & Start Commands**:
   - Install command (automatic): `npm install`
   - Build command: `npm run build`
   - Start command: `npm start`
5. **Environment Variables** (add in hPanel):
   - `GEMINI_API_KEY` = your Gemini API key
   - `SERPER_API_KEY` = your Serper.dev API key
   - `GOOGLE_API_KEY` = your Google PageSpeed/CrUX key (optional)
   - `DISABLE_BROWSER_CRAWL` = `true`
   - `BROWSER_WS_ENDPOINT` = `wss://production-lon.browserless.io?token=YOUR_BROWSERLESS_TOKEN`
   - `DATA_DIR` = `./data`
   - `ADMIN_KEY` = `YOUR_STRONG_ADMIN_KEY_MIN_20_CHARS`
   - `SESSION_SECRET` = `YOUR_RANDOM_SESSION_SECRET_MIN_32_CHARS`
   - `AUDIT_PASSCODE` = `YOUR_4_DIGIT_AUDIT_PASSCODE`
   - `CALLING_ADMIN_PASSCODES` = `YOUR_ADMIN_PASSCODE_1,YOUR_ADMIN_PASSCODE_2`
   - `DESK_A_PASSCODE` = `YOUR_DESK_A_PASSCODE`
   - `DESK_B_PASSCODE` = `YOUR_DESK_B_PASSCODE`
   - `DESK_C_PASSCODE` = `YOUR_DESK_C_PASSCODE`
   - `SUPABASE_URL` = `https://YOUR_PROJECT_REF.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = `YOUR_SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_RECORDINGS_BUCKET` = `recordings`
6. Deploy / Restart the app.

## 4. Portal Architecture & Health Checks
- `/` — Unified Workspace Gateway (select Auto Audit CRM or Calling CRM).
- `/audit` — Auto Audit CRM (unlocked with `AUDIT_PASSCODE`; 12h httpOnly signed cookie; 5 wrong attempts per IP / 15 min → HTTP 429).
- `/calling` — Calling CRM (server-verified passcodes per role: `admin`, `A`, `B`, `C`; 12h httpOnly signed cookie; strict role-scoped `/api/calling/sync/state`).
- `GET /api/health` — Public health check (`status`, `nodeVersion`, `db`, `dbDriver`, `pdfBrowserMode`).
- `GET /api/calling/health` — Authenticated Calling CRM check (`{ status, db, storage }`, no lead counts).

## 5. Protecting Your Audit SQLite Database Before Redeploying
Because uploading a new `.zip` may overwrite `./data/audit-crm.db`:
- **Download backup before redeploy**:
  `curl -H "x-admin-key: YOUR_STRONG_ADMIN_KEY_MIN_20_CHARS" -o audit-crm-backup.db https://your-domain.com/api/admin/backup`
- **Restore after redeploy**:
  `curl -X POST -H "x-admin-key: YOUR_STRONG_ADMIN_KEY_MIN_20_CHARS" "https://your-domain.com/api/admin/restore" -F "file=@audit-crm-backup.db"`
