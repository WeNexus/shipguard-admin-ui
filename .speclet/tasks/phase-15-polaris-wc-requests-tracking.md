Status: Done 2026-12-22 (not committed). Saves, comments and deletes were tested against a mocked backend only, not the real one.

## Phase 15: Polaris web components: feature requests, order tracking

> Source: `plans/03-polaris-web-components.md` (§5, §6). Needs Phases 12–13.

## Tasks

### Feature requests
- [x] **15.1 List page** — `routes/feature-requests/index.tsx`: `Page`, `Card`, filters, `IndexTable` → `STable`. Keep the row click that opens the detail, "Load more", and the empty text. If `badgeTone` returns `attention`, map it to `caution`.
- [x] **15.2 Create modal** — `components/create-modal.tsx`: kit `Modal`, `TextField`, `Select`. Done: validation, saving state and cancel work.
- [x] **15.3 Detail modal, layout and display** — `components/detail-modal.tsx`: kit `Modal size="large"`, badges, banners, stacks, spinner, `Collapsible`. The parent changes the `key` when it closes, so check that no backdrop is left behind. `comment-bubble.tsx` has no Polaris; just check it looks right.
- [x] **15.4 Detail modal, controls** — same file: selects, text fields, buttons, tooltips. Done: status, category and privacy changes, comment, reply and edit all save as before, and menus and tooltips show above the modal.

### Order tracking
- [x] **15.5 Tones** — `routes/order-tracking/labels.ts`: `BadgeProps["tone"]` → the `s-badge` tone type; `attention` → `caution`. Every view must keep a distinct tone.
- [x] **15.6 Page and filters** — `index.tsx`: `Page`, `Banner`, `Card`; the search/filter/sort row → `SGrid` (fields fill an inline stack); filter `Popover` → `SPopover` + `commandFor`; `Pagination`. Remove `filtersOpen` only if nothing else reads it. Keep the plain `<button>` count cards. Done: filters, sort and page still sync to the URL.
- [x] **15.7 Table** — `parcels-table.tsx`: `STable`. `s-table-row` has no `selected` style, so mark the open row another way (a small icon or bold order name). Copy button → kit `IconButton`; keep the `stopPropagation` wrapper so copying doesn't open the panel.
- [x] **15.8 Parcel panel** — `parcel-panel.tsx`: badges, banners, dividers, buttons, skeleton. The panel itself is custom markup and stays, but its surface, border, radius, shadow and spacing match Polaris 2 (plan §4). Done: previous/next, close and Escape work, and the panel sits above the table.
- [x] **15.9 Verify** — `pnpm build`, no new lint problems, both pages checked at desktop and mobile width.
