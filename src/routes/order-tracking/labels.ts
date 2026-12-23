import type { PolarisElementProps } from "../../components/ui";
import type { ProviderName, TrackerView } from "./type";

/**
 * Plain words for everything the tracking engine stores as codes. Non-technical people read this
 * page, so every code shown goes through here; an unknown code falls back to itself, readable
 * enough to report and never hidden.
 */

type Tone = PolarisElementProps<"s-badge">["tone"];

/** Status tabs and summary cards, in display order. */
export const VIEWS: {
  view: TrackerView;
  label: string;
  tone: Tone;
  hint: string;
}[] = [
  { view: "IN_TRANSIT", label: "In transit", tone: "info", hint: "On its way" },
  {
    view: "OUT_FOR_DELIVERY",
    label: "Out for delivery",
    tone: "caution",
    hint: "Arriving today, or waiting at a pickup point",
  },
  {
    view: "DELIVERED",
    label: "Delivered",
    tone: "success",
    hint: "Delivered or picked up",
  },
  {
    view: "PROBLEM",
    label: "Problem",
    tone: "critical",
    hint: "Delivery failed, delayed or attempted",
  },
  {
    view: "NO_UPDATES",
    label: "No tracker found",
    tone: undefined,
    hint: "No tracking update received yet",
  },
  {
    view: "STOPPED",
    label: "Stopped",
    tone: undefined,
    hint: "We no longer follow this parcel",
  },
];

export const viewLabel = (view: TrackerView) =>
  VIEWS.find((v) => v.view === view)?.label ?? view;
export const viewTone = (view: TrackerView) =>
  VIEWS.find((v) => v.view === view)?.tone;

const STATUS: Record<string, string> = {
  UNKNOWN: "Waiting for first update",
  CONFIRMED: "Carrier has the shipping info",
  LABEL_PRINTED: "Label printed",
  LABEL_PURCHASED: "Label created",
  CARRIER_PICKED_UP: "Picked up by carrier",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  ATTEMPTED_DELIVERY: "Delivery attempted",
  READY_FOR_PICKUP: "Ready for pickup",
  PICKED_UP: "Picked up by customer",
  DELAYED: "Delayed",
  DELIVERED: "Delivered",
  FAILURE: "Delivery failed",
};
export const statusLabel = (status: string) => STATUS[status] ?? status;

const PROVIDER: Record<ProviderName, string> = {
  PUSHED: "Shopify (free)",
  EASYPOST: "EasyPost",
  SEVENTEEN_TRACK: "17TRACK",
  SANDBOX: "Test sandbox",
};
export const providerLabel = (p: ProviderName | null) =>
  p ? (PROVIDER[p] ?? p) : "—";
export const PROVIDER_OPTIONS = (
  ["PUSHED", "EASYPOST", "SEVENTEEN_TRACK"] as const
).map((p) => ({
  label: PROVIDER[p],
  value: p,
}));

/** Why a provider stopped following the parcel, as a sentence. */
const REASON: Record<string, string> = {
  NUMBER_REMOVED: "The tracking number was removed from the order in Shopify.",
  ORDER_CANCELLED: "The order was cancelled.",
  FULFILLMENT_CANCELLED: "The fulfillment was cancelled in Shopify.",
  CARRIER_CHANGED:
    "The carrier was changed on the order, so tracking restarted.",
  CARRIER_CHANGE:
    "The carrier was changed on the order, so tracking restarted.",
  "cancelled by caller":
    "Tracking was stopped by ShipGuard (order or fulfillment change).",
  "paid provider available again":
    "The paid tracker came back, so the parcel moved back to it.",
  "PUSHED silent for 24h":
    "Shopify sent no update for 24 hours, so a paid tracker took over.",
  switched: "Moved to another tracker by an admin.",
};
export const reasonSentence = (reason: string | null) =>
  reason ? (REASON[reason] ?? reason) : null;

