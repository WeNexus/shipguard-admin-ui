Status: Not started

## Phase 11: Activity logger (frontend-captured)

> Source: `plans/02-app-visitors.md`, Phase 2 (§4.5, D7, D12–D14).
> Spans `ShipGuard_2.0_Backend` (B), `ShipGuard_2.0_Frontend` (F) and this repo (A). Depends on Phase 10 (`app_visits`, `app_users`).
> **No deletion of any kind (D13). Merchant UI only; this repo is not tracked (D14).**

## Tasks

### Backend (new files only, plus the schema lines: plan §5)
- [ ] **B1. Prisma model `AppActivity` + enum `AppActivityType`** (`PAGE_VIEW`, `CLICK`, `CHANGE`, `API_ERROR`, `JS_ERROR`), as in plan §4.5.
  - BigInt identity `id`, unique `client_event_id` (UUID).
  - **FKs:**
    - To `AppUser` (Cascade) and `AppVisit` (nullable, Cascade).
    - **No relation to `Store`**, so `Store` isn't touched again; `store_id` is a plain indexed column and the cascade runs through `AppUser`.
    - Place the model next to the Phase 10 models.
  - **`app_visit_id` is nullable**: it is resolved on the server at ingest (B5), and an event can arrive before its visit row has been committed.
  - **Two extra columns (integrity check):**
    - `page_load_id` (UUID, one per app boot). A visit spans reloads (`load_count`), but `seq` restarts on each load. Order within a visit by `(occurred_at, page_load_id, seq)`.
    - `path` (raw, not normalised). The "before" lookup must use it: `/claims/:id` would mix up different claims.
  - Indexes: `(app_user_id, occurred_at)`, `(store_id, occurred_at)`, `(app_visit_id, occurred_at)`, `(type, occurred_at)`, `(store_id, path, occurred_at)`.
  - Add a WHY comment: append-only, captured in the frontend (D12), the "before" value is worked out at read time, no deletion (D13).
- [ ] **B2. Additive migration.** A new table with plain indexes (the table is new and empty).
- [ ] **B3. Activity token.**
  - A small service that signs and checks a token: an HMAC-SHA256 over `{storeId, shop, shopifyUserId, iat}`.
  - All of these are known **synchronously** in bootstrap, so issuing the token never waits on the DB (see B4).
  - **Valid for 7 days from `iat`**, so a queue resent on a later boot (F1) is still accepted.
  - Secret: a new env var `ACTIVITY_TOKEN_SECRET`. Add it to `.env.example` and flag that it has to be set in DO App Platform before the deploy.
  - `verify()` returns the claims or null, and never throws.
- [ ] **B4. Token endpoint: `GET app-events/token`.** A new controller under `ShopifyAuthGuard`, which signs `{storeId, shop, userId: currentStore.userId, iat}`.
  - **The bootstrap payload isn't touched (merge-safety).** It costs one extra small request per app load, made after first paint.
  - `record()` stays fire-and-forget, so bootstrap timing doesn't change (plan §4.3).
  - **No existing backend file changes in this phase.** All Phase 11 controllers and services live in the `app-visitor` module folder, which is already imported, so `app.module.ts` doesn't change.
- [ ] **B5. Ingest endpoint.** Controller path `app-events`; the global prefix is added on top (`api/v1` in dev, `v1` in prod, see `main.ts`). The name avoids "track/analytics/collect".
  - **No** `ShopifyAuthGuard`, because the beacon can't send headers.
  - **Body = `application/x-www-form-urlencoded`**, one field `payload=<JSON {token, events[]}>`.
    - `main.ts` registers only the `json` + `urlencoded` parsers, so a `text/plain` body would arrive unparsed.
    - urlencoded is also a CORS-safelisted type, so there's no preflight and no change to `main.ts`.
  - Verify the token, then take user and store from the claims only, ignoring any IDs in events:
    - **User:** resolve `app_user_id` via the unique `(shop, shopify_user_id)`. If there's no row yet, drop the batch; the client will resend it.
    - **Visit:** resolve `app_visit_id` = that user's latest visit with `started_at <= occurred_at`, or null.
  - Validate each event (type, lengths, `payload` ≤ 8 KB) and drop the bad ones.
  - `createMany({ skipDuplicates: true })` on `client_event_id`.
  - Respond 204 even when some events were dropped; respond 4xx only for a bad or expired token (the client then discards that batch).
  - Throttle per token, through the global throttler that `app.module.ts` already registers.
  - CORS: the app origin is already in `main.ts`'s allow-list, so nothing changes there.
- [ ] **B6. Admin read endpoint.** `GET admin/app-visitors/activities` with `visitId` | `appUserId` | `domain`, plus `type[]`, `page` and `limit`.
  - For `CHANGE` rows, attach `before`: the previous `CHANGE` row with the same `store_id` + **raw `path`** + `method` (index-backed lookup), or `null` for the first save. Never match on the normalised `endpoint`.
  - Caveat to show in the UI: the "before" is only right when that endpoint sends the **whole** object. For partial-update endpoints, the diff shows only the fields that were sent.
- [ ] **B7. Backend tests.** Token sign/verify (expired, tampered), ingest (bad token → nothing written, duplicate event ignored, oversized payload dropped), and the `before` lookup. Run `npx jest` from the backend root.

