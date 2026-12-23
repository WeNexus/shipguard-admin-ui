Status: Code done 2026-12-22 (not committed). Open: Firefox and keyboard pass (20.6), CSP on the live host (20.7).

## Phase 20: Polaris web components: remove Polaris React, final check

> Source: `plans/03-polaris-web-components.md` (§6, §7). Needs Phases 12–19 all done.

## Tasks

- [x] **20.1 Confirm nothing is left** — `grep -rnE "@shopify/polaris(-icons|-viz)?[\"'/]|Polaris-|var\(--p-" src` finds only `main.tsx`, `index.css` and `App.css`.
- [x] **20.2 Unwire Polaris React** — `main.tsx`: remove `AppProvider`, the locale import and the stylesheet import. Remove the `.Polaris-Tabs__NewTab` rule from `App.css` and the commented-out `.Polaris-Icon__Svg` block from `index.css`. (`App.css` held only that rule, so the file is deleted.)
- [x] **20.3 ⚠️ Remove packages** — `pnpm remove @shopify/polaris @shopify/polaris-icons @shopify/polaris-viz` (D3 approved 2026-12-22).
- [x] **20.4 Check the base styles again** — this is the first time the app runs without Polaris React's stylesheet. Look for changes in font, background, spacing, plain tables, the sidebar and the login page. Fix them in `src/index.css`. Also move `body` to the Polaris 2 text colour and font (`#101010`, `ShopifyInter` first); Phase 12 kept the Polaris React values so unmigrated pages would not shift.
- [x] **20.5 Block re-imports** — `eslint.config.js`: add `no-restricted-imports` for the removed packages, pointing to `src/components/ui`.
- [ ] **20.6 Full pass** — open every route in `router.tsx` in Chrome and Firefox, at desktop and mobile width, against the backend. Check:
  - no console errors, and `window.polaris.version` starts with `2.`
  - the back button, copied links and opening links in a new tab
  - every custom part listed in plan §4 looks like Polaris 2 beside the real components
  - keyboard: tab order, Escape in modals and popovers, the store picker

  Done: Chrome at 1400px and 390px on the production build with a mocked API (every signed-in route loads, no sideways scroll), most pages also against the real backend, the store picker by keyboard. Not done: Firefox, full tab order.
- [ ] **20.7 Production build** — `pnpm build`, then `pnpm preview`. Note the bundle size before and after. Confirm the host sends no Content-Security-Policy that blocks `cdn.shopify.com`.
  - Assets 2.60 MB → 1.71 MB. The host's CSP is not checked.
- [x] **20.8 Update speclet docs** — in `context.md`, `constitution.md` and `architecture.md`, change only the lines about Polaris: the UI kit, the "import from `components/ui`" rule, the CDN script, and `#/` links.
