import type { ReactNode } from "react";
import {
  SDivider,
  SHeading,
  SIcon,
  SSection,
  SStack,
  SText,
  type IconType,
} from "../../../../components/ui";

// Mirrors the storefront app's `WidgetSettingHeadingComp`: icon tile, title, subtitle, divider.
const SettingCard = ({
  icon,
  title,
  subtitle,
  action,
  children,
}: {
  icon: IconType;
  title: ReactNode;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <SSection>
    <SStack gap="base">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pui-control bg-pui-surface-subdued">
            <SIcon type={icon} />
          </div>
          <div className="min-w-0">
            <SHeading>{title}</SHeading>
            {subtitle && (
              <SText color="subdued" fontSize="small">
                {subtitle}
              </SText>
            )}
          </div>
        </div>
        {action}
      </div>
      <SDivider />
      {children}
    </SStack>
  </SSection>
);

export default SettingCard;
