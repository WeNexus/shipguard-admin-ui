import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router";
import type { TopBarSlots } from "./type";

export function TopBarTitle({
  children,
  as: Tag = "h1",
}: {
  children: string;
  as?: "h1" | "span";
}) {
  return (
    <Tag className="min-w-0" title={children}>
      <span className="block truncate text-xl font-semibold text-gray-800">
        {children}
      </span>
    </Tag>
  );
}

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
