/** Typed mirrors of the backend `admin/tracking/*` responses (Order Tracking beta page). */

export type TrackerView =
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "PROBLEM"
  | "NO_UPDATES"
  | "STOPPED";

export type ProviderName =
  "PUSHED" | "EASYPOST" | "SEVENTEEN_TRACK" | "SANDBOX";

export type TrackerSort = "LAST_UPDATE" | "SHIPPED" | "EXPECTED_DELIVERY";

export interface TrackingStore {
  storeId: string;
  domain: string;
  name: string | null;
  appStatus: string;
  trackingOn: boolean;
  trackingOnSince: string | null;
  parcels: number;
  lastEventAt: string | null;
}

export interface ProviderStatus {
  provider: ProviderName;
  configured: boolean;
  enabled: boolean;
  health: "UP" | "DEGRADED" | "DOWN" | string;
}

export interface TrackingSummary {
  counts: Record<TrackerView, number> & { total: number };
  emailsSent: number;
  providers: ProviderStatus[];
}

export interface Parcel {
  id: string;
  reference: string;
  trackingNumber: string;
  carrierCode: string | null;
  carrierHint?: string | null;
  status: string;
  lastEventAt: string | null;
  lastEventMessage: string | null;
  lastEventLocation: string | null;
  estDeliveryDate: string | null;
  deliveredAt: string | null;
  externalTenant: string;
  createdAt: string;
  view: TrackerView;
  provider: ProviderName | null;
  stopReason: string | null;
  storeDomain: string | null;
  storeName: string | null;
  orderName: string | null;
  customerName: string | null;
  customerEmail: string | null;
  emailsSent: number;
}

export interface ParcelPage {
  data: Parcel[];
  total: number;
  page: number;
  limit: number;
}

export interface TimelineEvent {
  status: string;
  message: string | null;
  location?: unknown;
  occurredAt: string;
  [key: string]: unknown;
}

export interface SubscriptionHistory {
  provider: ProviderName;
  state: "ACTIVE" | "STOPPED" | "SUPERSEDED" | "FAILED";
  providerCarrier: string | null;
  activatedAt: string;
  deactivatedAt: string | null;
  reason: string | null;
  standIn: boolean;
  current: boolean;
}

export interface ParcelEmail {
  template: string;
  status: string;
  to: string;
  subject: string | null;
  createdAt: string;
  deliveredAt: string | null;
  error: string | null;
}

export interface ShippingAddress {
  name: string | null;
  address1: string | null;
  address2: string | null;
  city: string | null;
  province: string | null;
  zip: string | null;
  country: string | null;
  phone: string | null;
}

export interface ParcelDetail {
  parcel: Parcel;
  timeline: { events: TimelineEvent[] };
  subscriptions: SubscriptionHistory[];
  customer: {
    name: string | null;
    email: string | null;
    orderCancelledAt: string | null;
    shippingAddress: ShippingAddress | null;
  } | null;
  emails: ParcelEmail[];
  siblings: Parcel[];
  links: { shopifyOrder: string | null; trackPage: string | null };
}
