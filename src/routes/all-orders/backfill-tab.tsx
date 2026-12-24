import {
  Badge,
  Banner,
  BlockStack,
  Button,
  Card,
  EmptySearchResult,
  IndexTable,
  InlineStack,
  Modal,
  Text,
} from "@shopify/polaris";
import { RefreshIcon } from "@shopify/polaris-icons";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../../lib/api-client";
import {
  BACKFILL_STATUS,
  errorText,
  formatDate,
  isActive,
  lastPage,
  RANGE_LABELS,
  stepNote,
} from "./labels";
import type { TabProps } from "./orders-tab";
import { TableFooter } from "./parts";
import StartBackfill from "./start-backfill";
import type {
  BackfillJob,
  BackfillPage,
  BackfillStatus,
  PickerStore,
} from "./type";

const PAGE_SIZE = 20;
const REFRESH_MS = 15_000;
const STATUSES = Object.keys(BACKFILL_STATUS) as BackfillStatus[];

type Confirm =
  | { action: "pause" | "resume" }
  | { action: "retry" | "cancel"; job: BackfillJob };

const domainOf = (job: BackfillJob) => job.store?.domain ?? job.store_id;

function confirmText(confirm: Confirm) {
  switch (confirm.action) {
    case "pause":
      return {
        title: "Pause all backfills?",
        body: "Every backfill stops within a minute and keeps its position. Files that Shopify already prepared expire after 7 days; a backfill paused longer than that starts its current step again.",
        button: "Pause all",
        path: "pause",
      };
    case "resume":
      return {
        title: "Resume all backfills?",
        body: "Every backfill continues from where it stopped.",
        button: "Resume all",
        path: "resume",
      };
    case "retry":
      return {
        title: `Retry ${domainOf(confirm.job)}?`,
        body: "A new backfill starts from the beginning. Existing orders are updated, not duplicated.",
        button: "Retry",
        path: `${confirm.job.id}/retry`,
      };
    case "cancel":
      return {
        title: `Cancel ${domainOf(confirm.job)}?`,
        body: "Orders saved so far stay. A cancelled backfill can't continue; a retry starts from the beginning.",
        button: "Cancel backfill",
        path: `${confirm.job.id}/cancel`,
      };
  }
}

