/// <reference types="@shopify/polaris-types" />
import type { CSSProperties, ReactNode } from "react";

/**
 * Every Polaris web component tag (`s-button`, `s-text-field`, …). Derived from the element
 * classes `@shopify/polaris-types` registers on `HTMLElementTagNameMap`, so a tag Shopify
 * removes or renames becomes a compile error here instead of a blank spot in the admin.
 */
export type PolarisTag = Extract<keyof HTMLElementTagNameMap, `s-${string}`>;

export type PolarisElement<T extends PolarisTag> = HTMLElementTagNameMap[T];

/**
 * DOM property names Polaris ALSO uses as its own props (found in the custom-elements
 * manifest). They have to survive the `keyof HTMLElement` filter below — otherwise `prefix`
 * on `s-text-field` silently disappears, because `Element.prefix` exists.
 * `id` is not listed: it is passed through as a plain attribute (see PassThroughProps).
 */
type PolarisReusedHtmlKeys = "dir" | "hidden" | "lang" | "prefix" | "inputMode";

/**
 * The only function-typed members Polaris elements declare (from the custom-elements
 * manifest). They are called through a ref, never passed as props.
 */
type PolarisMethodKeys = "showOverlay" | "hideOverlay" | "toggleOverlay";

// Computed once, not per tag.
type ExcludedKeys =
  Exclude<keyof HTMLElement, PolarisReusedHtmlKeys> | PolarisMethodKeys;

/**
 * The component's own properties, typed from its real element class — `variant` on
 * `s-button` only accepts `'auto' | 'primary' | 'secondary' | 'tertiary'`, and so on.
 *
 * Key remapping (`as`) instead of `Pick<…, keys>`: building the key union first and then
 * picking it trips TypeScript's "union type too complex" limit.
 *
 * Filtered by key NAME only, never by inspecting a property's type. Some prop types are
 * enormous template-literal unions — `autocomplete` expands to thousands of
 * `section-${string} …` tokens — and any conditional over them (`X extends Fn ? …`) is what
 * tripped "union type too complex to represent".
 */
export type PolarisElementProps<T extends PolarisTag> = {
  [
    K in keyof PolarisElement<T> as K extends ExcludedKeys
      ? never
      : K extends string
        ? K
        : never
  ]?: PolarisElement<T>[K];
};

/** Every icon name `s-icon` accepts, for components that take an icon as a prop. */
export type IconType = PolarisElement<"s-icon">["type"];

/** An event whose `currentTarget` is the element that fired it (e.g. read `.value`). */
export type PolarisEvent<T extends PolarisTag> = Event & {
  currentTarget: PolarisElement<T>;
};

type Handler<T extends PolarisTag> = (event: PolarisEvent<T>) => void;

/**
 * Event props, named the way the Polaris docs name them. `onAfterHide` listens for the
 * DOM event `afterhide` — the rule is "drop `on`, lower-case the rest".
 */
export interface PolarisEventProps<T extends PolarisTag> {
  onAfterHide?: Handler<T>;
  onAfterShow?: Handler<T>;
  onAfterToggle?: Handler<T>;
  onBlur?: Handler<T>;
  onChange?: Handler<T>;
  onClick?: Handler<T>;
  onDismiss?: Handler<T>;
  onDropRejected?: Handler<T>;
  onError?: Handler<T>;
  onFocus?: Handler<T>;
  onHide?: Handler<T>;
  onInput?: Handler<T>;
  onInvalid?: Handler<T>;
  onLoad?: Handler<T>;
  onNextPage?: Handler<T>;
  onPreviousPage?: Handler<T>;
  onRemove?: Handler<T>;
  onShow?: Handler<T>;
  onToggle?: Handler<T>;
  onViewChange?: Handler<T>;
}

/** Plain-HTML attributes React should still render as attributes (not properties). */
export interface PassThroughProps {
  id?: string;
  slot?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export type PolarisComponentProps<T extends PolarisTag> =
  PolarisElementProps<T> & PolarisEventProps<T> & PassThroughProps;
