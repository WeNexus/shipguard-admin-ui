import { useLocation, useNavigate } from "react-router";
import type { RoleFlags, VisitorRole } from "./type";

export const fullName = (p: {
  firstName: string | null;
  lastName: string | null;
}): string => [p.firstName, p.lastName].filter(Boolean).join(" ") || "—";

export function visitorName(
  person: Parameters<typeof fullName>[0] & { email: string | null },
) {
  const name = fullName(person);
  return name === "—" ? person.email || "Unknown visitor" : name;
}

export const storeHistoryPath = (domain: string, show?: string) =>
  `/app-visitors/store/${encodeURIComponent(domain)}${show ? `?show=${encodeURIComponent(show)}` : ""}`;

export function personHistoryPath(
  appUserId: string,
  domain?: string,
  show?: string,
) {
  const params = new URLSearchParams();
  if (domain) params.set("store", domain);
  if (show) params.set("show", show);
  const query = params.toString();
  return `/app-visitors/person/${encodeURIComponent(appUserId)}${query ? `?${query}` : ""}`;
}

/** Same suffix as the backend's TEAM_EMAIL_SUFFIX (the `hideTeam` filter). */
const TEAM_EMAIL_SUFFIX = "@wenexus.io";

export const isTeam = (email: string | null): boolean =>
  !!email && email.toLowerCase().endsWith(TEAM_EMAIL_SUFFIX);

/** Owner wins, then collaborator, then explicit staff — same precedence as the backend's SQL. */
export function roleOf(flags: RoleFlags): VisitorRole {
  if (flags.accountOwner === true) return "owner";
  if (flags.collaborator === true) return "collaborator";
  if (flags.accountOwner === false) return "staff";
  return "unknown";
}

export const ROLE_LABEL: Record<VisitorRole, string> = {
  owner: "Owner",
  collaborator: "Collaborator",
  staff: "Staff",
  unknown: "Unknown",
};

export const formatDateTime = (iso: string) => new Date(iso).toLocaleString();

/** "5m ago" / "3h ago" / "2d ago"; past ~30 days the date itself reads better. */
export function formatRelative(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.round(ms / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d <= 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

/** Coarse on purpose: enough to tell desktop from phone and Shopify Mobile from a browser. */
export function userAgentLabel(ua: string | null): string {
  if (!ua) return "Unknown device";
  if (/Shopify ?Mobile/i.test(ua)) return "Shopify Mobile";

  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox\//.test(ua)
      ? "Firefox"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X|Macintosh/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}

/** Key for grouping a timeline by calendar day, in the viewer's timezone. */
export const dayKey = (iso: string) => new Date(iso).toLocaleDateString();

type Flat = Record<string, string>;

// Keys that name an array item, so `translations[policy_text].value` survives reordering —
// an index would mark every later item changed when one is inserted.
const ITEM_KEYS = ["fieldKey", "key", "id", "name", "handle"];

function itemLabel(item: unknown, index: number): string {
  if (item && typeof item === "object") {
    const record = item as Record<string, unknown>;
    const key = ITEM_KEYS.find(
      (k) => typeof record[k] === "string" || typeof record[k] === "number",
    );
    if (key) return String(record[key]);
  }
  return String(index);
}

/** Item labels for one array; any repeat would overwrite a sibling, so then use indexes. */
function itemLabels(items: unknown[]): string[] {
  const labels = items.map(itemLabel);
  return new Set(labels).size === labels.length
    ? labels
    : items.map((_, i) => String(i));
}

/** `arrays` collects every array's path, so items removed from it can be reported. */
function flatten(
  value: unknown,
  prefix: string,
  out: Flat,
  arrays: Set<string>,
): Flat {
  if (Array.isArray(value) && value.length > 0) {
    arrays.add(prefix);
    const labels = itemLabels(value);
    value.forEach((item, i) =>
      flatten(item, `${prefix}[${labels[i]}]`, out, arrays),
    );
  } else if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      flatten(v, prefix ? `${prefix}.${k}` : k, out, arrays);
    }
  } else {
    // A bare value at the root (or null body) still compares, under "(body)".
    out[prefix || "(body)"] = JSON.stringify(value);
  }
  return out;
}

export interface FieldChange {
  field: string;
  before: string | undefined;
  after: string | undefined;
}

/**
 * Field-level diff of two CHANGE payloads. `before` is the previous save to the same path, so the
 * diff is only exact for endpoints that send the whole object — for partial updates, object keys
 * the request did not carry are not compared (absent ≠ removed). Items gone from an array that
 * this save still sends ARE removals, and are reported.
 */
export function diffPayloads(before: unknown, after: unknown): FieldChange[] {
  const afterArrays = new Set<string>();
  const a = flatten(before, "", {}, new Set());
  const b = flatten(after, "", {}, afterArrays);
  const inSentArray = (field: string) =>
    [...afterArrays].some((p) => field.startsWith(`${p}[`));
  const fields = [
    ...Object.keys(b),
    ...Object.keys(a).filter((f) => !(f in b) && inSentArray(f)),
  ];
  return fields
    .filter((field) => a[field] !== b[field])
    .map((field) => ({ field, before: a[field], after: b[field] }));
}

/**
 * Back to wherever the user came from (keeps the list's filters), or to the list itself when the
 * detail page was opened from a pasted link — then there is no in-app history to go back to.
 */
export function useBackToList(
  tab: "visitors" | "stores" = "visitors",
): () => void {
  const navigate = useNavigate();
  const location = useLocation();
  return () =>
    location.key === "default"
      ? navigate(
          tab === "visitors" ? "/app-visitors?tab=visitors" : "/app-visitors",
        )
      : navigate(-1);
}

/** Read a list's URL param as a positive page number. */
export const pageParam = (value: string | null) =>
  Math.max(1, Number.parseInt(value ?? "1", 10) || 1);
