import type { PolarisElementProps } from "../../components/ui";
import { ApiError } from "../../lib/api-client";
import type { BackfillJob, BackfillStatus, OrderStore } from "./type";

type Tone = PolarisElementProps<"s-badge">["tone"];

/** `PARTIALLY_REFUNDED` → `Partially refunded`. Shopify may add statuses, so no fixed list. */
export function words(code: string | null | undefined): string {
  if (!code) return "—";
  const text = code.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const PAYMENT_TABS = [
  "PAID",
  "PENDING",
  "AUTHORIZED",
  "PARTIALLY_PAID",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
  "VOIDED",
];

export function paymentTone(status: string | null): Tone {
  if (status === "PAID") return "success";
  if (status === "PENDING" || status === "PARTIALLY_PAID") return "warning";
  if (status === "AUTHORIZED") return "caution";
  if (status === "EXPIRED") return "critical";
  return undefined;
}

export function fulfillmentTone(status: string | null): Tone {
  if (status === "FULFILLED") return "success";
  if (status === null || status === "UNFULFILLED") return "caution";
  if (status === "PARTIALLY_FULFILLED") return "warning";
  return undefined;
}

export const fulfillmentLabel = (status: string | null) =>
  words(status ?? "UNFULFILLED");

export const sourceLabel = (source: string) =>
  source === "BACKFILL" ? "Backfill" : "Webhook";

export const storeLabel = (store: OrderStore | null | undefined) =>
  store ? (store.name ?? store.domain) : "Unknown store";

export const lastPage = (total: number, pageSize: number) =>
  Math.max(1, Math.ceil(total / pageSize));

/** `gid://shopify/Order/123` → `123`. */
export const numericId = (gid: string) => gid.split("/").pop() ?? gid;

/** `$35.85`, `PKR 2,700`: every currency with its own symbol and decimals. */
export function money(amount: string, currency: string): string {
  const value = Number(amount);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`; // a code the browser doesn't know
  }
}

/** `Dec 23, 2026, 03:12 PM` */
export function formatDate(iso: string | null, withTime = true): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

/** Days are kept as `YYYY-MM-DD` and always mean the admin's own day. */
export function toDay(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
export function fromDay(day: string, plusDays = 0): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return undefined;
  const date = new Date(+match[1], +match[2] - 1, +match[3]);
  if (toDay(date) !== day) return undefined; // e.g. February 31
  date.setDate(date.getDate() + plusDays);
  return date;
}

export const BACKFILL_STATUS: Record<
  BackfillStatus,
  { label: string; tone: Tone }
> = {
  QUEUED: { label: "Queued", tone: undefined },
  RUNNING: { label: "Running", tone: "info" },
  IMPORTING: { label: "Importing", tone: "caution" },
  COMPLETED: { label: "Completed", tone: "success" },
  FAILED: { label: "Failed", tone: "critical" },
  CANCELLED: { label: "Cancelled", tone: undefined },
};

const STEPS = {
  CORE: "orders",
  FULFILLMENT_ORDERS: "fulfillment orders",
  LEDGER: "sales and timeline",
  EXTRAS: "discounts and visits",
  DETAIL: "refunds and deliveries",
};

export const isActive = (job: BackfillJob) =>
  ["QUEUED", "RUNNING", "IMPORTING"].includes(job.status);

/** What an unfinished job is doing now, in small text under its status. */
export function stepNote(job: BackfillJob): string | null {
  if (!isActive(job)) return null;
  const step = `Step ${Object.keys(STEPS).indexOf(job.step) + 1} of 5: ${STEPS[job.step]}`;
  if (job.status === "RUNNING")
    return job.bulk_status === "COMPLETED"
      ? `${step}, waiting for its turn`
      : `${step}, Shopify is preparing the file`;
  if (job.status === "IMPORTING" && job.object_count && job.step !== "DETAIL")
    return `${step}, ${Math.floor((job.lines_done / job.object_count) * 100)}%`;
  return step;
}

/** No label while UNKNOWN: the server asks Shopify when the first export starts. */
export const RANGE_LABELS: Record<string, string> = {
  ALL: "All orders",
  LAST_60_DAYS: "Last 60 days",
};

const REASON: Record<string, string> = {
  STORE_NOT_FOUND: "store not found",
  NOT_INSTALLED: "app is not installed",
  NO_OFFLINE_SESSION: "no Shopify access; the merchant must open the app",
  ACTIVE_JOB_EXISTS: "a backfill is already going on",
  ALREADY_COMPLETED: "already completed",
  ORDER_BACKFILL_DISABLED:
    "Backfills are switched off on this server (ORDER_BACKFILL_ENABLED).",
  ORDER_BACKFILL_NOT_RETRYABLE: "This backfill can't be retried.",
  ORDER_BACKFILL_NOT_CANCELLABLE: "This backfill has already ended.",
  ORDER_BACKFILL_NOT_FOUND: "This backfill no longer exists.",
  ORDER_BACKFILL_SINCE_IN_FUTURE: "The start date is in the future.",
  ALL_ORDER_NOT_FOUND: "This order is not in our database.",
  ALL_ORDERS_QUERY_TOO_SLOW:
    "This search took too long. Search for something more exact or choose fewer days.",
};
export const reasonText = (code: string) => REASON[code] ?? code;

export function errorText(error: unknown): string {
  if (error instanceof ApiError) return reasonText(error.message);
  return "The server could not be reached. Try again.";
}
