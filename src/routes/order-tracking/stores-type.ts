import type { GqlRunResult } from "../gql/type";

/** Typed mirrors of the backend `admin/tracking/installed-stores*` responses (Stores tab). */

export interface InstalledStore {
  storeId: string;
  domain: string;
  name: string | null;
  planActive: boolean;
  /** False = tracking was never set up for this store. */
  hasSettings: boolean;
  trackingOn: boolean;
  trackingOnSince: string | null;
  /** Every order we hold for the store, with or without protection. */
  orders: number;
  parcels: number;
}

export interface InstalledStorePage {
  items: InstalledStore[];
  total: number;
  page: number;
  limit: number;
}

export interface CarrierSummary {
  company: string | null;
  shipments: number;
  withScans: number;
  shopifyTracked: boolean;
}

export interface RecentOrders {
  result: GqlRunResult;
  /** Null when Shopify returned no orders list. */
  summary: {
    /** Newer shipped orders passed over because none had a tracking number. */
    skippedOrders: number;
    shippedOrders: number;
    trackedOrders: number;
    newestTrackedAt: string | null;
    carriers: CarrierSummary[];
  } | null;
}

export const storeName = (store: InstalledStore) => store.name ?? store.domain;
