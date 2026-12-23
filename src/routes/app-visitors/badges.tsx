import type { ReactNode } from "react";
import { SBadge, SText } from "../../components/ui";
import {
  formatDateTime,
  formatRelative,
  isTeam,
  roleOf,
  ROLE_LABEL,
} from "./helpers";
import type { RoleCounts, RoleFlags, VisitorRole } from "./type";

export function RoleBadge({ flags }: { flags: RoleFlags }) {
  return (
    <SText fontSize="small" color="subdued">
      {ROLE_LABEL[roleOf(flags)]}
    </SText>
  );
}

export function RoleSummary({ roles }: { roles: RoleCounts }) {
  const present = (Object.keys(roles) as VisitorRole[]).filter(
    (r) => roles[r] > 0,
  );
  if (present.length === 1) {
    return ROLE_LABEL[present[0]];
  }
  return present.map((r) => `${ROLE_LABEL[r]} ×${roles[r]}`).join(" · ");
}

/** Marks our own people, so they stay listed but never pass for a merchant. */
export function TeamBadge({ email }: { email: string | null }) {
  return isTeam(email) ? <SBadge tone="info">Our team</SBadge> : null;
}

export function StatusBadge({ status }: { status: string }) {
  if (status === "UNINSTALLED")
    return <SBadge tone="critical">Uninstalled</SBadge>;
  return (
    <span
      className={
        status === "INSTALLED"
          ? "visitor-status visitor-status--installed"
          : "visitor-status"
      }
    >
      {status
        ? status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ")
        : "Unknown status"}
    </span>
  );
}

export function RelativeTime({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} title={formatDateTime(iso)}>
      {formatRelative(iso)}
    </time>
  );
}

export function ListTimestamp({ iso }: { iso: string }) {
  const date = new Date(iso);
  const recent = Date.now() - date.getTime() < 30 * 24 * 60 * 60 * 1000;
  const timestamp = date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return (
    <time dateTime={iso} title={formatDateTime(iso)}>
      {recent ? (
        <>
          {formatRelative(iso)}
          <span className="visitor-secondary">{timestamp}</span>
        </>
      ) : (
        timestamp
      )}
    </time>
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
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
