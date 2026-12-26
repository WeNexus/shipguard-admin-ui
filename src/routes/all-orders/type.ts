/** Typed mirrors of the backend `admin/all-orders/*` responses (phase 94). */

export interface OrderStore {
  id: string;
  domain: string;
  name: string | null;
}

export interface PickerStore extends OrderStore {
  installed: boolean;
}

export interface OrderRow {
  store_id: string;
  order_id: string;
  order_name: string;
  ordered_at: string;
  cancelled_at: string | null;
  financial_status: string | null;
  fulfillment_status: string | null;
  is_test: boolean;
  currency_code: string;
  total_amount: string;
  refunded_amount: string;
  item_quantity: number;
  has_protection: boolean;
  risk_recommendation: string | null;
  customer_name: string | null;
  customer_email: string | null;
  source: string;
  store: OrderStore;
}

export interface OrderPage {
  items: OrderRow[];
  /** Null when counting took too long. */
  total: number | null;
  page: number;
  limit: number;
  /** The search matches so many stores that it was not applied to store names. */
  tooManyStores: boolean;
}

export interface StatusCounts {
  total: number;
  byStatus: Record<string, number>;
}

/** What Shopify returned, as stored. Only the few fields the panel shows are named. */
export type Payload = Record<string, unknown>;

export interface OrderDetail extends OrderRow {
  order_number: number | null;
  processed_at: string | null;
  closed_at: string | null;
  cancel_reason: string | null;
  return_status: string | null;
  source_name: string | null;
  tags: string[];
  discount_codes: string[];
  subtotal_amount: string;
  discount_amount: string;
  shipping_amount: string;
  tax_amount: string;
  net_amount: string;
  protection_fee: string;
  customer_id: string | null;
  customer_phone: string | null;
  customer_order_index: number | null;
  client_ip: string | null;
  billing_matches_shipping: boolean | null;
  dispute_status: string | null;
  payment_gateway: string | null;
  failed_payment_count: number;
  card_bin: string | null;
  card_last4: string | null;
  avs_result_code: string | null;
  cvv_result_code: string | null;
  first_fulfilled_at: string | null;
  delivered_at: string | null;
  core_payload: Payload;
  fulfillment_orders_payload: Payload | null;
  ledger_payload: Payload | null;
  extras_payload: Payload | null;
  detail_payload: Payload | null;
  detail_synced_at: string | null;
  shopify_updated_at: string;
  last_topic: string | null;
  updated_at: string;
}

export type BackfillStatus =
  "QUEUED" | "RUNNING" | "IMPORTING" | "COMPLETED" | "FAILED" | "CANCELLED";

export type BackfillStep =
  "CORE" | "FULFILLMENT_ORDERS" | "LEDGER" | "EXTRAS" | "DETAIL";

export interface BackfillJob {
  id: string;
  store_id: string;
  store: OrderStore | null;
  status: BackfillStatus;
  step: BackfillStep;
  range: string;
  since: string | null;
  bulk_status: string | null;
  object_count: number | null;
  lines_done: number;
  expected_orders: number | null;
  orders_imported: number;
  detail_imported: number;
  skipped_orders: number;
  orphan_lines: number;
  attempts: number;
  error: string | null;
  requested_by: string;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
}

export interface BackfillPage {
  items: BackfillJob[];
  total: number;
  page: number;
  limit: number;
  active: number;
  paused: boolean;
  /** Paused by the server, because Shopify refuses to start exports. */
  bulkExportsOff: boolean;
  enabled: boolean;
}

/** An installed store. */
export interface BackfillStore extends OrderStore {
  /** The completed backfill that brought in the most; null = never backfilled. */
  completed: BackfillJob | null;
  latest: BackfillJob | null;
}

export interface BackfillStorePage {
  items: BackfillStore[];
  total: number;
  page: number;
  limit: number;
  enabled: boolean;
}

/** `admin/all-orders/backfill-stores/:storeId`. */
export interface BackfillStoreDetail {
  store: OrderStore;
  shopify: {
    /** Null when Shopify gave no answer, see `error`. */
    orders: number | null;
    /** False: only the last 60 days can be imported. Null when Shopify gave no answer. */
    allOrders: boolean | null;
    /** A backfill fails while any of these is not granted. */
    missingScopes: string[];
    error: string | null;
  };
  /** Null when counting took too long. */
  savedOrders: number | null;
  /** The latest ten, newest first. */
  history: BackfillJob[];
}

/** Store ids: limited to the last 60 days, or not answered by Shopify. */
export interface AccessCheck {
  limited: string[];
  unknown: string[];
}

export interface StartResult {
  created: { id: string; storeId: string }[];
  skipped: { storeId: string; reason: string }[];
}
