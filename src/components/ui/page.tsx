import type { ReactNode } from "react";
import TopBarContent, {
  TopBarHeading,
  type BackLink,
} from "../layout/topbar-content";
import { SParagraph, SStack } from "./primitives";

export interface PageProps {
  /** Shown in the top bar. Leave out on sidebar pages: the bar already shows their name. */
  title?: string;
  subtitle?: string;
  /** Small label beside the title, e.g. "Only for dev". */
  badge?: ReactNode;
  back?: BackLink;
  fullWidth?: boolean;
  /** Buttons for the right side of the top bar. */
  actions?: ReactNode;
  children?: ReactNode;
}

/**
 * Page body with one set of margins, plus its title, back link and buttons in the top bar.
 *
 * Not an `s-page`: that draws its own title inside the content, so a page would show either two
 * titles or an empty top bar, and its left and right margins differ.
 */
export function Page({
  title,
  subtitle,
  badge,
  back,
  fullWidth,
  actions,
  children,
}: PageProps) {
  return (
    <div className={`p-4 md:p-6 ${fullWidth ? "" : "mx-auto max-w-[1048px]"}`}>
      {title && (
        <TopBarContent
          heading={<TopBarHeading title={title} badge={badge} back={back} />}
          actions={actions}
        />
      )}
      <SStack gap="base">
        {subtitle && <SParagraph color="subdued">{subtitle}</SParagraph>}
        {children}
      </SStack>
    </div>
  );
}
