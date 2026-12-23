Status: Code done 2026-12-22 (not committed). All tasks are written and checked in Chrome, except logout (13.2) and the shared switches against a live store (13.4).

## Phase 13: Polaris web components: shell, shared components, dashboard, settings

> Source: `plans/03-polaris-web-components.md` (§5, §6). Needs Phase 12.
> The shared components are used by pages still on Polaris React, so keep their props the same unless a task says otherwise.

## Tasks

### Shell
- [ ] **13.1 Sidebar and nav icons** — `components/layout/index.tsx`, `sidebar.tsx`, `type.ts`: change `INavItem.icon` from a component to `IconType`, and render `SIcon`. The sidebar is black, and `s-icon` has no white tone, so check that the icons are visible. If they aren't, keep these few as inline SVG. Done: active, hover and mobile states look as before.
- [ ] **13.2 Top bar** — `components/layout/topbar.tsx`: menu and person icons → `SIcon`; account `Popover` → `SPopover`; Log out → `SButton variant="tertiary" icon="exit" inlineSize="fill"`. The trigger is a plain `<button>`, so test whether `commandFor` works from it; if not, use `SButton icon="person"`. Keep `headingRef` and `actionsRef` as they are. Done: opens under the avatar, closes on outside click and Escape, logout works.

### Shared components
- [ ] **13.3 `action-card.tsx`** — `SSection`, `SIcon`, `SBadge`, `SButton`; `icon` prop becomes `IconType`. Update both users here: `routes/dashboard/index.tsx` and `routes/notification-settings/index.tsx`.
- [ ] **13.4 Switches** — `switch-button.tsx`, `switch-with-loading.tsx`: `CheckSmallIcon` → `SIcon type="check"`, or drop the tick if `s-switch` has none. Keep the custom switch, because `s-switch` has no loading state, but restyle it to match `s-switch` in size and colours, on, off, focused and disabled (plan §4). Behaviour and props stay the same.
- [ ] **13.5 `store-select.tsx` (D2)** — replace `Combobox` and `Listbox` with a local accessible combobox, same props:
  - kit `TextField` can't carry the ARIA attributes, so use a native `<input role="combobox">` with `aria-expanded`, `aria-controls` and `aria-activedescendant`, plus a `role="listbox"` list
  - Up/Down/Home/End/Enter/Escape work, and mouse picks happen before blur
  - keep the filter, the 50-row limit, the "N more — keep typing" and "No stores match" rows, and the snap-back on blur
  - keep the existing WHY comments
  - the input looks like `s-text-field` and the list like `s-menu`, in every state (plan §4)

  Done: a screenshot beside a real `s-text-field` and `s-menu` shows no visible difference in style, and it works by keyboard alone on GQL, Webhooks and Store sender settings, including inside a scrolled page.
- [ ] **13.6 `date-range-picker.tsx`** — `Popover` → `SPopover`; `DatePicker` → `s-date-picker type="range"`; `OptionList` → a button list styled like `s-menu` items, with the chosen preset marked (plan §4); the two inputs → kit `TextField` with `icon="calendar"`.
  - The picker's value is a `YYYY-MM-DD--YYYY-MM-DD` string. Convert to and from **local** dates; `new Date("YYYY-MM-DD")` is UTC and shifts a day.
  - `useBreakpoints` → a small `matchMedia` check, or CSS only.
  - Remove the focus-tracking helpers only if nothing uses them after the change.
  - Cancel and Apply keep working as now: nothing is applied until Apply.

  Done: every preset, a typed range, a clicked range and Cancel give the same dates as before on Orders.

### Pages
- [ ] **13.7 Dashboard** — `routes/dashboard/index.tsx`: `Text` → kit; card icons → names.
- [ ] **13.8 Notification settings landing** — `routes/notification-settings/index.tsx`: `Page` → `SPage` with subtitle and back link.
- [ ] **13.9 App subscription settings** — `routes/settings/index.tsx`: `Page`, `Card`, `Select`, `Button`, skeletons; drop `Frame`; `Toast` → kit `Toast`. Done: save success and failure both show the toast.
- [ ] **13.10 Verify** — `pnpm build`, no new lint problems, and each page above checked at desktop and mobile width.
