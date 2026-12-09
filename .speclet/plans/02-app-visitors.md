# Plan 02: App Visitors → persistent visitor history

> Status: **DRAFT, refining.** No code until the plan is approved.
> Spans two repos: this admin UI and `ShipGuard_2.0_Backend` (`modules/app-visitor/`).

## 0. Where we are

- Today: `AppVisitorService` holds a `Map` keyed by `shop:userId` in memory. It is filled from `BootstrapController` on every app open and wiped on every deploy or restart.
- Admin UI: `src/routes/app-visitors/` is a flat table with Refresh and Clear list.
- Why it was in memory: it was built to answer one question, "who opened the app?". The data turned out to be worth much more than that.

## 1. Goal

Store every merchant-side admin visit in the DB, keep its full history, and give us two ways to look at it: **by visitor** and **by store**. Both lead to a detail page with the full history.

## 2. Use cases (ranked, to be refined)

| # | Use case | What it answers | Needs |
|---|----------|-----------------|-------|
| U1 | Support context | A merchant writes in: who are they, when did they last open the app, what did they do? | visits |
| U2 | Bug tracking | Which stores and users hit this error? Contact them before they write in. | visit events (errors, failed API calls) |
| U3 | **Audit trail = proof** (top priority, D6) | Which user changed what setting on which store, and when. Evidence against a false claim that ShipGuard changed something. | `app_activities` type `CHANGE` (D12) |
| U4 | Engagement / churn | Installed and never returned? No visit in N days? Owner never opens it? | visits |
| U5 | Agency / partner leads | Collaborators, or one email across many stores, usually mean an agency | visits + role |
| U6 | Feature usage | Which pages and features get used | visit events (page views) |
| U7 | Store timeline | Visits mixed with install, uninstall, plan change and claims, in one history | visits + existing store events |

_Add yours here._

## 3. Admin UI

### 3.0 Page layout: one page, two tabs
Use Polaris `IndexFilters` + `IndexTable`, the same pattern as the Activity Log page. One component gives us the tabs, search, filters and sort; no hand-built button group.

```
App visitors                                                    [Refresh]
┌──────────────────────────────────────────────────────────────────────┐
│ [ Visitors ] [ Stores ]                          🔍  ⚙ filters  ⇅ sort │
├──────────────────────────────────────────────────────────────────────┤
│ IndexTable for the active tab                                         │
│ ...                                                                   │
│                                              ‹  1 / 4  ›   50 per page │
└──────────────────────────────────────────────────────────────────────┘
```

- **The tab is kept in the URL** (`?tab=visitors|stores&q=…`), so Refresh and the back button keep you where you were, and a filtered view can be shared as a link.
- **Search box placeholder changes with the tab:**
  - Visitors: "Search name or email".
  - Stores: "Search store domain or name".
