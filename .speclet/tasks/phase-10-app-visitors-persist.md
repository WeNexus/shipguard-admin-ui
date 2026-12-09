Status: Not started

## Phase 10: App visitors: save visits to the DB

> Source: `plans/02-app-visitors.md`, Phase 1 (§3, §4.0–4.4, D1–D4, D9–D11, D13).
> Spans `ShipGuard_2.0_Backend` (B) and this repo (A). Ship BE and FE together, because the list endpoint's response shape changes.

## Tasks

> **Merge-safety rule (plan §5):** new files in our own module. Existing shared files get additive lines only, and only those listed in the plan's §5 table.

### Backend: schema
- [ ] **B1. Prisma models `AppUser` + `AppVisit`.** Add them to `packages/db/prisma/schema.prisma` as in plan §4.1–4.2.
  - Columns: snake_case, `@@map("app_users")` / `@@map("app_visits")`.
  - **Place both models right after `model Session`**, not at the end of the file, to stay clear of other people's appends.
  - **Relations:**
    - Only `AppUser → Store` (Cascade) is a Prisma relation, so the `Store` model gets exactly **one** back-relation line.
    - `AppVisit → AppUser` is Cascade, so visits still go when the store goes.
    - `app_visits.store_id` is a plain indexed column with no FK.
  - Unique `(shop, shopify_user_id)`, plus the listed indexes.
  - Add a WHY comment above each model: the history lives here, not in `sessions`, because sessions are wiped on uninstall. Note `email_key` as the grouping key and `visit_count` as stored on purpose.
  - Done = `prisma validate` passes.
- [ ] **B2. Additive migration.** New folder under `packages/db/prisma/migrations/`: `CREATE TABLE` ×2 + indexes + FKs. No change to existing tables.
  - The indexes are on **new, empty** tables, so plain `CREATE INDEX` is fine. `CONCURRENTLY` only matters for live tables.
  - **But the FK to `stores` briefly locks `stores`** (SHARE ROW EXCLUSIVE). If a long transaction is running on `stores`, the migration waits, and webhook writes to `stores` queue up behind it. Start the file with `SET lock_timeout = '5s';` so it fails fast instead of stalling; retry the deploy if it does.
  - Done = `migrate deploy` passes on the local DB and `migrate diff` shows no drift.

### Backend: identity
- [ ] **B3. Read `locale`, `email_verified` and `updated_at` ourselves. No change to `SessionUser`.**
  - Inside `record()` (fire-and-forget, so it costs no user-visible time), run one query on the online `sessions` row by `(shop, user_id, is_online)`, using the existing `@@index([shop, user_id])`.
  - That gives `locale`, `email_verified` and `updated_at`. `updated_at` is what B4 uses to decide whether to refresh.
- [ ] **B4. Background identity refresh after 7 days (D9).**
  - **Additive only, in shopify-core:** append a public `refresh(shop, storeId, sessionToken)` to `UserIdentityService`. It calls the existing private `exchange()` + `writeCache()`, never throws, and the existing methods stay untouched.
  - **The decision lives in our module:** `record()` calls `refresh()` without awaiting it when the B3 row's `updated_at` is more than 7 days old.
    - Allow one refresh at a time per `shop:userId` (an in-memory Set; fine with one instance).
    - The session token comes from `currentStore.sessionToken`. It's a few seconds old and valid for about 60 s, so it's fine.
  - Done = an old row triggers one exchange, and the bootstrap response time doesn't change.
- ~~**B5. Push refreshed identity into `app_users`.**~~ **Dropped (integrity check):** not needed. B6 already upserts `app_users` with whatever `identify()` returns on every app load, so once B4 has updated the cache row, the next load carries the new values. That matches D9's "a change shows from the next visit", and avoids a callback from shopify-core.

### Backend: write path
- [ ] **B6. `AppVisitorService.record()` writes to the DB (§4.3).** Replace the `Map`.
  - In one transaction: upsert `app_users` with the latest identity and `last_seen_at`. A gap of more than 30 min → insert `app_visits` (role snapshot, `user_agent`) and `visit_count + 1`; otherwise move the open visit's `last_seen_at` forward and `load_count + 1`.
  - `email_key = lower(trim(email))`.
  - New signature `record(store: CurrentStoreContext, user, userAgent)`. In `BootstrapController`, change only the one existing `record(...)` call line.
  - Fire-and-forget: not awaited, errors logged with `module`.
  - Update the class comment: it is no longer in memory on purpose.
  - Known gap, same as today: when `identify()` fails, `user` is null, so `record()` doesn't run and that load isn't recorded. Write a one-line comment at the call site.
- [ ] **B7. ⚠️ Remove the clear/since path (D4).** Delete `@Delete()` on `AppVisitorController`, `AppVisitorService.clear()`, the `since` field and the old `list()`. Only the admin UI page calls these (checked).

### Backend: read endpoints (all `AdminAuthGuard`, Swagger-documented)
- [ ] **B8. `GET admin/app-visitors/people`.** V1 list: groups by `coalesce(email_key, id)`.
  - **Query:** `page`, `limit` (default 50), `q` (first, last or full name, or email, via `ILIKE`), `role`, `lastSeen` (`today|7d|30d|90d+`), `multiStore`, `hideTeam` (default `true`: excludes emails ending in `@wenexus.io`), `sort` (`lastSeen|visits|firstSeen|name`, plus direction).
  - **Returns:** groups with totals (stores, visits, min first seen, max last seen, role counts), each group's `stores[]` child rows (from a second query for the page's groups only), and `pagination`.
  - **Filters on groups:** a group matches `role` / `lastSeen` if **any** of its store rows matches, and then the group is shown with **all** its stores. `hideTeam` drops whole groups, because the email is the same on every row of a group.
