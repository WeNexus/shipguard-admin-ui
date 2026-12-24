import {
  SBadge,
  SButton,
  SHeading,
  SIcon,
  SParagraph,
  SSection,
  type IconType,
} from "../ui";

interface ActionCardProps {
  icon: IconType;
  /** Optional bold line above the hint; the hub cards omit it. */
  title?: string;
  /** Short warning beside the title, e.g. "Only for dev". */
  badge?: string;
  /** Why this tool exists, in words a non-technical support agent can act on. */
  hint: string;
  label: string;
  onClick: () => void;
}

/** Icon · explanation · button. The entry-point card for admin tools with no sidebar entry. */
export default function ActionCard({
  icon,
  title,
  badge,
  hint,
  label,
  onClick,
}: ActionCardProps) {
  return (
    <SSection>
      {/* h-full: a grid row stretches the shorter card, and its content must stay centred in it. */}
      <div className="flex h-full flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pui-control bg-brand-tint">
            <SIcon type={icon} />
          </span>
          <div className="min-w-0">
            {title && (
              <div className="flex flex-wrap items-center gap-2">
                <SHeading>{title}</SHeading>
                {badge && <SBadge tone="warning">{badge}</SBadge>}
              </div>
            )}
            <SParagraph color="subdued">{hint}</SParagraph>
          </div>
        </div>
        <SButton variant="primary" onClick={onClick}>
          {label}
        </SButton>
      </div>
    </SSection>
  );
}