### Merchant frontend (`ShipGuard_2.0_Frontend`): set up once at boot, no feature files touched
- [ ] **F1. Tracker core.** `src/boot/activityTracker/queue.ts`:
  - **Queue per tab**, kept in `localStorage` under `sg_activity:<page_load_id>`.
    - A shared key would make two tabs send the same events and race on removing them.
    - On boot, adopt orphaned keys older than 1 min and send them.
  - **Each queued batch keeps the token it was created with**, so a resend on a later boot goes under the original user and store.
  - Each event gets a `uuid` `client_event_id`, a `page_load_id`, a `seq` per page load, the `path`, and `occurred_at`.
  - **Sending:**
    - Flush every 30 s, at 50 events, and on `visibilitychange` → hidden via `navigator.sendBeacon`. The beacon is a `Blob` of type `application/x-www-form-urlencoded` (see B5); batches are ≤ 60 KB, split if larger.
    - The periodic flush sends the same body with `fetch(..., {keepalive: true})` and **no** `Authorization` header.
  - Anything left unsent goes on the next boot. Drop batches the server rejects (4xx).
  - Without an `activityToken` → no-op.
- [ ] **F2. Redaction + endpoint normalising.** `redact.ts`:
  - Deep-redact keys matching `/pass|secret|token|api.?key|auth|credential/i`.
  - `FormData`/`Blob` → field names only.
  - Cap 8 KB, with a `truncated` flag.
  - `normalizeEndpoint()` replaces numeric, UUID, cuid and GID path parts with `:id`.
  - Add a WHY comment listing the known secret fields (SMTP password, integration keys, Google auth).
- [ ] **F3. `fetch` wrapper.** `fetchHook.ts`: wrap `window.fetch` **after** App Bridge has patched it (installed from `main.tsx` after the App Bridge global exists).
  - Covers our backend calls because `utils/api.ts` (and the other helpers) call the global `fetch` with `${BACKEND_URL}` + `shopify.idToken()`. Match on the URL starting with `VITE_BACKEND_URL`.
  - POST/PUT/PATCH/DELETE to our backend with a 2xx response → `CHANGE` (method, normalised endpoint, redacted body, status).
  - `shopify:admin` GraphQL with `mutation` → `CHANGE`, labelled with the operation name.
  - Any response ≥ 400 → `API_ERROR`.
  - Never read or consume the response body: status only, so callers are unaffected (cross-realm JSON note).
  - Calls to the ingest endpoint itself are never tracked.
- [ ] **F4. Page views, without touching `app.tsx`.** `routeHook.ts`:
  - Wrap `history.pushState` / `replaceState` and listen to `popstate`. React Router's `BrowserRouter` navigates through these, so every route change passes here.
  - Emit `PAGE_VIEW` when the pathname actually changes, with the pathname and `document.title` (read on the next animation frame, so the new page has set it).
  - Also emit one `PAGE_VIEW` at install for the landing page.
- [ ] **F5. Clicks + JS errors.** `domListeners.ts`:
  - A capture-phase `click` listener on `document` → `CLICK` with the label and the current route.
  - **The app uses Polaris web components** (`s-button`, `s-link`, `s-clickable`…, wrapped in `src/components/ui/primitives.ts`, which about 246 files import). They render in **shadow DOM**, so a document listener sees the host element and `closest('button')` never matches.
  - So walk `event.composedPath()` and take the first element matching `s-button, s-link, s-clickable, button, a, [role=button], [role=tab]`.
  - Label = the host's `accessibilityLabel` / `aria-label`, else its trimmed `textContent`, ≤ 80 chars.
  - Check by hand that the Save bar (`s-save-bar` / `ui-save-bar`) buttons are caught. If not, the `CHANGE` from F3 still records the save.
  - `window` `error` + `unhandledrejection` → `JS_ERROR` with message + trimmed stack.
- [ ] **F6. Wire-up: one line in `main.tsx`** (`installActivityTracker()`), and nothing in `app.tsx` or `globalState/`.
  - The tracker installs F3–F5 at once and buffers events in memory.
  - Then it fetches its token itself from `GET app-events/token`, through the existing `utils/api` helper. That request is excluded from tracking.
  - When the token arrives, the F1 queue starts sending. With no token (error, or no user), drop the buffer and turn tracking off.
  - The tracker must never throw into the app: each hook in try/catch.
- [ ] **F7. Frontend verify.**
  - Build passes.
  - Manual on the dev store: page views, clicks, and a protection-settings save appear in the DB with the redacted body.
  - SMTP save → password redacted.
  - Close the tab right after a save → the event still lands (beacon or next-boot resend).
  - Offline → queued → sent after reconnecting.

### Admin UI (this repo)
- [ ] **A1. Types** for B6 in `src/routes/app-visitors/type.ts`.
- [ ] **A2. Activity in the timeline.** On both detail pages (Phase 10 A8/A9), each visit row expands to its activities ordered by `(occurred_at, page_load_id, seq)`.
  - Icon + time + label per type.
  - `CHANGE` rows show a field-level `before → after` diff, or "first recorded save" when `before` is null.
- [ ] **A3. Type filter chips** on the detail pages, including **"Changes only"** (the proof view), synced to the URL.
- [ ] **A4. Verify.** `pnpm build`. Manual: a protection toggle on the dev store shows as `protection: on → off` under the right person, store and visit.
