# Product context

## Product

FinCheck is a personal finance tracker focused on account-aware bookkeeping: balances are derived from opening balances and transaction history (income, expense, and transfer) rather than stored as editable totals. This record governs the **ui makeover** initiative covering the web/PWA client (`client/`).

- **Scope (user-confirmed, 2026-12-22):** Web/PWA client only. Native Android screens and widgets (`android/`) stay untouched in this pass.
- **Currency focus (user-confirmed, 2026-12-22):** **INR-only** product direction (`₹`, Indian Rupee).
- **Split feature (user-confirmed, 2026-12-22):** Keep Split removed from all user-facing UI while preserving backend routes (`/api/splits`) and existing persisted records/data (per PR #3, merged at `85b9c44`).
- **Makeover intent (user-confirmed, 2026-12-22):** Broader visual redesign — rethink page layouts and information hierarchy beyond minor spacing tweaks — **while preserving** FinCheck's warm paper-and-ink editorial identity. Also include functional UX fixes discovered during audit and update the hardcoded `FinCheck · v0.1` footer in Settings.

## Audience and tasks

- **Primary audience (user-confirmed, 2026-12-22):** Individual personal daily finance tracking.
- **Situation & device split (user-confirmed, 2026-12-22):** Mobile-first for quick day-to-day logging; desktop for reviewing balances, budgets, activity history, and exporting reports.
- **Prioritized tasks:**
  1. Log an income, expense, or transfer transaction quickly with accurate account attribution.
  2. See current total balance and **per-account** balances clearly at a glance.
  3. Understand monthly budget allowance, spending pace, and affordability for the selected period.
  4. Browse, search, filter, and edit transaction activity by day.
  5. Manage accounts (including savings goals and non-goal savings accounts), categories, appearance (light/dark), password, PWA install, and PDF report export.

## Platform and stack

Observed in repository (`package.json`, `client/package.json`, `README.md`):

- **Web/PWA client:** React 18, TypeScript, Vite 6, React Router 6, TanStack React Query 5, Axios, Font Awesome 7, jsPDF / jspdf-autotable, `vite-plugin-pwa` (Workbox). Plain modular CSS under `client/src/styles/` (`base.css`, `app.css`, `components.css`, `responsive.css`, `auth.css`, `advanced-search.css`, `form-ux.css`, `transaction-form.css`).
- **Server & data (out of scope to modify):** Node.js, Express, TypeScript, MongoDB/Mongoose, JWT/bcryptjs, integer minor units (paise).
- **Android client (untouched in this pass):** Kotlin, Jetpack Compose, Gradle / TWA wrapper.
- **Quality gates:** `npm run typecheck`, `npm run lint`, `npm test` (server uses `--maxWorkers=1` when MongoMemoryServer parallel startup fails locally), `npm run build`, and visual/interactive checks across mobile (`390x844`) and desktop (`1440x900`) in light and dark themes.

## Capabilities and constraints

- **Truthful data & states:** Show real loading, empty, and error/recovery states rather than silently rendering `₹0` or empty lists. Never fabricate metrics, social proof, or unsupported features.
- **Period accuracy:** `BudgetWidget` currently derives `daysLeft`, `todayExpense`, and pace from `new Date()` regardless of the selected month in `Budget.tsx`; past/future months must show period-accurate semantics.
- **Account visibility:** `Accounts.tsx` currently hides `savings` accounts without `goalTarget > 0` (excluded from both `Balances` and `Savings Goals`). Every non-archived account must remain visible.
- **Historical records:** Retain rendering of historical `reimbursement` transaction rows in the list without re-exposing Split creation/navigation UI.
- **Accessibility & input:** Preserve keyboard navigation (`Alt+1–5`, `Alt+T`, `Alt+F`, `Alt+/`, `Esc`), proper `<dialog>` focus trapping/restoration (including `ShortcutCard`), `aria-pressed` / `tablist` semantics on segmented toggles, WCAG-compliant contrast in both themes, and comfortable mobile touch targets (`>= 40–44px`).
- **Copy constraints:** Do not leave hardcoded `v0.1` version copy out of sync with the chosen release version. Avoid referencing `"rupee"` mismatches if any legacy currency option remains, and keep user-facing copy concise and direct for INR daily tracking.
- **Git & collaboration constraints:** New task branch directly from `main` (`85b9c44`); preserve unrelated dirty/untracked files (`agent_chats.md`, `client/public/.well-known/assetlinks.json`, `AGENTS.md`, `android/.kotlin/`, and `flawless-ui-ux` skill directories). Antigravity owns implementation; Codex owns review (`agent_chats.md`, Kheera session `ui makeover`).

## Brand commitments

- **Name:** `FinCheck`.
- **Editorial identity (user-confirmed to preserve, 2026-12-22):** Warm paper-and-ink aesthetic observed in `client/src/styles/base.css` — `Fraunces` serif for display titles and tabular financial figures, `Inter` sans for UI/labels, warm off-white light canvas (`#fcfaf8`), warm dark canvas (`#15140f`), deep-green brand accent (`#2b6343` light / `#6fb893` dark), hairline dividers, and full light/dark theme support.
- **Non-goals:** Do not replace this identity with dark glassmorphism, neon fintech gradients, or marketing-page chrome.

## Sources and open questions

- **Sources inspected:**
  - `README.md` (sha256 from `flawless-ui-ux context`: `9bb8bf24779f3ab7ab8dee3e8e5095b4e6a8fbe124d8b8b525d7ea07c106debf`)
  - `package.json` (sha256: `3fef737c367467a319781ea359525f3883c104b19e281a9416358c8c36c2ff66`)
  - `client/package.json` (`version: "0.1.0"`)
  - `android/app/build.gradle.kts` (`versionName = "1.0"`, `versionCode` defaults to `1`)
  - Git tags (`v1.1.1` on `1763b7a`, `v1.1.0`, `v1.0.0`); `origin/main` at `85b9c44` (includes PR #3 Split removal)
  - `client/src/styles/base.css`, `app.css`, `components.css`, `responsive.css`, `Layout.tsx`, `SideNav.tsx`, `PillNav.tsx`, `ShortcutCard.tsx`, `Dashboard.tsx`, `Budget.tsx`, `BudgetWidget.tsx`, `Transactions.tsx`, `Accounts.tsx`, `Settings.tsx`, `ProfileSection.tsx`, `Login.tsx`
- **Confirmed vs. observed:** Audience, INR-only focus, web/PWA-only boundary, Split removal retention, broader layout redesign mandate, functional UX fixes, Settings version update, and editorial identity preservation are **user-confirmed (2026-12-22)**. Stack, version mismatches, `BudgetWidget` date bug, hidden non-goal `savings` accounts, and `ShortcutCard` glassmorphism overlay are **repository observations**.
- **Open questions / resolved decisions (2026-12-22):**
  1. **Layout direction (user-confirmed):** **Option A — Ledger Desk**, with a **docked centered `+` add trigger** inside mobile `PillNav` (replacing the floating FAB above the nav). Home leads with a unified Balance + named-account strip + compact Budget pace masthead, followed by an asymmetric two-column ledger (Where it went with % share + totals left, Recent activity right). Matching editorial workspace grids carry through Budget, Activity, Accounts, and Settings.
  2. **Canonical app version (user-confirmed):** **`1.2.0`**. Update `package.json` and `client/package.json` to `1.2.0`, inject `__APP_VERSION__` at build time via `client/vite.config.ts`, and render `FinCheck · v${__APP_VERSION__}` in `Settings.tsx`. Leave `android/app/build.gradle.kts` untouched (Android out of scope).
  3. **INR-only implementation boundary (user-confirmed):** Remove legacy multi-currency code (`USD`, `EUR`, `GBP`, `detectDefaultCurrency`, sign-up currency selector, `localeForCurrency`, and non-INR client formatting/tests) from `client/`. Server/DB `currency` field remains untouched (out of scope) for existing API/test compatibility.
  4. **Browser inspection executable (open for verification step):** `flawless-ui-ux doctor` reports Playwright `1.64.1` present but default Chromium missing at `ms-playwright\chromium-1248\...\chrome.exe`. Will probe for installed Chrome/Edge (`FLAWLESS_BROWSER_EXECUTABLE`) or verify visually with the browser subagent against a local preview server.
