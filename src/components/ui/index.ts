/**
 * ShipGuard UI — the ONE place pages import UI from.
 *
 * Built on Polaris web components (`s-*`, loaded by the polaris-2.js script in index.html),
 * replacing `@shopify/polaris` React. Import from here, never the raw `s-*` tag and never
 * `@shopify/polaris`:
 *
 *   import { SSection, SStack, SButton, TextField, Modal } from "../../components/ui";
 *
 * Copied from the merchant app (ShipGuard_2.0_Frontend/src/components/ui). The two are separate
 * repos, so a fix made in one has to be carried to the other by hand.
 *
 * - primitives  — 1:1 with every `s-*` component, props typed from the real element class.
 * - fields      — value-first form controls (`value` + `onValueChange`, `options` arrays).
 * - composites  — app patterns built from primitives (controlled Modal, IconButton).
 * - indexFilters — Tabs and the IndexFilters bar (neither has an `s-*` equivalent).
 * - page        — page margins, plus title, badge, back link and buttons in the top bar.
 * - collapsible, skeleton, toast — small local parts Polaris web components do not have.
 *
 * Why a wrapper at all, when `s-*` tags need no import? Typed props (Shopify ships `s-*` JSX
 * types for Preact only), a stable value-first API, and one folder to change when Polaris or
 * React does — see internal/createPolarisComponent.tsx.
 */
export * from "./primitives";
export * from "./fields";
export * from "./composites";
export * from "./indexFilters";
export * from "./page";
export * from "./collapsible";
export * from "./skeleton";
export * from "./toast";
// Named on purpose: it replaces the plain STable that ./primitives also exports.
export { STable } from "./table";
export type {
  IconType,
  PolarisTag,
  PolarisElement,
  PolarisElementProps,
  PolarisEvent,
  PolarisComponentProps,
} from "./internal/types";