export default function BackfillTab({ params, update }: TabProps) {
  const status = params.get("status") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [stores, setStores] = useState<PickerStore[]>([]);
  const [data, setData] = useState<BackfillPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [working, setWorking] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [shownError, setShownError] = useState<BackfillJob | null>(null);

  const [storesError, setStoresError] = useState<string | null>(null);
  const [storesTry, setStoresTry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStoresError(null);
    apiFetch<PickerStore[]>("admin/all-orders/stores", {
      signal: controller.signal,
    })
      .then((list) => !controller.signal.aborted && setStores(list))
      .catch(
        (e: unknown) =>
          !controller.signal.aborted && setStoresError(errorText(e)),
      );
    return () => controller.abort();
  }, [storesTry]);

  const load = useCallback(
    async (signal: AbortSignal, background: boolean) => {
      if (!background) setLoading(true);
      try {
        const result = await apiFetch<BackfillPage>(
          "admin/all-orders/backfill",
          {
            signal,
            background,
            query: { status: status || undefined, page, limit: PAGE_SIZE },
          },
        );
        if (signal.aborted) return;
        setError(null);
        const last = lastPage(result.total, PAGE_SIZE);
        if (page > last) {
          update({ page: last > 1 ? String(last) : null }, { keepPage: true });
          return;
        }
        setData(result);
      } catch (e: unknown) {
        if (signal.aborted) return;
        setError(errorText(e));
      }
      setLoading(false);
    },
    [status, page, update],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, false);
    return () => controller.abort();
  }, [load, revision]);

  const active = data?.active ?? 0;
  useEffect(() => {
    if (active === 0) return;
    const controller = new AbortController();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load(controller.signal, true);
    }, REFRESH_MS);
    return () => {
      window.clearInterval(timer);
      controller.abort();
    };
  }, [active, load]);

  const refresh = () => setRevision((n) => n + 1);
  const ask = (next: Confirm) => {
    setActionError(null);
    setConfirm(next);
  };
  const run = async () => {
    if (!confirm) return;
    setWorking(true);
    try {
      await apiFetch(`admin/all-orders/backfill/${confirmText(confirm).path}`, {
        method: "POST",
      });
      setConfirm(null);
      refresh();
    } catch (e: unknown) {
      setActionError(errorText(e));
    } finally {
      setWorking(false);
    }
  };

  const rows = data?.items ?? [];
  const copy = confirm && confirmText(confirm);

  return (
    <>
      {data && !data.enabled && (
        <Banner
          tone="warning"
          title="Backfills are switched off on this server"
        >
          <p>
            Set ORDER_BACKFILL_ENABLED=true and restart the backend. Queued
            backfills wait until then.
          </p>
        </Banner>
      )}
      {data?.paused && (
        <Banner
          tone="warning"
          title={
            data.bulkExportsOff
              ? "All backfills are paused: Shopify bulk queries are off"
              : "All backfills are paused"
          }
          action={{
            content: "Resume all",
            onAction: () => ask({ action: "resume" }),
          }}
        >
          {data.bulkExportsOff ? (
            <p>
              Shopify refused to start an export. In the Shopify Dev Dashboard,
              open the app’s Settings, then Access requests, and enable bulk
              queries. Then resume here. Waiting stores stay in line. If it
              pauses again for the same store, cancel that store’s backfill.
            </p>
          ) : (
            <p>New backfills can be queued. They start after you resume.</p>
          )}
        </Banner>
      )}
      {error && (
        <Banner tone="critical" title="Couldn’t load the backfills">
          <p>{error}</p>
        </Banner>
      )}

      {storesError && (
        <Banner
          tone="critical"
          title="Couldn’t load the stores, so no backfill can be started"
          action={{
            content: "Try again",
            onAction: () => setStoresTry((n) => n + 1),
          }}
        >
          <p>{storesError}</p>
        </Banner>
      )}

      <StartBackfill
        stores={stores}
        disabled={!data?.enabled}
        onStarted={refresh}
      />

      <div className="ao-table-card">
        <Card padding="0">
          <div className="ao-jobs-header">
            <InlineStack gap="300" blockAlign="center">
              <Text as="h2" variant="headingSm">
                Backfill jobs
              </Text>
              <div className="ao-filter__tabs" role="group" aria-label="Status">
                {["", ...STATUSES].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={status === value}
                    className={`ao-filter__tab ${status === value ? "ao-filter__tab--active" : ""}`}
                    onClick={() => update({ status: value || null })}
                  >
                    {value
                      ? BACKFILL_STATUS[value as BackfillStatus].label
                      : "All"}
                  </button>
                ))}
              </div>
            </InlineStack>
            <InlineStack gap="200" blockAlign="center" wrap={false}>
              {data && !data.paused && (
                <Button size="slim" onClick={() => ask({ action: "pause" })}>
                  Pause all
                </Button>
              )}
              <Button
                variant="tertiary"
                icon={RefreshIcon}
                accessibilityLabel="Refresh"
                onClick={refresh}
              />
            </InlineStack>
          </div>
          <div className="ao-table-body">
            <IndexTable
              resourceName={{ singular: "job", plural: "jobs" }}
              itemCount={rows.length}
              loading={loading}
              selectable={false}
              headings={[
                { title: "Store" },
                { title: "Status" },
                { title: "Range" },
                { title: "Imported", alignment: "end" },
                { title: "Attempts", alignment: "end" },
                { title: "Requested by" },
                { title: "Created" },
                { title: "Started" },
                { title: "Finished" },
                { title: "Error" },
                { title: "Actions" },
              ]}
              emptyState={
                <EmptySearchResult
                  title="No jobs found"
                  description="Try changing the filters or search term"
                  withIllustration
                />
              }
            >
              {rows.map((job, index) => (
                <JobRow
                  key={job.id}
                  job={job}
                  index={index}
                  canRetry={data?.enabled ?? false}
                  onAsk={ask}
                  onShowError={() => setShownError(job)}
                />
              ))}
            </IndexTable>
          </div>
          <TableFooter
            page={page}
            pageSize={PAGE_SIZE}
            shown={rows.length}
            total={data?.total ?? 0}
            noun="jobs"
            onPage={(next) =>
              update(
                { page: next > 1 ? String(next) : null },
                { keepPage: true },
              )
            }
          />
        </Card>
      </div>

      {confirm && copy && (
        <Modal
          open
          title={copy.title}
          onClose={() => !working && setConfirm(null)}
          primaryAction={{
            content: copy.button,
            destructive: confirm.action === "cancel",
            loading: working,
            onAction: () => void run(),
          }}
          secondaryActions={[
            {
              content: "Go back",
              disabled: working,
              onAction: () => setConfirm(null),
            },
          ]}
        >
          <Modal.Section>
            <BlockStack gap="300">
              {actionError && (
                <Banner tone="critical">
                  <p>{actionError}</p>
                </Banner>
              )}
              <Text as="p">{copy.body}</Text>
            </BlockStack>
          </Modal.Section>
        </Modal>
      )}
      {shownError && (
        <Modal
          open
          title={`Error: ${domainOf(shownError)}`}
          onClose={() => setShownError(null)}
        >
          <Modal.Section>
            <Text as="p" breakWord>
              {shownError.error}
            </Text>
          </Modal.Section>
        </Modal>
      )}
    </>
  );
}

