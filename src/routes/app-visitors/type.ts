/**
 * Mirrors the backend's `modules/app-visitor/app-visitor.types.ts` (ShipGuard_2.0_Backend).
 * Change both together.
 */

export interface Pagination {
  page: number;
  perPage: number;
  totalPages: number;
  totalCount: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export type VisitorRole = "owner" | "collaborator" | "staff" | "unknown";

/** The three-state flags as Shopify reports them; null means "never told us", not false. */
export interface RoleFlags {
  accountOwner: boolean | null;
  collaborator: boolean | null;
}

export interface RoleCounts {
  owner: number;
  collaborator: number;
  staff: number;
  unknown: number;
}

export interface VisitorStoreRow extends RoleFlags {
  appUserId: string;
  shop: string;
  storeName: string | null;
  appStatus: string;
  visitCount: number;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface VisitorGroup {
  /** The person's most recently seen row; their detail page opens with it. */
  appUserId: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  storeCount: number;
  visitCount: number;
  firstSeenAt: string;
  lastSeenAt: string;
  roles: RoleCounts;
  stores: VisitorStoreRow[];
}

export interface PeopleList {
  people: VisitorGroup[];
  pagination: Pagination;
}

export interface StoreVisitorRow {
  storeId: string;
  domain: string;
  name: string | null;
  appStatus: string;
  installedAt: string;
  userCount: number;
  visitCount: number;
  lastSeenAt: string;
  lastVisitor: RoleFlags & {
    appUserId: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
  };
}

export interface StoresList {
  stores: StoreVisitorRow[];
  pagination: Pagination;
}

export interface PersonDetail {
  appUserId: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  emailVerified: boolean | null;
  locale: string | null;
  visitCount: number;
  firstSeenAt: string;
  lastSeenAt: string;
  stores: VisitorStoreRow[];
}

export interface StorePersonRow extends VisitorStoreRow {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
}

export interface StoreDetail {
  storeId: string;
  domain: string;
  name: string | null;
  appStatus: string;
  installedAt: string;
  people: StorePersonRow[];
}

export interface VisitRow extends RoleFlags {
  id: string;
  appUserId: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  shop: string;
  startedAt: string;
  lastSeenAt: string;
  loadCount: number;
  userAgent: string | null;
}

export interface VisitsList {
  visits: VisitRow[];
  pagination: Pagination;
}

export type ActivityType =
  "PAGE_VIEW" | "CLICK" | "CHANGE" | "API_ERROR" | "JS_ERROR";

export interface ActivityRow {
  id: string;
  visitId: string | null;
  appUserId: string;
  shop: string;
  type: ActivityType;
  label: string;
  route: string;
  method: string | null;
  path: string | null;
  endpoint: string | null;
  status: number | null;
  payload: unknown;
  pageLoadId: string;
  seq: number;
  occurredAt: string;
  /** CHANGE only: the previous save to the same path, or null when none is on record. */
  before: unknown;
}

export interface ActivitiesList {
  activities: ActivityRow[];
  pagination: Pagination;
}
