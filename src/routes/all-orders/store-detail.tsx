import { useEffect, useState } from "react";
import {
  Modal,
  SBadge,
  SBanner,
  SHeading,
  SText,
  SkeletonText,
} from "../../components/ui";
import { apiFetch } from "../../lib/api-client";
import {
  BACKFILL_STATUS,
  errorText,
  formatDate,
  isActive,
  RANGE_LABELS,
  reasonText,
  stepNote,
  storeLabel,
} from "./labels";
import type { BackfillJob, BackfillStore, BackfillStoreDetail } from "./type";

/** Measured on real stores: what one order takes in our database. */
const KB_PER_ORDER = 20;

interface Props {
  store: BackfillStore;
  /** False when backfills are switched off on the server. */
  enabled: boolean;
  onClose: () => void;
  onStart: () => void;
}

/** What Shopify has, what we have, and earlier backfills, to decide before starting one. */
export default function StoreDetailDialog({
  store,
  enabled,
  onClose,
  onStart,
}: Props) {
  const [detail, setDetail] = useState<BackfillStoreDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<BackfillStoreDetail>(
      `admin/all-orders/backfill-stores/${encodeURIComponent(store.id)}`,
      { signal: controller.signal },
    )
      .then((result) => !controller.signal.aborted && setDetail(result))
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(errorText(e));
      });
    return () => controller.abort();
  }, [store.id]);

  const latest = detail?.history[0] ?? store.latest;
  return (
    <Modal
      open
      size="large"
      title={storeLabel(store)}
      onClose={onClose}
      primaryAction={{
        content: store.completed ? "Run again" : "Start backfill",
        disabled: !enabled || (latest !== null && isActive(latest)),
        onAction: onStart,
      }}
      secondaryActions={[{ content: "Close", onAction: onClose }]}
    >
      <div className="flex flex-col gap-4">
        <SText color="subdued">{store.domain}</SText>
        {error && (
          <SBanner tone="critical" heading="Couldn’t load this store">
            <p>{error}</p>
          </SBanner>
        )}
        {!detail && !error && <SkeletonText lines={8} />}
        {detail && <Details detail={detail} />}
      </div>
    </Modal>
  );
}

function Details({ detail }: { detail: BackfillStoreDetail }) {
  const { shopify, savedOrders, history } = detail;
  // With 60-day access the two counts don't cover the same period, so their difference says nothing.
  const missing =
    shopify.allOrders && shopify.orders !== null && savedOrders !== null
      ? Math.max(0, shopify.orders - savedOrders)
      : null;
  return (
    <>
      {shopify.error && (
        <SBanner tone="warning" heading="Shopify didn’t answer everything">
          <p>{reasonText(shopify.error)}</p>
        </SBanner>
      )}
      {shopify.missingScopes.length > 0 && (
        <SBanner tone="critical" heading="A backfill would fail">
          <p>The store has not granted: {shopify.missingScopes.join(", ")}</p>
        </SBanner>
      )}
      <div className="ao-stats ao-stats--three">
        <Stat tone="info" label="Orders in Shopify" value={shopify.orders} />
        <Stat tone="success" label="Saved by us" value={savedOrders} />
        <Stat tone="warning" label="Missing" value={missing} />
      </div>
      <div className="ao-detail__fields">
        <div>
          <SText color="subdued">Can be imported</SText>
          <div>
            <SText>{accessLabel(shopify.allOrders)}</SText>
          </div>
        </div>
        <div>
          <SText color="subdued">Estimated size of all orders</SText>
          <div>
            <SText>
              {shopify.orders === null ? "—" : sizeLabel(shopify.orders)}
            </SText>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <SHeading>Latest backfills</SHeading>
        {history.length === 0 && (
          <SText color="subdued">This store was never backfilled.</SText>
        )}
        {history.map((job) => (
          <HistoryRow key={job.id} job={job} />
        ))}
      </div>
    </>
  );
}

function Stat({
  tone,
  label,
  value,
}: {
  tone: "info" | "success" | "warning";
  label: string;
  value: number | null;
}) {
  return (
    <div className={`ao-stat ao-stat--${tone}`}>
      <SText color="subdued">{label}</SText>
      <p className="ao-stat__value">{value?.toLocaleString() ?? "—"}</p>
    </div>
  );
}

function HistoryRow({ job }: { job: BackfillJob }) {
  const step = stepNote(job);
  const facts = [
    formatDate(job.created_at),
    job.requested_by,
    RANGE_LABELS[job.range],
    job.since && `since ${formatDate(job.since, false)}`,
    job.skipped_orders > 0 && `${job.skipped_orders.toLocaleString()} skipped`,
  ].filter(Boolean);
  return (
    <div className="ao-history">
      <div className="flex items-center justify-between gap-3">
        <SBadge tone={BACKFILL_STATUS[job.status].tone}>
          {BACKFILL_STATUS[job.status].label}
        </SBadge>
        <SText>{`${job.orders_imported.toLocaleString()} orders imported`}</SText>
      </div>
      <SText color="subdued">{facts.join(" · ")}</SText>
      {step && <SText color="subdued">{step}</SText>}
      {job.error && <p className="ao-history__error">{job.error}</p>}
    </div>
  );
}

function accessLabel(allOrders: boolean | null): string {
  if (allOrders === null) return "Unknown";
  return allOrders ? "All orders" : "Only the last 60 days";
}

function sizeLabel(orders: number): string {
  const mb = (orders * KB_PER_ORDER) / 1000;
  if (mb < 1) return "Less than 1 MB";
  return mb < 1000
    ? `About ${Math.round(mb).toLocaleString()} MB`
    : `About ${(mb / 1000).toFixed(1)} GB`;
}