- **Filters:**

  | Filter | Visitors tab | Stores tab | Use case |
  |---|---|---|---|
  | Role (Owner / Staff / Collaborator / Unknown) | ✓ | ✓ (last visitor's role) | U5 |
  | Last seen (Today / 7d / 30d / 90d+ ago) | ✓ | ✓ | U4: "90d+ ago" = gone quiet |
  | Multi-store only | ✓ | — | U5: agency leads |
  | Owner never visited | — | ✓ | U4 |
  | App status (Installed / Uninstalled) | — | ✓ | data stays until redact (D3) |
  | **Hide our team** (default **on**) | ✓ | ✓ | see Q12 |

- **Sort:** Last seen (default, newest first), Visits, First seen, Name or Store.
- **Server-side paging**, `page` + `limit=50`, like Subscribers. Lists will grow, and paging only in the browser is a dead end.
- **Times:** relative ("2h ago"), with the full date in a tooltip. The full date strings we show today are hard to scan.

### V1: Visitors tab (one row per person, D1)
Polaris 13 `IndexTable.Row rowType="child"` gives nested rows natively, so no custom expand code.

```
  Name            Email                     Stores  Role             Visits  Last seen  First seen
▾ Cody Buech      cody@chandlerequipment…   2       Staff ×2         2       3h ago     3h ago    [Details]
    └ backwoods-adventure-mods.myshopify.com        Staff            1       3h ago     3h ago    [Details]
    └ freespirit-recreation.myshopify.com           Staff            1       3h ago     3h ago    [Details]
▸ Saskia Guillaume saskiagui2021@icloud.com 1       Owner            1       5m ago     5m ago    [Details]
```

- **Single-store person:** one row, no ▸. The store domain shows in place of the count, so the common case doesn't need a click.
- **Role summary:** one role → that badge; several → `Owner ×1 · Staff ×2`.
- **Child-row domain** links to the existing store page `/subscribers/:domain`.
- **Search** matches first name, last name, full name, and email. A match on any one of a person's store rows shows the whole person.

### V2: Stores tab (one row per store)
```
  Store                                  Status        Last visitor     Email               Role   Users  Visits  Last seen
  freespirit-recreation.myshopify.com    Installed     Cody Buech       cody@chandler…      Staff  2      2       3h ago   [Details]
  Free Spirit Recreation (store name, subdued, under the domain)
```
- Adds **Users** (how many people opened the app) and **Status** to what you asked for.
- "Users = 1 and that user is Staff" means the owner never came. That's the U4 signal.

### V3: Detail pages (two routes, one layout)
- `/app-visitors/store/:domain`:
  - **Header card:** store name, domain (link to `/subscribers/:domain`), status, installed at.
  - **People card:** everyone who opened the app here, with role, visits and last seen.
  - **Timeline:** every visit, newest first, grouped by day: `10:53 AM · Saskia Guillaume (Owner) · Chrome on macOS`.
- `/app-visitors/person/:appUserId`: identifies the person by any one of their `app_users` rows; the page loads every row with the same `email_key`.
  - **Header card:** name, email (+ verified badge), locale, all stores with the role on each.
  - **Timeline:** visits across all their stores, with a filter by store.
  - The route uses a row ID rather than the email, so no email shows up in URLs or the browser history.
- **Phase 2** adds audit and activity entries into the same timeline (a visit row expands to what happened during it).

### Entry points (cross-links)
- Dashboard "App visitors" card: already exists.
- Later, not in Phase 1: a small "People" card on `/subscribers/:domain`. Listed here only as an idea.

## 4. Data model

### 4.0 What the code already has (this shapes the design)
- **Identity already gets cached.** `UserIdentityService` (shopify-core) exchanges the session token for an online token **once per user, ever**. It caches name, email, `email_verified`, owner, collaborator and locale in `sessions` rows with `is_online = true`.
- **⚠️ That cache never refreshes.** The class comment says "a name does not expire". So a staff member promoted to owner, or a changed email, stays at its first value forever. The per-visit role snapshot (§3) would always repeat the first-seen role. See **Q11**.
- **`sessions` is the wrong home for history.** `SessionManagerService.removeForStore()` deletes them on uninstall, and they are a token cache owned by the auth package. Our tables copy identity from `identify()`'s result and never FK to `sessions`.
- **`SessionUser` drops `locale` and `email_verified`**, although `writeCache` stores both. To leave `SessionUser` alone (merge-safety, §5), `record()` reads them, plus `updated_at` for D9, from the `sessions` row itself in one indexed query.
- `record()` runs in `BootstrapController` behind `ShopifyUserGuard`, so it fires once per app load or reload, not on every API call.

### 4.1 `app_users`: one row per person per store
| Column | Type | Why |
|---|---|---|
| `id` | cuid | |
| `store_id` | FK → `stores`, **onDelete Cascade** | When the redact task deletes the store, the history goes with it (D3) |
| `shop` | String | Copied from the store so search and lists don't need a join |
| `shopify_user_id` | BigInt | Same type as `sessions.user_id` |
| `first_name`, `last_name` | String? | Latest value |
| `email` | String? | Latest value, as Shopify sent it |
| `email_key` | String? | `lower(trim(email))`. The V1 grouping key. Null → the row stands alone (`shop:user`) |
| `email_verified` | Boolean? | Shown as a badge in V3 |
| `locale` | String? | Merchant language, e.g. "reply in German" for support (U1) |
| `account_owner`, `collaborator` | Boolean? | Can be true, false or unknown, like today. Latest value |
| `first_seen_at`, `last_seen_at` | Timestamptz | |
| `visit_count` | Int | **Stored, not computed**, so list pages never have to aggregate `app_visits` |

- Unique: `(shop, shopify_user_id)`.
- Indexes:
  - `(email_key)`: V1 grouping.
  - `(store_id, last_seen_at)`: V2 "last visitor" (`DISTINCT ON`).
  - `(last_seen_at)`: default sort.

### 4.2 `app_visits`: one row per visit (30-min gap rule kept)
| Column | Type | Why |
|---|---|---|
| `id` | cuid | Phase 2's `app_activities` point here |
| `app_user_id` | FK → `app_users`, Cascade | |
| `store_id`, `shop` | | Store timeline without a join |
| `started_at` | Timestamptz | |
| `last_seen_at` | Timestamptz | Each reload within the gap moves it forward, giving a rough visit length |
| `load_count` | Int | App loads (reloads) inside this visit |
| `account_owner`, `collaborator` | Boolean? | Role snapshot. Only meaningful once Q11 is solved |
| `user_agent` | String? | Browser/OS, plus "Shopify Mobile" vs desktop |

- Index: `(app_user_id, started_at)` and `(store_id, started_at)`.
- **Deliberately left out of Phase 1:**
  - `landing_route`: bootstrap doesn't know which page the merchant opened, so it needs the Phase 2 browser logger.
  - `app_version`: needs the frontend to send a header.
  - `ip`: personal data with weak value. Phase 2 can decide it for the audit log (Q13).

### 4.3 Write path (per app load)
1. `identify()` returns the user (as today).
2. Upsert `app_users` with the latest identity, `last_seen_at = now`. If `last_seen_at` was more than 30 min ago, also insert a new `app_visits` row and `visit_count + 1`; otherwise move the open visit's `last_seen_at` forward and `load_count + 1`. One transaction.
3. **Fire-and-forget:** not awaited by the bootstrap response, errors only logged. Bootstrap timing doesn't change.
- Volume: one write per app load, roughly hundreds a day. Two tabs opening at the same moment can create a duplicate visit; that's acceptable with a single instance.

### 4.4 Read queries
- **V1:**
  - `GROUP BY coalesce(email_key, id)` over `app_users`, with sums, min/max, `count(*)` stores and the role mix.
  - Paged on the groups. Search with `ILIKE` on name, full name and email. The tables are small, so no trigram index.
  - The child rows of the page's groups come from one second query.
- **V2:** `DISTINCT ON (store_id)` ordered by `last_seen_at DESC` for the last visitor, plus per-store counts. Join `stores` for name, status and installed date.
- **V3:**
  - The person or store header.
  - `app_visits` paged by `started_at DESC`.

### 4.5 Phase 2: activity log, captured in the frontend only (D12)

#### Where it hooks in: the merchant frontend (`ShipGuard_2.0_Frontend`)
Nothing per feature: three hook points, all set up once at boot. Existing feature files stay untouched.

| Hook | What it catches | Where |
|---|---|---|
| **Wrap global `fetch`** | Every save. All about 26 save sites call the global `fetch`, which App Bridge patches; we wrap it again after App Bridge loads. Log POST/PUT/PATCH/DELETE to our backend, and `shopify:admin` GraphQL **mutations** (by operation name). Also any response ≥ 400 → API error. | one file, installed in `main.tsx` |
| **Route listener** | Page views. Wraps `history.pushState` / `replaceState` + `popstate`, which `BrowserRouter` uses, so `app.tsx` stays untouched | same boot file |
| **Document listeners** | Clicks, found through `composedPath()` because the UI is Polaris web components in shadow DOM: `s-button`, `s-link`, `s-clickable`, `button`, `a`, `[role=button]`, `[role=tab]`, recording the visible label (or `aria-label`). Also `window.onerror` + `unhandledrejection` → JS errors | same boot file |

- **Request bodies:**
  - **Redact** keys matching `/pass|secret|token|api.?key|auth|credential/i` before queueing (SMTP password, integration keys, Google auth).
  - `FormData` / `Blob` → record field names only, never file contents.
  - Cap at 8 KB per event; longer bodies are cut and marked `truncated`.
- **No "before" value is captured** (the frontend can't know it for free). The admin UI works it out at read time: the previous `CHANGE` event with the same raw `path` + method for the same store is the "before".
  - The first save of each path has no "before".
  - It's only accurate for endpoints that send the whole object.
- **Delivery** (as in D7):
  - The queue is kept in `localStorage`, one per tab, and flushed every 30 s, at 50 events, and on `visibilitychange` → hidden (`sendBeacon`, `application/x-www-form-urlencoded`, batch ≤ 60 KB). The backend has only json and urlencoded parsers, and urlencoded is CORS-safelisted.
  - Anything left unsent goes on the next app open.
  - The endpoint name avoids "track"/"analytics"/"collect" (ad blockers).
- **Auth:** a new `GET app-events/token` endpoint (not the bootstrap payload, §5) returns a **signed activity token**: HMAC over `store_id + shop + shopify_user_id + iat`, valid for 7 days, so batches resent on a later boot still pass.
  - Each batch carries it in the body, so the server never trusts IDs sent by the client.
  - The server works out the user and the visit at ingest. That way bootstrap never waits for the visit row.
- **Backend side = new files only:** one ingest controller + service + the table. No existing backend file changes apart from the schema lines (§5).

#### Table: `app_activities`
| Column | Type | Why |
|---|---|---|
| `id` | BigInt identity | High volume; smaller than a cuid |
| `client_event_id` | UUID, **unique** | A resent batch doesn't create duplicates |
| `app_visit_id` | FK → `app_visits`, Cascade, **nullable** | Resolved on the server at ingest: the user's latest visit started before the event |
| `page_load_id` | UUID | One per app boot. A visit spans reloads while `seq` restarts per load, so order by `(occurred_at, page_load_id, seq)` |
| `path` | String | Raw request path. Used for the "before" lookup, so that the normalised `endpoint` doesn't mix up different records |
| `app_user_id` | FK → `app_users`, Cascade | "This user's activity" without a join |
| `store_id`, `shop` | | "This store's activity" without a join |
| `type` | enum `PAGE_VIEW` · `CLICK` · `CHANGE` · `API_ERROR` · `JS_ERROR` | |
| `label` | String | Readable line: page title or route, button text, `PUT /settings/protection`, or the error message |
| `route` | String | The page the merchant was on when it happened |
| `method`, `endpoint`, `status` | String?, String?, Int? | For `CHANGE` / `API_ERROR`. `endpoint` has IDs replaced (`/claims/:id`), so changes can be grouped |
| `payload` | Json? | `CHANGE`: redacted request body (= the "after"). Errors: message + trimmed stack. Clicks / page views: null |
| `seq` | Int | Order inside the visit, from the client |
| `occurred_at` | Timestamptz | Client time (can be wrong, but gives the order) |
| `received_at` | Timestamptz, default now | Server time (trustworthy) |

- Indexes:
  - `(app_user_id, occurred_at)`
  - `(store_id, occurred_at)`
  - `(app_visit_id, seq)`
  - `(type, occurred_at)`: cross-store error list (U2)
  - `(store_id, path, occurred_at)`: the "before" lookup
- **Append-only:** no update or delete in app code. Deleted only by cascade when the store is redacted (D3 / Q9).
- **Volume estimate:** about 50–200 events per visit (clicks are most of it) × hundreds of visits a day ≈ **10–50k rows/day**, which is millions a year. Fine for Postgres with these indexes, but see Q14.

#### Admin UI (V3 timeline)
- A visit row expands to its activities, in `seq` order: `10:54:02 · Page: Protection settings`, `10:54:40 · Clicked "Save"`, `10:54:41 · Changed PUT /settings/protection (protection: on → off)`.
- **Type filter chips**, including **"Changes only"**: the proof view.
- The diff is shown as `field: before → after`, using the read-time "before" (above).

#### What frontend-only cannot see (accepted with D12)
- Changes not made through the merchant UI: our admin UI (App Controls), webhooks, cron and migrations.
- An event lost before it was sent (crash, tab killed before any flush, blocked request). This makes it weaker than server-side capture as proof.
- `AdminAuditService` (log line only, `TODO(phase-C)`) stays as it is. Out of scope.

## 5. Constraints

- **The DB is live.** The migration must be additive only. Indexes on **existing** tables use `CONCURRENTLY`. Indexes on the new tables can be plain, because those tables start empty and nothing writes to them yet.
- **GDPR:** these tables hold merchant staff names and emails. `shop/redact` has to delete them, but the redact webhooks are stubs for now (deferred on purpose), so we only list the tables here.
- **Write path:** a DB write on every bootstrap call. Keep the existing "reopen within a short window isn't a new visit" rule, and don't let a failed write block bootstrap.
- **Prod runs one backend instance**, so in-memory throttling stays safe.
- **Merge-safety (open-closed, owner rule):** colleagues work in the same repos, so every feature lives in **new files inside our own modules**. Existing shared files get only small **additive** lines. The complete list:

  | Existing file | Change | Why it can't be avoided |
  |---|---|---|
  | BE `packages/db/prisma/schema.prisma` | New models placed **right after `model Session`** (not at the end of the file, where everyone appends) + **one** back-relation line in `Store` | Prisma has a single schema file. Only `AppUser` relates to `Store`; visits and activities cascade through `AppUser`, so there's one line instead of three |
  | BE `packages/shopify-core/.../user-identity.service.ts` | Append one public `refresh()` method; existing methods untouched | The token exchange is private to this class |
  | BE `apps/main-api/.../bootstrap.controller.ts` | The existing `record(...)` call gets the store context + user agent (one line) | `record()` is already called here |
  | Admin UI `src/router.tsx` | Two route lines | The router is a single file |
  | FE `src/main.tsx` | One `installActivityTracker()` line | Boot entry |

  Everything else is new: `app-visitor` module files, the activity controller (inside the app-visitor module, so `app.module.ts` doesn't change), the tracker folder, and the admin UI feature folder.
  - **Not touched:** `SessionUser`, `main.ts`, `app.module.ts`, the bootstrap service/payload, FE `app.tsx`, FE `globalState/`.

## 6. Open questions

- ~~**Q1:** Bring over the current in-memory data, or start empty?~~ → D2
- **Q2:** Is the Shopify user ID the same across stores for the same person? Decides whether V1 groups by email or by ID.
  - Proposal: **store** rows keyed by `(shop, userId)`, which stays stable within a store even if the email changes. **Group** V1 by lowercased email. Then storage doesn't depend on the answer.
  - Email caveats: the person can change it (history splits in V1, not in storage); one person may use two Shopify accounts with different emails; `email_verified` can be false.
  - Cheap check: compare the `userId` of Cody Buech's two rows in the `admin/app-visitors` response (DevTools → Network).
- ~~**Q3:** V1 with several stores: one expandable row, or one row per store?~~ → D1
- ~~**Q4:** How long to keep history?~~ → D3
- ~~**Q5:** Keep "Clear list"?~~ → D4
- ~~**Q6:** Overlap with Activity Logs?~~ → D5
- ~~**Q7:** Delete on `app/uninstalled`, or later?~~ → D3 (corrected)
- ~~**Q8:** Which actions to log?~~ → all of them: the `fetch` wrapper catches every save without choosing (§4.5).
- ⏸ **Q9 (deferred, D13):** Proof vs. deletion. D3 deletes at `shop/redact`, but a dispute (billing, a claim) can come after uninstall, when the proof is already gone. Options: (a) delete it all at redact, as D3 says; (b) at redact, keep only `CHANGE` rows but strip name and email (the action and its time stay); (c) keep it all as a legal-claims exception (needs a legal check).
- ~~**Q10:** Track our own admin UI?~~ → D14 (skip for now). Original question: our own admin UI (App Controls) changes merchant stores too. Add the same tracker to `shipguard-admin-ui-new` (frontend only, so it's in line with D12)? Without it, the log can't show "we didn't touch it".
- ⏸ **Q14 (deferred, D13):** Keep `PAGE_VIEW` / `CLICK` forever, or prune them after N days (e.g. 180) and keep `CHANGE` + errors until redact? Clicks are about 80% of the volume.
- ~~**Q11:** The identity cache never refreshes~~ → D9
- ~~**Q12:** Hide our own team?~~ → D10
- **Q13 (Phase 2):** Save the IP on audit entries? Strengthens proof, but it's personal data.
- Note on D2: the online `sessions` rows already hold each user's first exchange (`created_at`). A one-time backfill would give real "first seen" dates. Not proposed; D2 stands unless you want it.

## 7. Decisions log

- **D1 (2026-12-09):** V1 shows one row per person, expandable to their stores. Rejected: one row per store, because the same name appearing twice reads badly.
- **D2 (2026-12-09):** Start empty. Don't bring over the in-memory data.
- **D3 (2026-12-09):** Keep history until `shop/redact` arrives (about 48h after uninstall), then delete that store's visitor data. Not at `app/uninstalled`. The redact handler is still a stub, so this deletion ships with the GDPR redact task, not with this plan.
- **D4 (2026-12-09):** Remove "Clear list".
  - ⚠️ **Removal:** the Clear list button, its confirm modal, and the backend `DELETE admin/app-visitors` endpoint plus `AppVisitorService.clear()`. Nothing else calls that endpoint.
  - `since` / "Tracking since" also goes, since the data no longer resets on deploy.
- **D5 (2026-12-09):** Don't pull from Activity Logs. They can't say who did something: `WidgetLog` has `storeId`/`shop`, type, `logFrom` (`BACK_END` / `STORE_FRONT`) and `message`, but no user. Its writers are system jobs (widget, upsell and translation migrations), not merchant actions. The "Activity Log" page shows this table (`GET admin/api/logs`, "Widget logs"), so the page name is misleading. So "which user did what" (U3) is new data and goes in `audit_log`.
- **D6 (2026-12-09):** U3 is the top priority. Record which user changed what on which shop, with before and after values, as proof against false claims. Its own append-only `audit_log` (§4).

- **D7 (2026-12-09):** Two ways of capturing activity, both in Phase 2:
  - **Setting changes:** a global audit interceptor on the server. It logs successful POST/PUT/PATCH/DELETE requests with `currentStore.userId` (merchant) or `request.admin` (our team).
  - **Why the server:** one file covers about 70 endpoints and every new one, whereas the frontend has saves spread over about 26 files plus a second repo.
  - **Behavior** (page views, clicks, errors): browser queue, sent with a `sendBeacon` on `visibilitychange` → hidden, plus a periodic flush. The queue is kept in `localStorage` and the beacon carries a signed visit token.
- **D8 (2026-12-09):** Phase 1 only saves visits. The activity logger (D7) is Phase 2.
- **D9 (2026-12-09):** Identity must update: name, email and role. `UserIdentityService` re-runs the online-token exchange in the background when the cached `sessions` row is older than **7 days**. Bootstrap is never delayed.
  - The new values update both the cache and `app_users`.
  - The visit's role snapshot is what we knew at visit start; a change shows from the next visit.
- **D10 (2026-12-09):** "Our team" = any email ending in `@wenexus.io` (case-insensitive). "Hide our team" filter is on by default on both tabs.
  - Stores tab: "last visitor" skips team members, and a store that only our team visited (e.g. our dev store) drops out while the filter is on.
  - Team visits are still recorded; only the view hides them.
- **D11 (2026-12-09):** Tables `app_users` + `app_visits` as in §4.1–4.2, kept separate from `sessions`.
- **D12 (2026-12-09) — ⚠️ reverses part of D7 and D6:**
  - **What changed:** all activity, including setting changes, is captured in the **frontend only**. The server-side audit interceptor and the `audit_log` table are dropped. Everything goes into one table, `app_activities` (§4.5).
  - **Reason (owner):** colleagues are working across the backend, and frontend merge conflicts are easier to resolve.
  - **Note:** the interceptor would have been one new file plus one line in `main.ts`, not edits across the backend.
  - **Accepted trade-offs:** no server-side proof; no capture of changes outside the merchant UI (§4.5, "What frontend-only cannot see").
- **D13 (2026-12-09):** **No deletion of any kind** in Phases 1–2: no pruning, no retention job, no redact handling. Every deletion decision (D3 timing, Q9, Q14) is deferred to a later, separate decision.
  - The FKs stay `onDelete: Cascade` to `stores`, so a future redact can delete the store row and take the history with it. Today nothing in the code deletes `stores` rows (checked), so the cascade never fires.
- **D14 (2026-12-09):** No tracking in `shipguard-admin-ui-new` (our devs and support) for now. `app_activities` stays merchant-only, so there's no `actor_type` / `admin_id` yet. Adding them later is an additive migration.
  - Accepted gap: team changes made through App Controls don't show in a store's timeline.

## 8. Phases

### Phase 1: Save visits to the DB
- **Backend:**
  - Add `app_users` + `app_visits` (§4.1–4.2; additive migration, new tables only).
  - `AppVisitorService.record()` writes to the DB instead of the `Map` (§4.3), and reads `locale` / `email_verified` / `updated_at` from `sessions` itself.
  - D9: background identity refresh after 7 days. The decision sits in `record()`; the exchange is a new public `refresh()` appended to `UserIdentityService`.
- **Backend endpoints** (§4.4), each with `page`, `limit`, `q`, filters and `sort`:
  - `GET admin/app-visitors/people`
  - `GET admin/app-visitors/stores`
  - `GET admin/app-visitors/people/:appUserId`
  - `GET admin/app-visitors/stores/:domain`
  - plus paged visits for each detail page.
- ⚠️ **Removal:** `DELETE admin/app-visitors`, `AppVisitorService.clear()` and `since` (D4).
- **Admin UI:**
  - One page, `IndexFilters` tabs Visitors and Stores (§3.0), tab and search kept in the URL.
  - V1 with `rowType="child"` nested rows, and V2.
  - Two V3 detail routes (store, person) with the visit timeline.
  - Remove Clear list + modal + "Tracking since" (D4).

### Phase 2: Activity logger
- **Backend** (new files only):
  - `app_activities` table.
  - The ingest endpoint, which checks the signed visit token.
  - New `GET app-events/token` returns the signed activity token. Bootstrap is untouched.
- **Merchant frontend:** the boot-time tracker (fetch wrapper, route listener, click + error listeners), redaction, and the `localStorage` queue + beacon.
- **Admin UI:** V3 timeline with activity, type filters, "Changes only", and the before → after diff.
- No open questions. (Q9 and Q14 are deferred, D13; Q10 skipped, D14.)
