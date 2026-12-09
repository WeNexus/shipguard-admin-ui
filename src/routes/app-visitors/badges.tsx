import { Badge, InlineStack, Tooltip, Text } from "@shopify/polaris";
import type { ReactNode } from "react";
import {
  formatDateTime,
  formatRelative,
  isTeam,
  roleOf,
  ROLE_LABEL,
} from "./helpers";
import type { RoleCounts, RoleFlags, VisitorRole } from "./type";

const ROLE_TONE: Record<
  VisitorRole,
  "success" | "info" | "attention" | undefined
> = {
  owner: "success",
  collaborator: "info",
  staff: undefined,
  // Null flags mean Shopify never told us — not "staff".
  unknown: "attention",
};

export function RoleBadge({ flags }: { flags: RoleFlags }) {
  const role = roleOf(flags);
  return <Badge tone={ROLE_TONE[role]}>{ROLE_LABEL[role]}</Badge>;
}

/** One role → its badge; a person with different roles per store → `Owner ×1 · Staff ×2`. */
export function RoleSummary({ roles }: { roles: RoleCounts }) {
  const present = (Object.keys(roles) as VisitorRole[]).filter(
    (r) => roles[r] > 0,
  );
  if (present.length === 1) {
    const role = present[0];
    return <Badge tone={ROLE_TONE[role]}>{ROLE_LABEL[role]}</Badge>;
  }
  return (
    <Text as="span" variant="bodySm">
      {present.map((r) => `${ROLE_LABEL[r]} ×${roles[r]}`).join(" · ")}
    </Text>
  );
}

/** Marks our own people, so they stay listed but never pass for a merchant. */
export function TeamBadge({ email }: { email: string | null }) {
  return isTeam(email) ? <Badge tone="info-strong">Our team</Badge> : null;
}

export function StatusBadge({ status }: { status: string }) {
  const uninstalled = status === "UNINSTALLED";
  return (
    <Badge tone={uninstalled ? "critical" : "success"}>
      {uninstalled
        ? "Uninstalled"
        : status.charAt(0) + status.slice(1).toLowerCase()}
    </Badge>
  );
}

/** Relative time with the exact timestamp on hover. */
export function RelativeTime({ iso }: { iso: string }) {
  return (
    <Tooltip content={formatDateTime(iso)}>
      <Text as="span" variant="bodySm" tone="subdued">
        {formatRelative(iso)}
      </Text>
    </Tooltip>
  );
}

export function LabeledValue({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <InlineStack gap="200" blockAlign="center">
      <Text as="span" tone="subdued">
        {label}
      </Text>
      {children}
    </InlineStack>
  );
}
