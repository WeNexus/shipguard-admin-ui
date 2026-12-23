Status: Done, except `pnpm build` (left for after the parallel phases land)

## Phase 16: Polaris web components: app visitors

> Source: `plans/03-polaris-web-components.md` (§6.2, §6.3). Needs Phases 12–13.
> The tables here are custom HTML with nested rows and a mobile layout. They stay; Polaris 2.0 tables have no nested rows.

## Tasks

- [x] **16.1 Replace `--p-*` variables** — `app-visitors.css`: point every rule at the shared Polaris 2 variables from 12.8, with plain values for spacing. `--p-*` must be gone from the file. Do this first. Then restyle the custom tables to match `s-table`: header, row height, cell padding, dividers, hover, text sizes (plan §4). Nested rows and the mobile layout keep working as now.
- [x] **16.2 Row click guard** — `list-table.tsx` `DetailsRow`: change `closest("a, button")` to `closest("a, button, s-button, s-link")`. Without this, the expand button would also open the person's page.
- [x] **16.3 Badges** — `badges.tsx`: `Badge`, `Text` → kit; `attention` → `caution`.
- [x] **16.4 List page** — `index.tsx`:
  - view `Popover` + `OptionList` → `SPopover` with a kit `ChoiceList`; `selectView` closes it through a `PopoverPublicAPI` ref today; use `hideOverlay()` on the `s-popover` ref instead (`s-popover` has no `hideOverlay()`, so it is sent the `--hide` command event)
  - filter `Popover` → `SPopover`, with the active count kept in the button label
  - search, sort, checkboxes, `Tag` → `SClickableChip removable`, `Pagination`, skeleton

  Done: tab, search, filters, sort and page still sync to the URL, and the search text survives a tab switch as it does now.
- [x] **16.5 Expand button** — `visitors-table.tsx`: `Button variant="plain"` → `SButton variant="tertiary"` with chevron icons. `s-button` has no `ariaExpanded` prop, so check that `aria-expanded` and `aria-controls` reach assistive tech; if not, use a plain `<button>` (used). `stores-table.tsx` has no Polaris.
- [x] **16.6 Detail pages** — `person-detail.tsx`, `store-detail.tsx`: `Page` with subtitle, back action and `titleMetadata`; cards, banners, select, skeletons. Back must still return to the filtered list, so use the existing `back` handler rather than a fixed link. Change icon props to `IconType`.
- [x] **16.7 Activity timeline** — `activity-timeline.tsx`: `Tabs` → kit; `DataTable` → `STable`; badges, buttons, box, skeleton. Done: filters, paging and expanded visit details work.
- [ ] **16.8 Verify** — `pnpm build`, no new lint problems. Check both tabs and both detail pages at desktop and mobile width. (Types, lint and the browser checks pass; `pnpm build` not run yet.)
