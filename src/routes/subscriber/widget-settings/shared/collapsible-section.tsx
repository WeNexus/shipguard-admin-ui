import type { ReactNode } from "react";
import {
  Collapsible,
  SHeading,
  SIcon,
  type IconType,
} from "../../../../components/ui";

// Accordion row used by the Standard-template and Thank-you "Content" cards.
const CollapsibleSection = ({
  id,
  icon,
  title,
  open,
  onToggle,
  action,
  children,
}: {
  id: string;
  icon: IconType;
  title: string;
  open: boolean;
  onToggle: () => void;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <div className="rounded-pui-control border border-pui-border bg-pui-surface-subdued">
    <div
      className="flex cursor-pointer items-center justify-between gap-2 p-3"
      onClick={onToggle}
    >
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-pui-badge bg-pui-surface">
          <SIcon type={icon} color="subdued" />
        </div>
        <SHeading>{title}</SHeading>
      </div>
      <div className="flex items-center gap-1">
        {action}
        {/* No handler: the click bubbles to the header, which toggles once. A plain button because
            `s-button` cannot carry aria-expanded / aria-controls. */}
        <button
          type="button"
          aria-label={title}
          aria-expanded={open}
          aria-controls={id}
          className="flex size-7 items-center justify-center rounded-full hover:bg-pui-hover focus-visible:outline-2 focus-visible:outline-pui-focus"
        >
          <SIcon type={open ? "chevron-up" : "chevron-down"} />
        </button>
      </div>
    </div>
    <Collapsible id={id} open={open}>
      <div className="rounded-b-pui-control bg-pui-surface p-3">{children}</div>
    </Collapsible>
  </div>
);

export default CollapsibleSection;
