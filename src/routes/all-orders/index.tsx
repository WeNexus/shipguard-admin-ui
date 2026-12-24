import { BlockStack, Tabs, Text } from "@shopify/polaris";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { apiFetch } from "../../lib/api-client";
import "./all-orders.css";
import BackfillTab from "./backfill-tab";
import OrderDetailPage from "./order-detail";
import OrdersTab from "./orders-tab";
import StoresTab from "./stores-tab";
import type { StatusCounts } from "./type";

const TABS = [
  { id: "orders", content: "Orders" },
  { id: "backfill", content: "Backfill" },
  { id: "stores", content: "Stores" },
];
const STATS = [
  { label: "Total orders", status: null, look: "info" },
  { label: "Paid", status: "PAID", look: "success" },
  { label: "Pending", status: "PENDING", look: "warning" },
  { label: "Refunded", status: "REFUNDED", look: "critical" },
];

export type UpdateParams = (
  patch: Record<string, string | null>,
  options?: { keepPage?: boolean; newEntry?: boolean },
) => void;

/**
 * Every order of every store (phase 94), and the backfills that bring in their history. The older
 * Orders page shows protected orders only. Tab, filters and open order live in the query string:
 * the sidebar and top bar know this page by its exact path.
 */
export default function AllOrders() {
  const [params, setParams] = useSearchParams();
  const update = useCallback<UpdateParams>(
    (patch, { keepPage = false, newEntry = false } = {}) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!keepPage) next.delete("page");
          for (const [key, value] of Object.entries(patch)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace: !newEntry },
      );
    },
    [setParams],
  );

  const storeId = params.get("store");
  const orderId = params.get("order");
  if (storeId && orderId)
    return (
      <OrderDetailPage
        key={`${storeId}:${orderId}`}
        storeId={storeId}
        orderId={orderId}
        onBack={() => update({ store: null, order: null }, { keepPage: true })}
      />
    );

  const selected = Math.max(
    0,
    TABS.findIndex(({ id }) => id === params.get("tab")),
  );
  const tab = TABS[selected].id;
  return (
    <div className="ao-page">
      <BlockStack gap="400">
        <Stats />
        <Tabs
          tabs={TABS}
          selected={selected}
          // Each tab has its own filters, so none carry over.
          onSelect={(index) =>
            setParams(index === 0 ? {} : { tab: TABS[index].id })
          }
        />
        {tab === "orders" && <OrdersTab params={params} update={update} />}
        {tab === "backfill" && <BackfillTab params={params} update={update} />}
        {tab === "stores" && <StoresTab />}
      </BlockStack>
    </div>
  );
}

/** Counts of everything stored. The filters below don't change them. */
function Stats() {
  const [counts, setCounts] = useState<StatusCounts | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    apiFetch<StatusCounts>("admin/all-orders/count-by-status", {
      signal: controller.signal,
      query: { includeTest: true },
    })
      .then((result) => !controller.signal.aborted && setCounts(result))
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, []);

  return (
    <div className="ao-stats">
      {STATS.map(({ label, status, look }) => (
        <div key={label} className={`ao-stat ao-stat--${look}`}>
          <Text as="p" variant="bodySm" tone="subdued">
            {label}
          </Text>
          <p className="ao-stat__value">
            {counts
              ? (status
                  ? (counts.byStatus[status] ?? 0)
                  : counts.total
                ).toLocaleString()
              : "–"}
          </p>
          {failed && (
            <Text as="p" variant="bodySm" tone="critical">
              Couldn’t count
            </Text>
          )}
        </div>
      ))}
    </div>
  );
}
