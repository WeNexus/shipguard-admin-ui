/** Typed mirrors of the backend `admin/shop-validator` responses. */

export type AppStatus =
  | "INSTALLED"
  | "INITIALIZING"
  | "UNINSTALLED"
  | "UPDATING"
  | "READY"
  | "BLOCKED";

export type SessionState = "NONE" | "EXPIRED" | "PRESENT";

export interface ShopListItem {
  id: string;
  domain: string;
  name: string | null;
  appStatus: AppStatus;
  installedAt: string;
  uninstalledAt: string | null;
  session: SessionState;
  /** Marked live in the DB, but with no session that could still work. */
  suspicious: boolean;
}

export interface ShopPage {
  data: ShopListItem[];
  pagination: {
    page: number;
    perPage: number;
    totalPages: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface ShopDetail extends ShopListItem {
  shopifyStoreId: string;
  email: string | null;
  country: string | null;
  plan: string | null;
  development: boolean;
  suspendReason: string | null;
  updatedAt: string;
  sessionInfo: {
    scope: string | null;
    accessTokenExpiresAt: string | null;
    hasRefreshToken: boolean;
    refreshTokenExpiresAt: string | null;
  } | null;
}

export interface SessionCheckResult {
  result: "VALID" | "REJECTED" | "NO_SESSION" | "COULD_NOT_CHECK";
  detail: string | null;
  checkedAt: string;
}

export interface InstallationCheckResult {
  result: "INSTALLED" | "UNINSTALLED" | "NO_EVENTS" | "COULD_NOT_CHECK";
  occurredAt: string | null;
  /** What was asked and what Shopify answered; null when the call failed (see `detail`). */
  payload: { query: string; data: unknown } | null;
  detail: string | null;
  checkedAt: string;
}

export interface SetShopStatusResult {
  store: ShopDetail;
  warnings: string[];
}
