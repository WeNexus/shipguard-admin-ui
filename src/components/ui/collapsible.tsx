import {
  useLayoutEffect,
  useRef,
  type ReactNode,
  type TransitionEvent,
} from "react";

interface Transition {
  /** CSS duration, e.g. `'150ms'`. */
  duration?: string;
  /** CSS easing, e.g. `'ease-in-out'`. */
  timingFunction?: string;
}

interface Props {
  /** Id for the content wrapper; point the trigger's `aria-controls` at it. */
  id: string;
  /** Whether the content is shown. */
  open: boolean;
  /** `false` snaps open/closed; an object overrides the default 150ms ease-in-out. */
  transition?: boolean | Transition;
  /** Show the content when printing, even while collapsed. */
  expandOnPrint?: boolean;
  /** Fires once the open/close transition finishes. */
  onAnimationEnd?: () => void;
  children?: ReactNode;
}

const DEFAULT_TRANSITION: Required<Transition> = {
  duration: "150ms",
  timingFunction: "ease-in-out",
};

/** Resting state: open is `auto` height and unclipped; closed is 0 and clipped. */
function settle(element: HTMLElement, open: boolean) {
  element.style.height = open ? "" : "0px";
  element.style.overflow = open ? "visible" : "";
}

/**
 * Drop-in for Polaris React's `Collapsible` (same props), since Polaris web components have none.
 *
 * Works like the original: measures the content and animates `height` between 0 and that many
 * pixels, then lets it go back to `auto` once open so later content changes still fit. The one
 * element both sizes and clips, so the box never runs ahead of what it reveals. Once fully open
 * it stops clipping, so shadows and focus rings show. Closed content is `inert` — the trigger
 * owns `aria-expanded`.
 *
 * `height` and `overflow` are written to the DOM directly, never through React's `style`, so
 * re-renders mid-animation can't reset them.
 */
export function Collapsible({
  id,
  open,
  transition = true,
  expandOnPrint,
  onAnimationEnd,
  children,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const animated = transition !== false;
  const { duration, timingFunction } = {
    ...DEFAULT_TRANSITION,
    ...(typeof transition === "object" ? transition : {}),
  };

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    // First paint, or no animation: jump straight to the end state.
    if (!mounted.current || !animated) {
      settle(element, open);
      if (mounted.current) onAnimationEnd?.();
      mounted.current = true;
      return;
    }

    const from = element.getBoundingClientRect().height;
    const to = open ? element.scrollHeight : 0;
    // Nothing to animate — e.g. StrictMode re-running this effect, or a `display: none`
    // ancestor. No transition means no transitionend, so settle now or it stays pinned in px.
    if (from === to) {
      settle(element, open);
      return;
    }

    // Clip while moving. Pin the current height (also correct when reversing mid-animation),
    // force a reflow so the browser registers it, then set the target so the change transitions.
    element.style.overflow = "";
    element.style.height = `${from}px`;
    void element.offsetHeight;
    element.style.height = `${to}px`;
    // onAnimationEnd is a callback prop, not a trigger; re-running on its identity would replay the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, animated]);

  const handleTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== "height")
      return;
    settle(event.currentTarget, open);
    onAnimationEnd?.();
  };

  return (
    <div
      ref={ref}
      id={id}
      inert={!open}
      onTransitionEnd={handleTransitionEnd}
      style={
        animated
          ? { transition: `height ${duration} ${timingFunction}` }
          : undefined
      }
      className={`overflow-hidden ${expandOnPrint ? "print:h-auto! print:overflow-visible!" : ""}`}
    >
      {children}
    </div>
  );
}
