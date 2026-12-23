Status: Done 2026-12-22 (not committed). 12.9 passed with one side effect: the Polaris 2 script loads the real Inter font, so existing pages now show it wherever Inter wasn't installed, and some text wraps differently. With fonts blocked, all 17 pages checked are pixel-identical to the old build (dead API, so error and empty states only, not real data).

## Phase 12: Polaris web components: foundation

> Source: `plans/03-polaris-web-components.md` (§3, §4, §6). Nothing visible changes in this phase, except possible coexistence side effects, which 12.9 checks.

## Tasks

- [x] **12.1 Load Polaris 2** — in `index.html` `<head>`, add `<script src="https://cdn.shopify.com/shopifycloud/polaris-2.js"></script>` before the app bundle (D1). No App Bridge script. Done: `window.polaris.version` starts with `2.` in the console.
- [x] **12.2 Add types** — `pnpm add -D @shopify/polaris-types@^2.0.0`. Done: `tsc -b` stays clean on this repo's TypeScript 5.8 (the merchant app uses 6).
- [x] **12.3 Copy the UI kit** — from `ShipGuard_2.0_Frontend/src/components/ui/` to `src/components/ui/`: `primitives.ts`, `fields.tsx`, `composites.tsx`, `indexFilters.tsx`, `index.ts`, `internal/createPolarisComponent.tsx`, `internal/types.ts`. Drop the `appBridge` and `adminLoading` exports from `index.ts`, and fix header comments that mention App Bridge or `~/`. Format with this repo's Prettier. Done: a page can import from `components/ui` and `tsc -b` is clean.
- [x] **12.4 Add missing primitives** — in `primitives.ts`: `SProgress` (`s-progress`) and `SEmptyState` (`s-empty-state`). Export an `IconType` type taken from `s-icon`'s `type`, to replace `IconSource`.
- [x] **12.5 Let the kit `Modal` refuse to close** — if `open` is still true after `onClose` runs, show the overlay again (plan §6.1). Comment why. Done: a modal whose `onClose` does nothing stays open on Escape, backdrop and ✕, and still closes when `open` becomes false.
- [x] **12.6 `Collapsible`** — copy `ShipGuard_2.0_Frontend/src/components/collapsible.tsx` to `src/components/ui/collapsible.tsx` and export it. Same props as Polaris React's.
- [x] **12.7 `SkeletonText` and `Toast`** — two small files in `src/components/ui/`:
  - `SkeletonText({ lines })`: grey bars, last one shorter, `aria-hidden`; the caller keeps `aria-busy`.
  - `Toast({ content, error, onDismiss })`: fixed at the bottom, `role="status"` (`alert` for errors), closes after 5 s or by its ✕ button. No provider needed.

  Both follow the "looks like Polaris 2" rule (plan §4) and use the variables from 12.8, so do 12.8 first.
- [x] **12.8 Page base styles** — copy the `html`/`body` background, colour, font and pointer-cursor rules from the merchant app's `src/index.css` into `src/index.css`. Skip the brand colours and `s-app-window` rules. Keep the font size on `body` only, so Tailwind's `rem` sizes don't change. Also add one block of CSS variables for custom parts (text, subdued text, border, surface, hover, focus ring, critical, success, radius, shadow), with values measured from the rendered `s-*` components, not guessed. Point the hex colours in the copied `indexFilters.tsx` tabs at them.
- [x] **12.9 Coexistence check** — temporarily render an `SButton`, `TextField`, `STable` and `Modal` on one existing Polaris React page inside the real layout. Check:
  - both libraries look right side by side, and existing pages look the same as before
  - the modal covers the sidebar and top bar
  - `SLink href="#/orders"` goes through the router, and the back button works
  - typing in the field updates React state under StrictMode

  Remove the test code. **If any of these fail, stop and revise the plan before Phase 13.**
- [x] **12.10 Verify** — `pnpm build` passes and `eslint src` shows no new problems against the baseline of 93.
