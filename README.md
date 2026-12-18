# Party Gift Eligibility Dashboard

A config-driven, static GitHub Pages analytics dashboard for tracking party sales targets, DMT-102 quantity targets, and gift tier eligibility.

---

## Features

- **Overview Dashboard**: Headline KPIs (total parties, committed gift value in ₹ with Indian lakh/crore grouping, sale vs standard target %, total DMT-102 sold), 5 clickable tier breakdown cards, Eligibility Funnel chart, Status Distribution donut, Gift Value by State bar chart with click-to-drill into Cities, and "Closest to Next Unlock" leaderboard.
- **Parties Data Grid**: `@tanstack/react-table` grid with global search, cascading State/City filters, Tier/Status & Gift Type filters, multi-column sorting (`Shift` + click), inline progress bars, expandable detail drawers, CSV export of filtered views, and print-friendly layout.
- **Party Detail Modal**: Complete 4-tier ladder (`Standard`, `Standard + DMT-102`, `Alternate`, `Alternate + DMT-102`) with exact remaining sale & DMT gap analysis.
- **Config-Driven Architecture**: All sheet IDs, tab names, column mappings (`COLUMN_MAP`), stacking mode (`supersede` vs `additive`), and login credentials live in `src/config.ts`.
- **Pluggable Data Adapters**:
  - `appsScript` (default): Fetches live JSON from Google Apps Script `doGet`, falling back automatically to `/public/data/sample.json` when `APPS_SCRIPT_URL` is blank.
  - `xlsx`: Extracts `/public/data/export.xlsx` at build time using SheetJS (`xlsx`).
- **Role-Based Access & Phase 2 Dispatch Scaffold**: `SUPER_ADMIN` vs `ADMIN` permission gating via `src/auth/PermissionGuard.tsx`, plus a Phase 2 dispatch tracking form (`doPost` → `"Dispatches"` sheet) gated behind `ENABLE_PHASE_2_DISPATCH = false`.

---

## Local Development (Zero Setup)

```bash
npm install
npm run dev
```

By default, `src/config.ts` sets `DATA_SOURCE: 'appsScript'` and `APPS_SCRIPT_URL: ''`. When `APPS_SCRIPT_URL` is empty, the app automatically loads `/public/data/sample.json` so everything works out of the box.

Run unit tests:

```bash
npm test
```

Default login credentials (configured in `src/config.ts`):

| Role | Username | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| `SUPER_ADMIN` | `superadmin` | `SuperAdmin@2026` | Full access: view, filter, export, Config & Access view, user management, Phase 2 edits & deletes |
| `ADMIN` | `admin` | `Admin@2026` | Operational access: view, filter, export, Phase 2 dispatch marking (no config/user management or deletes) |

> **Security Note:** On a static host (GitHub Pages), client-side login credentials in `src/config.ts` are a **convenience gate**, not hardened security—anyone with access to the built bundle or public repo can inspect client-side JS. For real access protection, keep the repository **private** (with GitHub Enterprise/private Pages) and/or move credential verification into the Google Apps Script layer (`Code.gs`).

---

## Connecting a Live Google Sheet (Google Apps Script)

1. Open your Google Sheet and go to **Extensions → Apps Script**.
2. Paste the contents of [`Code.gs`](./Code.gs) into the script editor.
3. Update `SPREADSHEET_ID` in `Code.gs` (or pass `?sheetId=...` from `src/config.ts`).
4. Click **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Copy the Web App URL (ending in `/exec`).
6. Open `src/config.ts` and paste the URL into `APPS_SCRIPT_URL`, and set `SPREADSHEET_ID` to your sheet's ID.

### Enabling Phase 2 Dispatch Writes (After Phase 1 Sign-off)

1. In Google Apps Script: **Project Settings → Script Properties**, add `DISPATCH_SHARED_SECRET` with a strong random secret.
2. In `src/config.ts`, set `PHASE_2_SHARED_SECRET` to the same secret and flip `ENABLE_PHASE_2_DISPATCH: true`.

---

## Switching to the Bundled Excel (`xlsx`) Source

1. Place your workbook at `public/data/export.xlsx` (ensure the worksheet tab matches `config.TAB_NAME`, default `'Data'`).
2. In `src/config.ts`, change:
   ```ts
   DATA_SOURCE: 'xlsx',
   ```
3. Run `npm run build` (Vite reads `public/data/export.xlsx` at build time via SheetJS and bundles the extracted rows).

---

## Pointing to a New Quarter's Sheet (1-File Change)

Open **`src/config.ts`** and update:

1. `SPREADSHEET_ID` → paste the new Google Sheet ID (or replace `public/data/export.xlsx` if using `xlsx` mode).
2. `PERIOD_LABEL` → e.g. `'Jan–Mar 2027'`.

No other files need to be modified as long as the `"Data"` tab keeps the same column layout (and if columns shift, update only `COLUMN_MAP` in `src/config.ts`).

---

## GitHub Pages Deployment

1. Push this repository to GitHub with `main` as the default branch.
2. In GitHub repo **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main` — `.github/workflows/deploy.yml` automatically:
   - Runs `npm test`
   - Sets `VITE_BASE_PATH=/<repo-name>/` for project pages (or `/` for `<user>.github.io`)
   - Builds `./dist` (including `public/404.html` SPA fallback) and deploys to GitHub Pages.
