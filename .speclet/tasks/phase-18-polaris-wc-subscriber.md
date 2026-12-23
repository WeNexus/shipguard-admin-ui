Status: Code done; 18.9 live-action checks open

## Phase 18: Polaris web components: subscriber detail

> Source: `plans/03-polaris-web-components.md` (§5, §6.1). Needs Phases 12–13.
> `TextContainer` in the modals (18.3, 18.4) → `SStack gap="base"`.
> ⚠️ These controls act on live stores (uninstall, suspend, plan change). Test only on a dev store.

## Tasks

- [x] **18.1 Page and details card** — `routes/subscriber/index.tsx`, `subscriber-details-card.tsx`: links, buttons, text, icons.
- [x] **18.2 Tab menu** — `subscriber-tab-select.tsx`: `Popover` + `ActionList` → `SButton commandFor` + `SMenu`. Done: the current tab is marked, and choosing one closes the menu.
- [x] **18.3 App control card** — `app-control-card.tsx`: Basic/Subscription → `SPressButton`s; uninstall button; uninstall `Modal` → kit (needs 12.5). Converted; still to try (18.9):
  - a wrong domain shows the field error and the modal stays open
  - the modal can't be closed while uninstalling
- [x] **18.4 Suspend** — `app-controls/suspend.tsx`: three modals, two text areas (`maxLength` shows the counter), buttons. The Edit button uses inline SVG icons → `icon="edit"`. Converted; still to try (18.9): suspend, unsuspend, view reason and edit reason work, and errors show inside the modal.
- [x] **18.5 Hide product and widget selector** — `app-controls/hide-product.tsx`, `app-controls/custom-widget-selector.tsx`: `Collapsible`, `TextField`, `Select`, buttons.
- [x] **18.6 Subscription control** — `app-controls/subscription.tsx`: the two `RadioButton`s → one kit `ChoiceList`; selects, divider, save. Keep the comments about the ignored `storeId` and the global founder flag. Done: Free ↔ Paid still resets the plan to Monthly, and the request body is unchanged.
- [x] **18.7 App subscription tab** — `app-subscription/index.tsx`: `ProgressBar` → `SProgress` (`value`, `max`), cards, badges, `Collapsible`, skeleton.
- [x] **18.8 Product tab** — `product/index.tsx`: `DataTable` → `STable`, thumbnails, badges, `Collapsible`, links, skeleton. External links keep `target="_blank"`.
- [ ] **18.9 Verify** — `pnpm build`, no new lint problems (both done, plus a view-only look at every tab except Widget Settings). Still open: on a dev store, try every control once and compare the network requests with the old build. Then check a suspended store and an uninstalled store.