/** One line per subscription for the "Who tracked it" history. */
export function historyLine(h: {
  provider: ProviderName;
  state: string;
  standIn: boolean;
  current: boolean;
}) {
  const who = providerLabel(h.provider);
  if (h.current && h.state === "ACTIVE")
    return h.standIn
      ? `${who} is tracking it for now, while the paid tracker is down.`
      : `${who} is tracking it now.`;
  if (h.state === "STOPPED") return `${who} stopped tracking it.`;
  if (h.state === "FAILED") return `${who} could not start tracking it.`;
  return `${who} tracked it, then handed over.`;
}

const TEMPLATE: Record<string, string> = {
  TRACKING_INFO_RECEIVED_EMAIL_FOR_CUSTOMER: "Shipping info received",
  TRACKING_IN_TRANSIT_EMAIL_FOR_CUSTOMER: "In transit",
  TRACKING_OUT_FOR_DELIVERY_EMAIL_FOR_CUSTOMER: "Out for delivery",
  TRACKING_READY_FOR_PICKUP_EMAIL_FOR_CUSTOMER: "Ready for pickup",
  TRACKING_FAILED_ATTEMPT_EMAIL_FOR_CUSTOMER: "Delivery attempted",
  TRACKING_EXCEPTION_EMAIL_FOR_CUSTOMER: "Problem with delivery",
  TRACKING_DELIVERED_EMAIL_FOR_CUSTOMER: "Delivered",
};
export const templateLabel = (t: string) => TEMPLATE[t] ?? t;

export function emailStatusBadge(status: string): {
  label: string;
  tone: Tone;
} {
  switch (status) {
    case "DELIVERED":
      return { label: "Delivered", tone: "success" };
    case "ACCEPTED":
      return { label: "Sent", tone: "info" };
    case "PENDING":
    case "PROCESSING":
      return { label: "Sending", tone: undefined };
    case "BOUNCED":
      return { label: "Bounced", tone: "critical" };
    case "COMPLAINED":
      return { label: "Marked as spam", tone: "critical" };
    case "FAILED":
      return { label: "Failed", tone: "critical" };
    case "CANCELLED":
      return { label: "Cancelled", tone: undefined };
    default:
      return { label: status, tone: "warning" };
  }
}

export const healthTone = (health: string): Tone =>
  health === "UP" ? "success" : health === "DEGRADED" ? "warning" : "critical";
export const healthLabel = (health: string) =>
  health === "UP"
    ? "Working"
    : health === "DEGRADED"
      ? "Slow / some errors"
      : "Down";

/** Shipped-date ranges kept in the URL as `?shipped=`. */
export const SHIPPED_OPTIONS = [
  { label: "Shipped in the last 7 days", value: "7" },
  { label: "Shipped in the last 30 days", value: "30" },
  { label: "Shipped in the last 90 days", value: "90" },
  { label: "Shipped any time", value: "all" },
];
export const DEFAULT_SHIPPED = "30";

export const SORT_OPTIONS = [
  { label: "Latest update · newest first", value: "LAST_UPDATE desc" },
  { label: "Latest update · oldest first", value: "LAST_UPDATE asc" },
  { label: "Shipped · newest first", value: "SHIPPED desc" },
  { label: "Shipped · oldest first", value: "SHIPPED asc" },
  {
    label: "Expected delivery · soonest first",
    value: "EXPECTED_DELIVERY asc",
  },
  {
    label: "Expected delivery · latest first",
    value: "EXPECTED_DELIVERY desc",
  },
];
export const DEFAULT_SORT = "LAST_UPDATE desc";

export function formatDate(iso: string | null, withTime = true) {
  if (!iso) return "—";
  const d = new Date(iso);
  return withTime
    ? d.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

export function timeAgo(iso: string | null) {
  if (!iso) return "never";
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

/** "Mountain View, CA" from a timeline event's location, whatever shape it has. */
export function placeOf(location: unknown): string | null {
  if (!location || typeof location !== "object") return null;
  const l = location as Record<string, unknown>;
  const parts = [l.city, l.state ?? l.province, l.country].filter(
    (p): p is string => typeof p === "string" && p.length > 0,
  );
  return parts.length ? parts.join(", ") : null;
}