function JobRow({
  job,
  index,
  canRetry,
  onAsk,
  onShowError,
}: {
  job: BackfillJob;
  index: number;
  canRetry: boolean;
  onAsk: (confirm: Confirm) => void;
  onShowError: () => void;
}) {
  const { label, tone } = BACKFILL_STATUS[job.status];
  const note = stepNote(job);
  return (
    <IndexTable.Row id={job.id} position={index}>
      <IndexTable.Cell>
        <Text as="span" fontWeight="semibold">
          {domainOf(job)}
        </Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <div className="ao-status">
          <Badge tone={tone}>{label}</Badge>
          {note && <p className="ao-status__note">{note}</p>}
        </div>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text as="p">{RANGE_LABELS[job.range] ?? "—"}</Text>
        {job.since && (
          <Text as="p" tone="subdued" variant="bodySm">
            {`Since ${formatDate(job.since, false)}`}
          </Text>
        )}
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text as="p" alignment="end" numeric>
          {job.orders_imported.toLocaleString()}
          {/* Shopify counts all orders, so with a start date the two don't compare. */}
          {isActive(job) && job.expected_orders !== null && !job.since
            ? ` of ${job.expected_orders.toLocaleString()}`
            : ""}
        </Text>
        {job.skipped_orders > 0 && (
          <Text as="p" alignment="end" tone="critical" variant="bodySm">
            {`${job.skipped_orders.toLocaleString()} skipped`}
          </Text>
        )}
        {job.orphan_lines > 0 && (
          <Text as="p" alignment="end" tone="critical" variant="bodySm">
            {`${job.orphan_lines.toLocaleString()} ${job.orphan_lines === 1 ? "line" : "lines"} not saved`}
          </Text>
        )}
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text as="p" alignment="end" numeric>
          {job.attempts}
        </Text>
      </IndexTable.Cell>
      <IndexTable.Cell>{job.requested_by}</IndexTable.Cell>
      <IndexTable.Cell>{formatDate(job.created_at)}</IndexTable.Cell>
      <IndexTable.Cell>{formatDate(job.started_at)}</IndexTable.Cell>
      <IndexTable.Cell>{formatDate(job.finished_at)}</IndexTable.Cell>
      <IndexTable.Cell>
        {job.error ? (
          <button type="button" className="ao-error" onClick={onShowError}>
            {job.error}
          </button>
        ) : (
          "—"
        )}
      </IndexTable.Cell>
      <IndexTable.Cell>
        {isActive(job) && (
          <Button size="slim" onClick={() => onAsk({ action: "cancel", job })}>
            Cancel
          </Button>
        )}
        {(job.status === "FAILED" || job.status === "CANCELLED") && (
          <Button
            size="slim"
            disabled={!canRetry}
            onClick={() => onAsk({ action: "retry", job })}
          >
            Retry
          </Button>
        )}
      </IndexTable.Cell>
    </IndexTable.Row>
  );
}
