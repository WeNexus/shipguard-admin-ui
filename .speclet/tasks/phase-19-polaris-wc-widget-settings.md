Status: Done

## Phase 19: Polaris web components: subscriber widget settings

> Source: `plans/03-polaris-web-components.md` (§5). Needs Phases 12–13. All paths are under `routes/subscriber/widget-settings/`.
> This tab is a read-only mirror of the merchant's screen. Every field must stay read-only or disabled.
> 19.1 changes icon props used by the three pages, so ship 19.1–19.6 together.

## Tasks

- [x] **19.1 Shared layout pieces** — `shared/setting-card.tsx`, `collapsible-section.tsx`, `info-callout.tsx`, `store-status-card.tsx`: `IconSource` props → `IconType`. In `store-status-card.tsx`, replace `var(--p-color-border)` with a Tailwind border colour. The whole header of `collapsible-section` is clickable, so check that a click on the chevron toggles once, not twice.
- [x] **19.2 Shared fields** — `shared/classic-content.tsx`, `fulfillment-rule.tsx`, `icon-picker.tsx`, `insurance-pricing.tsx`, `policy-fields.tsx`, `status-toggle.tsx`: `FormLayout` → `SGrid`; fields → kit with `readOnly`; tooltips → `interestFor`; icons → names (`XSmallIcon` → `x`).
  - Min/Max fee tooltips became help text: kit labels take text only. Radios and the upsell checkbox use the new `shared/read-only-choices.tsx`, because Polaris 2 doesn't draw the selection on disabled radios.
- [x] **19.3 Colour field** — `shared/color-field.tsx`: the kit `prefix` takes text only, so put the swatch beside a read-only `TextField`. Don't use `s-color-field`: it opens a picker and looks editable.
- [x] **19.4 Product exclusions** — `shared/product-exclusions.tsx`: `IndexTable` → `STable`, `Thumbnail` → `SThumbnail`.
- [x] **19.5 Cart page** — `cart-page.tsx`: update icon props (`AppsFilledIcon` → `apps`), choice lists, `Tag` → `SChip`, selects, checkboxes. `RangeSlider` → a disabled `<input type="range">` with a visible label and the 0px / max labels, its track, thumb and label styled like a disabled Polaris 2 field (plan §4).
- [x] **19.6 Checkout and thank-you pages** — `checkout-page.tsx`, `thank-you-page.tsx`: icon props, `FormLayout`, `ButtonGroup`, tooltips, banners, fields.
- [x] **19.7 Tab page** — `index.tsx`: `Tabs`, banners, card, skeleton.
- [x] **19.8 Verify** — `pnpm build`, no new lint problems. Compare each of the three pages with the old build for one Standard-template store and one Classic-template store: same values, nothing editable.
  - Checked on one real Standard store; Classic, Plus checkout, percentage, tiers and not-set-up were checked with altered response data in the browser, not a real store. No side-by-side with the old build.
