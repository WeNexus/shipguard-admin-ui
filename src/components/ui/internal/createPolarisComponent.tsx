import type { ReactElement, RefAttributes } from "react";
import { createElement, forwardRef } from "react";
import type {
  PolarisComponentProps,
  PolarisElement,
  PolarisTag,
} from "./types";

/**
 * A typed, zero-logic wrapper around one `s-*` tag.
 *
 * React 19 drives custom elements itself — props that exist on the element are set as
 * properties (so `disabled={false}` really clears it) and `onXxx` handlers are bound as event
 * listeners. Nothing here re-implements that; the wrapper only adds what React cannot:
 *
 *   - Types. `@shopify/polaris-types` declares `s-*` JSX for Preact only, so in React the raw
 *     tags accept anything. These are typed from the real element classes, and
 *     `<Button variant="nope">` is a compile error.
 *   - One import path. Pages use `src/components/ui`, never the raw tag, so a Polaris rename is
 *     fixed here and not in every page.
 */
type Bag = Record<string, unknown>;

export function createPolarisComponent<T extends PolarisTag>(
  tag: T,
  displayName: string,
) {
  // Loosely typed inside on purpose: resolving every tag's full prop union at this generic
  // level blows past TypeScript's complexity limit. The PUBLIC signature below is the strict one.
  const Component = forwardRef<HTMLElement, Bag>(
    function PolarisComponent(props, ref) {
      return createElement(tag, { ...props, ref });
    },
  );
  Component.displayName = displayName;

  return Component as unknown as (
    props: PolarisComponentProps<T> & RefAttributes<PolarisElement<T>>,
  ) => ReactElement | null;
}
