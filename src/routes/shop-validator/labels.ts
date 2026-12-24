import type { PolarisElementProps } from "../../components/ui";
import { ApiError } from "../../lib/api-client";
import type {
  AppStatus,
  InstallationCheckResult,
  SessionCheckResult,
  SessionState,
} from "./type";

type BadgeLook = {
  label: string;
  tone: PolarisElementProps<"s-badge">["tone"];
};
type ResultLook = {
  title: string;
  tone: PolarisElementProps<"s-banner">["tone"];
};

export const STATUS: Record<AppStatus, BadgeLook> = {
  INSTALLED: { label: "Installed", tone: "success" },
  READY: { label: "Ready", tone: "success" },
  INITIALIZING: { label: "Initializing", tone: "info" },
  UPDATING: { label: "Updating", tone: "info" },
  UNINSTALLED: { label: "Uninstalled", tone: undefined },
  BLOCKED: { label: "Blocked", tone: "critical" },
};

export const STATUS_OPTIONS = (Object.keys(STATUS) as AppStatus[]).map(
  (value) => ({ value, label: STATUS[value].label }),
);

export const FILTER_OPTIONS = [
  { value: "", label: "All stores" },
  { value: "SUSPICIOUS", label: "Suspicious (live, no working session)" },
  ...STATUS_OPTIONS,
];

export const SESSION: Record<SessionState, BadgeLook> = {
  PRESENT: { label: "Present", tone: "success" },
  EXPIRED: { label: "Expired", tone: "warning" },
  NONE: { label: "None", tone: undefined },
};

export const SESSION_RESULT: Record<SessionCheckResult["result"], ResultLook> =
  {
    VALID: { title: "Valid: Shopify accepted the token", tone: "success" },
    REJECTED: {
      title: "Rejected: the token no longer works",
      tone: "critical",
    },
    NO_SESSION: { title: "No session stored for this store", tone: "warning" },
    COULD_NOT_CHECK: {
      title: "Couldn't check. This doesn't mean the session is dead",
      tone: "warning",
    },
  };

export const INSTALL_RESULT: Record<
  InstallationCheckResult["result"],
  ResultLook
> = {
  INSTALLED: { title: "Installed, according to Shopify", tone: "success" },
  UNINSTALLED: { title: "Uninstalled, according to Shopify", tone: "critical" },
  NO_EVENTS: {
    title: "Shopify has no install or uninstall event for this store",
    tone: "warning",
  },
  COULD_NOT_CHECK: {
    title: "Couldn't check. This doesn't mean the app is uninstalled",
    tone: "warning",
  },
};

export const isGone = (status: AppStatus) =>
  status === "UNINSTALLED" || status === "BLOCKED";

export function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export const errorText = (error: unknown) =>
  error instanceof ApiError
    ? error.message
    : "The request could not be completed.";
