import { useEffect, useState } from "react";
import {
  Modal,
  SBadge,
  SBanner,
  SParagraph,
  SSpinner,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
} from "../../components/ui";
import { ApiError, apiFetch } from "../../lib/api-client";
import ResultView from "../gql/result-view";
import { formatDate } from "./labels";
import {
  storeName,
  type InstalledStore,
  type RecentOrders,
} from "./stores-type";

interface Props {
  store: InstalledStore;
  onClose: () => void;
  onSwitch: () => void;
}

function summaryText(summary: NonNullable<RecentOrders["summary"]>) {
  const { skippedOrders, shippedOrders, trackedOrders, newestTrackedAt } =
    summary;
  const checked = skippedOrders + shippedOrders;
  if (checked === 0) return "This store has no shipped orders to check.";
  if (trackedOrders === 0)
    return `No tracking number in the latest ${checked} shipped orders, so there is nothing to track for this store.`;
  if (skippedOrders === 0)
    return `${trackedOrders} of the latest ${shippedOrders} shipped orders have a tracking number.`;
  return `No tracking number in the latest ${skippedOrders} shipped orders. Found ${trackedOrders} in the ${shippedOrders} before that, the newest from ${formatDate(newestTrackedAt, false)}.`;
}

/** A store's latest tracked shipments from Shopify: a count per carrier, then the response. */
export default function RecentOrdersDialog({
  store,
  onClose,
  onSwitch,
}: Props) {
  const [data, setData] = useState<RecentOrders | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<RecentOrders>(
      `admin/tracking/installed-stores/${encodeURIComponent(store.storeId)}/recent-orders`,
      { signal: controller.signal },
    )
      .then((d) => !controller.signal.aborted && setData(d))
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          e instanceof ApiError ? e.message : "The orders could not be loaded.",
        );
      });
    return () => controller.abort();
  }, [store.storeId]);

  const summary = data?.summary;
  return (
    <Modal
      open
      size="large-100"
      title={`Latest shipped orders: ${storeName(store)}`}
      onClose={onClose}
      primaryAction={{
        content: store.trackingOn ? "Turn off tracking" : "Turn on tracking",
        disabled: !store.trackingOn && !store.planActive,
        onAction: onSwitch,
      }}
      secondaryActions={[{ content: "Close", onAction: onClose }]}
    >
      <div className="flex flex-col gap-4">
        {!store.trackingOn && !store.planActive && (
          <SBanner tone="warning">
            This store has no active paid plan, so tracking can’t be turned on.
          </SBanner>
        )}
        {error && (
          <SBanner tone="critical" heading="Couldn’t load the orders">
            {error}
          </SBanner>
        )}
        {!data && !error && (
          <div className="flex justify-center py-10">
            <SSpinner size="large" accessibilityLabel="Loading orders" />
          </div>
        )}
        {summary && (
          <>
            <SParagraph>{summaryText(summary)}</SParagraph>
            {summary.carriers.length > 0 && (
              <STable>
                <STableHeaderRow>
                  <STableHeader listSlot="primary">Carrier</STableHeader>
                  <STableHeader listSlot="labeled" format="numeric">
                    Shipments
                  </STableHeader>
                  <STableHeader listSlot="labeled" format="numeric">
                    With carrier scans
                  </STableHeader>
                  <STableHeader listSlot="labeled">
                    Tracked by Shopify
                  </STableHeader>
                </STableHeaderRow>
                <STableBody>
                  {summary.carriers.map((c) => (
                    <STableRow key={c.company ?? ""}>
                      <STableCell>
                        {c.company ?? "No carrier name"}
                      </STableCell>
                      <STableCell>{c.shipments}</STableCell>
                      <STableCell>{c.withScans}</STableCell>
                      <STableCell>
                        <SBadge tone={c.shopifyTracked ? "success" : undefined}>
                          {c.shopifyTracked ? "Yes, free" : "No"}
                        </SBadge>
                      </STableCell>
                    </STableRow>
                  ))}
                </STableBody>
              </STable>
            )}
          </>
        )}
        {/* With nothing tracked the line above says it all; a failed read still shows its error. */}
        {data && (!data.result.ok || summary?.trackedOrders !== 0) && (
          <div>
            <ResultView result={data.result} />
          </div>
        )}
      </div>
    </Modal>
  );
}
