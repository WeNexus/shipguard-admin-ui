# Plan 03: Polaris React → Polaris web components 2.0

> Status: **Code done for all phases (12–20) 2026-12-22**, not committed. Open: writes against the real backend (17.5, 18.9) and the Firefox and CSP checks (20.6, 20.7). D3 and D4 are settled.

## 1. Goal

Replace `@shopify/polaris` (React 13) and `@shopify/polaris-icons` with Polaris web components 2.0 (`s-*`, loaded from Shopify's CDN). Behaviour stays the same: no new features, no bug fixes, no API changes. The look changes to the new Shopify admin style.

## 2. What we have

- 77 files import `@shopify/polaris`, using 51 components, 3 hooks and 4 types. 38 files import `@shopify/polaris-icons`, using 63 icons.
- Heaviest use: `Text`, `BlockStack`, `Button`, `InlineStack`, `Badge`, `Card`, `Icon`, `TextField`, `Banner`, `Select`.
- `@shopify/polaris-viz` is in `package.json` but nothing imports it.
- Baseline: `tsc -b` is clean. `eslint src` already reports 93 problems (79 errors, 14 warnings), so "lint passes" means **no new problems**.
- No automated tests. Checking is by hand in the browser.

## 3. Checked before planning (headless Chrome, `polaris-2.js` = 2.0.0, plain page, no App Bridge)

| Check | Result |
|---|---|
| Components render outside the Shopify admin | Yes, in the new admin style |
| `s-page` heading, back link, actions | Drawn inside the page. In a narrow container, the heading and `accessory` badge move into the top row |
| `s-modal` via `showOverlay()` | Works, with backdrop |
| `s-link href="#/next"` | Changes the hash and fires `popstate`, which the hash router listens to |
| `onClick` on `s-table-row` | Cell clicks bubble to it |
| `maxLength` on text fields | Shows its own `n/max` counter |
| `s-tabs`, `s-pagination`, `s-skeleton`, `s-toast` | Do not exist |

Running beside Polaris React inside this app works too (checked in 12.9). The one side effect is the font: see the status line in the Phase 12 file.

## 4. Approach

**Copy the merchant app's UI kit.** `ShipGuard_2.0_Frontend/src/components/ui/` already wraps Polaris 2 for React 19: typed wrappers, value-first fields, a controlled `Modal`, `Tabs`, `IndexFilters`, `Pagination`, `IconButton`. Pages import from `src/components/ui`, never raw `s-*` tags.

- Leave out `appBridge.tsx`, `adminLoading.ts` and `internal/whenAppBridgeReady.ts`. This app is not embedded and has no App Bridge.
- It is a copy, not a shared package: the two apps are separate repos.

**Anything custom must look like Polaris 2** (owner rule, 2026-12-22). This covers every part we draw ourselves: store picker, toast, skeleton, collapsible, range slider, date preset list, switches, parcel panel, visitors tables, and the kit's own tabs.

- Use an `s-*` component where one fits. Go custom only when none does, and build it from `s-*` parts where possible.
- Match the closest real component, placed next to it: store picker → `s-text-field` + `s-menu`; switches → `s-switch`; visitors tables → `s-table`; panel → `s-section`.
- Match size, padding, radius, border, shadow, font and colour, in every state: hover, focus, selected, disabled, error, loading.
- Keep the shared colours, radii and shadows in one block of CSS variables in `src/index.css` (12.8). No one-off hex values in components.
- Done check for each custom part: a side-by-side screenshot with its reference component.

**Migrate page by page.** Both libraries can run together, so every phase can ship alone. Polaris React goes away only in Phase 20.

## 5. Mapping

| Polaris React | Use |
|---|---|
| `Page` | `SPage`; `title` → `heading`; `fullWidth` → `inlineSize="large"`; `backAction` → `SLink slot="breadcrumb-actions" href="#/…"`; `titleMetadata` → `SBadge slot="accessory"`; `subtitle` → subdued `SParagraph` as the first child |
| `Card`, `LegacyCard` | `SSection`; `padding="0"` → `padding="none"` |
| `BlockStack`, `InlineStack` | `SStack`; `direction="inline"` for the latter. A form field inside an inline stack takes the whole row, so use `SGrid` there |
| `InlineGrid`, `FormLayout`, `Layout` | `SGrid` (or the page's existing Tailwind grid) |
| `Text` | `SText` inline, `SParagraph` for `as="p"`, `SHeading` for headings |
| `Button` | `SButton`; `plain` → `tertiary`; `destructive`/critical → `tone="critical"`; `fullWidth` → `inlineSize="fill"`; `url` → `href`; `size` and `textAlign` dropped; `disclosure` → `icon="chevron-down"`; `pressed` → `SPressButton` |
| `Badge` | `SBadge`; `attention` → `caution`; `progress` → `icon` = `incomplete` / `partially-complete` / `complete` |
| `Banner` | `SBanner`; `title` → `heading`; `action` → `SButton slot="secondary-actions"` |
| `TextField`, `Select`, `Checkbox`, `ChoiceList` | Kit fields; `onChange` → `onValueChange` / `onCheckedChange`; `prefix={<Icon/>}` → `icon`; `showCharacterCount` dropped (automatic with `maxLength`) |
| `RadioButton` | Kit `ChoiceList` |
| `Modal` | Kit `Modal`; `Modal.Section` dropped |
| `Popover` | `SPopover` + `commandFor`; `ActionList` → `SMenu`; `OptionList` → `ChoiceList` or buttons |
| `IndexTable`, `DataTable` | `STable` family; first text column gets `listSlot="primary"`; numbers get `format="numeric"`; the spinner row → `loading` |
| `IndexFilters`, `Tabs`, `Pagination` | Kit versions |
| `Tooltip` | `STooltip` + `interestFor` |
| `Icon source={XIcon}` | `SIcon type="x"`. All names match in kebab-case except `CheckSmallIcon` → `check`, `XSmallIcon` → `x`, `AppsFilledIcon` → `apps` |
| `ProgressBar`, `EmptyState`, `EmptySearchResult`, `Tag`, `List`, `Thumbnail`, `Spinner`, `Divider`, `Link` | `s-progress`, `s-empty-state`, `s-chip`/`s-clickable-chip`, `s-unordered-list`, `s-thumbnail`, `s-spinner`, `s-divider`, `s-link` |
| `Box` | `SBox`; spacing tokens → keywords (`400` → `base`, `300` → `small`) |
| `TextContainer` | `SStack gap="base"` |
| `Scrollable` | A scrolling `div` |
| `ButtonGroup` | `SButtonGroup`; `variant="segmented"` with `pressed` → `SPressButton`s |
| `DatePicker` | `s-date-picker type="range"` (13.6) |
| `AccountConnection` | `SSection` with avatar, name and status text (17.6) |
| `AppProvider` | Removed in 20.2 |
| Types: `IconSource`, `BadgeProps`, `TabProps`, `PopoverPublicAPI` | `IconType`, the `s-badge` tone type, the kit's `TabItem`, an `s-popover` ref |
| Hooks: `useSetIndexFiltersMode`, `useIndexResourceState`, `useBreakpoints` | Dropped, dropped, `matchMedia` or CSS |
| `Collapsible`, `SkeletonBodyText`, `Toast` + `Frame`, `RangeSlider`, `Combobox` + `Listbox` | No equivalent; small local versions (Phases 12, 13, 19) |

## 6. Traps

1. **Modals that refuse to close.** `app-control-card` ignores close while uninstalling. `s-modal` hides itself anyway, so the kit `Modal` must re-open when `open` is still true after `onClose`.
2. **Row clicks.** `list-table.tsx` skips row navigation with `target.closest("a, button")`. `s-button` and `s-link` don't match that, so a click on them would also open the row.
3. **`--p-*` variables** come from the Polaris React stylesheet: 56 lines in `app-visitors.css`, one in `store-status-card.tsx`. They stop working when that stylesheet goes.
4. **Page base styles** (background, font, size) also come from that stylesheet.
5. **CodeMirror inside `s-*`** can inject its styles into a shadow root and look unstyled. The known fix is `root: document`.
6. **In-app links** must be `#/path`. `href="/path"` leaves the hash router and breaks the GitHub Pages base path.
7. **CSS can't reach inside `s-*`.** `.Polaris-*` overrides do nothing.

## 7. Decisions

| # | Question | Proposed |
|---|---|---|
| D1 | Which script? | `polaris-2.js`, the same channel as the merchant app. It moves to 2.1 by itself; pin `polaris-2.0.js` if that is unwanted |
| D2 | Store picker (`Combobox`) | Build a small accessible one. It is the only way to drop Polaris React completely |
| D3 | ⚠️ **Removal:** `@shopify/polaris-viz` | **Approved 2026-12-22.** Remove in Phase 20; nothing imports it |
| D4 | **Licence** | Polaris React's licence says stand-alone apps must look "visually distinct" from Shopify. We found no published licence for the web components, and a developer forum question asking this has no answer. The current app already has this exposure, but 2.0 looks more like the new admin. **Risk accepted by the owner 2026-12-22** |

## 8. Out of scope

- `login.tsx`: plain HTML, no Polaris.
- Sidebar redesign, copy changes, existing lint errors, API code.
- Polaris 2.1 (release candidate): table sorting, row selection, nested rows. Nothing here needs them.

## 9. Phases

| Phase | Scope |
|---|---|
| 12 | Foundation: script, types, UI kit, missing pieces, coexistence check |
| 13 | App shell, shared components, dashboard, settings |
| 14 | Logs, orders, subscribers, review, webhooks, GQL |
| 15 | Feature requests, order tracking |
| 16 | App visitors |
| 17 | Notification settings |
| 18 | Subscriber detail: controls, subscription, product |
| 19 | Subscriber widget settings |
| 20 | Remove Polaris React, final check, docs |

12 comes first, 13 second, 20 last. 14–19 can go in any order.

## 10. Sources

- https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react
- https://shopify.dev/changelog/posts/polaris-cdn-2-0-is-now-stable
- https://shopify.dev/docs/api/app-home/v2.0/web-components/versioning
- https://community.shopify.dev/t/can-polaris-web-components-be-used-in-a-stand-alone-version-of-our-app/40101
