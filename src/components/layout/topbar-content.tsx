import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, useOutletContext } from "react-router";
// Not "../ui": that index exports Page, which imports this file.
import { SIcon } from "../ui/primitives";
import type { TopBarSlots } from "./type";

export interface BackLink {
  label: string;
  /** An in-app path (`/orders`). */
  href: string;
  /** Replaces the navigation when going back needs code (keeping list filters). */
  onClick?: () => void;
}

/** "← Parent / Title [badge]". */
export function TopBarHeading({
  title,
  badge,
  back,
}: {
  title: string;
  badge?: ReactNode;
  back?: BackLink;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      {back && (
        <>
          <Link
            to={back.href}
            onClick={
              back.onClick
                ? (event) => {
                    event.preventDefault();
                    back.onClick();
                  }
                : undefined
            }
            aria-label={`Back to ${back.label}`}
            className="-ml-1.5 flex h-8 shrink-0 items-center gap-1 rounded-lg pr-2 pl-1.5 text-sm font-medium text-pui-text-subdued hover:bg-brand-canvas hover:text-brand-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <SIcon type="arrow-left" />
            <span className="hidden sm:inline">{back.label}</span>
          </Link>
          <span
            className="hidden text-pui-text-disabled sm:inline"
            aria-hidden="true"
          >
            /
          </span>
        </>
      )}
      <h1
        className="min-w-0 truncate font-display text-lg leading-7 font-bold tracking-tight text-brand-ink"
        title={title}
      >
        {title}
      </h1>
      {badge && <span className="shrink-0">{badge}</span>}
    </div>
  );
}

/** Puts a page's heading and buttons into the top bar. Pages use it through `Page`. */
export default function TopBarContent({
  heading,
  actions,
}: {
  heading: ReactNode;
  actions?: ReactNode;
}) {
  const slots = useOutletContext<TopBarSlots | null>();

  return (
    <>
      {slots?.heading && createPortal(heading, slots.heading)}
      {slots?.actions && actions && createPortal(actions, slots.actions)}
    </>
  );
}
