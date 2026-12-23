Status: Done 2026-12-22 (not committed)

## Phase 14: Polaris web components: logs, orders, subscribers, review, webhooks, GQL

> Source: `plans/03-polaris-web-components.md` (§5). Needs Phases 12–13. Each task is one page and can ship alone.
> For the three `IndexFilters` pages: use the kit `IndexFilters` for tabs and search, `STable` with `loading` instead of the spinner row, and the kit `Pagination` so "page / total" stays visible. None of them use row selection. In all three, the `TabProps` type → the kit's `TabItem`.

## Tasks

- [x] **14.1 Activity log** — `routes/logs/index.tsx`: `IndexFilters`, `IndexTable`, `EmptySearchResult` → `SEmptyState`, store `Link`, badges with icons instead of `progress`. Drop `useSetIndexFiltersMode`. Done: tabs, debounced search, paging and polling all work, and the table doesn't flicker on each poll.
- [x] **14.2 Orders** — `routes/orders/index.tsx`, `admin-order-card.tsx`, `subscriber-order-list.tsx`: same pattern. The list is also used on the subscriber page, so check it in both places, with and without the store column.
- [x] **14.3 Subscribers** — `routes/subscribers/index.tsx`, `subscripber-card.tsx`, `subscriber-list.tsx`: same pattern, 12 columns. Drop `useIndexResourceState`: `selectable` is false, so it does nothing. Keep the row's router `Link`. Done: all 12 columns are reachable at 1280px, and the status switch in a row still works.
- [x] **14.4 Review stats** — `routes/review/index.tsx`, `components/data-table.tsx`, `components/review-history-modal.tsx`: `DataTable` and `IndexTable` → `STable`; `Modal` → kit; `Scrollable` → a scrolling `div`. Done: the history modal opens, scrolls and closes.
- [x] **14.5 Webhooks** — `routes/webhooks/index.tsx`, `reset-report.tsx`, `subscription-table.tsx`: `Page`, `Banner`, `Badge`, `Card`, `List`, `EmptyState`, confirm `Modal`. Keep the plain `<table>`s and the comment explaining them. Done: the confirm step still guards the reset.
- [x] **14.6 GQL** — `routes/gql/index.tsx`, `query-editor.tsx`, `result-view.tsx`: `Layout` → `SGrid` or Tailwind; "Only for dev" → `SBadge slot="accessory"`. Done: both CodeMirror editors keep their styles and highlighting (plan §6.5), and Run and Copy work.
- [x] **14.7 Verify** — `pnpm build`, no new lint problems. For each page check loading, empty, error and full states against the backend, at desktop and mobile width.

> Verified on the real backend (view only) and, for writes, errors and mobile width, on a build with a faked API. Reset, Run, Export and the row switch have not been pressed against the real backend.
> Badge icons: `complete` and `partially-complete` do not exist for `s-badge`, so these pages use `check-circle` and `circle-dashed`.
