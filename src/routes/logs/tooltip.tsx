import { useId, type ReactNode } from "react";
import { SText, STooltip } from "../../components/ui";

type TooltipProps = {
  text: string;
  children: ReactNode;
};

/**
 * Shows the full log message on hover. `s-tooltip` opens in the browser's top layer; a tooltip
 * positioned inside the cell would be cut off by the table's scroll container.
 */
export function TooltipCustom({ text, children }: TooltipProps) {
  const tooltipId = `log-${useId().replace(/:/g, "")}`;

  return (
    <>
      <SText interestFor={tooltipId}>{children}</SText>
      {/* Plain text only: s-tooltip drops any other element. */}
      <STooltip id={tooltipId}>{text}</STooltip>
    </>
  );
}