- [ ] **B9. `GET admin/app-visitors/stores`.** V2 list:
  - The last visitor via `DISTINCT ON (store_id)` with `last_seen_at DESC`, skipping team members when `hideTeam`.
  - Per-store user count and total visits, plus `stores` name, `app_status` and `installed_at`.
  - **Query:** `page`, `limit`, `q` (domain or store name), `role`, `lastSeen`, `ownerNeverVisited`, `status` (`installed|uninstalled`), `hideTeam`, `sort`.
  - `AppStatus` has six values (`INSTALLED`, `INITIALIZING`, `UNINSTALLED`, `UPDATING`, `READY`, `BLOCKED`). Filter: `uninstalled` = `UNINSTALLED`; `installed` = everything else. Show the raw value in the Status badge.
- [ ] **B10. `GET admin/app-visitors/people/:appUserId`.** Header: resolve the row, load every `app_users` row with the same `email_key` (or just that row if there's no email), and return the identity plus a `stores[]` list with the role per store.
- [ ] **B11. `GET admin/app-visitors/stores/:domain`.** Header: the store (name, domain, status, installed at) plus `people[]`, everyone who opened the app with role, visits and last seen.
- [ ] **B12. Paged visit timelines.**
  - `GET admin/app-visitors/people/:appUserId/visits?store=&page=&limit=` and `GET admin/app-visitors/stores/:domain/visits?page=&limit=`.
  - Sorted by `started_at DESC`, with user name, role snapshot, `user_agent`, `load_count` and `last_seen_at`.
- [ ] **B13. Backend verify.**
  - `npx jest` from the backend root (existing suites still pass).
  - Add unit tests for `record()`: new visit vs extend, and that a DB error is swallowed.
  - Add a test for the B4 refresh check.
  - Manual: open the app on the dev store and see the rows appear.

### Admin UI (this repo)
> All calls go through `apiFetch` / `ApiError` from `src/lib/api-client.ts`, as the current page does. That's the real convention here; the raw `fetch(BASE_URL)` in `constitution.md` is out of date.

- [ ] **A1. Types.** Rewrite `src/routes/app-visitors/type.ts` to the B8–B12 response shapes, with a comment naming the backend file each one mirrors. Remove `AppVisitorList.since` and `AppVisitorClearResult`.
- [ ] **A2. Shared helpers.** In the feature folder:
  - `formatRelative(iso)`: "2h ago", with the full date for a tooltip.
  - `RoleBadge`: keep the current three-state logic.
  - `RoleSummary`: `Owner ×1 · Staff ×2`.
  - `UserAgentLabel`: "Chrome on macOS", or "Shopify Mobile".
- [ ] **A3. ⚠️ Remove Clear list (D4).** From `index.tsx`: the `secondaryActions` Clear list, the confirm `Modal`, `runClear`, the "Tracking since" text, and the "kept in server memory only" subtitle.
- [ ] **A4. Page shell with tabs (§3.0).**
  - `index.tsx` → `IndexFilters` with tabs **Visitors | Stores**.
  - The tab, `q`, filters and sort are synced to the URL search params.
  - Search placeholder changes per tab, and search is debounced through `useDebounce`.
  - Page resets to 1 on any filter/search/tab change.
  - Primary action Refresh stays.
- [ ] **A5. Visitors tab (V1).** `visitors-table.tsx`: an `IndexTable` built from B8.
  - A group with more than one store → parent row (▸) plus `rowType="child"` rows per store.
  - A single-store person → one row showing the domain.
  - Columns: Name, Email, Stores, Role (summary), Visits, Last seen, First seen, Details.
  - The child-row domain links to `/subscribers/:domain`.
  - Filters: role, last seen, multi-store only, hide our team (on).
  - Empty state + skeleton + error `Banner`.
- [ ] **A6. Stores tab (V2).** `stores-table.tsx` from B9.
  - Columns: Store (domain, plus the name subdued under it), Status badge, Last visitor, Email, Role, Users, Visits, Last seen, Details.
  - Filters: role, last seen, owner never visited, status, hide our team (on).
- [ ] **A7. Server paging.** Prev/next with `page / totalPages`, like the Subscribers list, on both tabs.
- [ ] **A8. Detail route: store.** `app-visitors/store/:domain`: one added line in `router.tsx` (A9 adds the other), with a new `store-detail.tsx`.
  - Header card linking to `/subscribers/:domain`.
  - People card.
  - Visit timeline grouped by day (B12), paged.
  - Back action to the list, keeping the list's URL params.
- [ ] **A9. Detail route: person.** `app-visitors/person/:appUserId` with `person-detail.tsx`.
  - Header (name, email + verified badge, locale, stores with the role on each).
  - Timeline across their stores, with a store filter.
- [ ] **A10. Verify.**
  - `pnpm build` and `pnpm lint` pass. `eslint.config.js` is clean now (checked 2026-12-09, no injected block); look at it again before running lint, because the injection keeps coming back.
  - Manual in `pnpm dev` against the local backend: both tabs, search, every filter, sort, paging, both detail pages, URL state survives a reload, and team emails are hidden by default.
