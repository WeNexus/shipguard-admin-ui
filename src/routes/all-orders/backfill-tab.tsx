import { useCallback, useEffect, useState } from "react";
import {
  Modal,
  SBadge,
  SBanner,
  SButton,
  SHeading,
  SParagraph,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  SText,
} from "../../components/ui";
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
import { NoRows, TableFooter } from "./parts";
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
        <SBanner
          tone="warning"
          heading="Backfills are switched off on this server"
        >
          <p>
            Set ORDER_BACKFILL_ENABLED=true and restart the backend. Queued
            backfills wait until then.
          </p>
        </SBanner>
      )}
      {data?.paused && (
        <SBanner
          tone="warning"
          heading={
            data.bulkExportsOff
              ? "All backfills are paused: Shopify bulk queries are off"
              : "All backfills are paused"
          }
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
          <SButton
            slot="secondary-actions"
            onClick={() => ask({ action: "resume" })}
          >
            Resume all
          </SButton>
        </SBanner>
      )}
      {error && (
        <SBanner tone="critical" heading="Couldn’t load the backfills">
          <p>{error}</p>
        </SBanner>
      )}

      {storesError && (
        <SBanner
          tone="critical"
          heading="Couldn’t load the stores, so no backfill can be started"
        >
          <p>{storesError}</p>
          <SButton
            slot="secondary-actions"
            onClick={() => setStoresTry((n) => n + 1)}
          >
            Try again
          </SButton>
        </SBanner>
      )}

      <StartBackfill
        stores={stores}
        disabled={!data?.enabled}
        onStarted={refresh}
      />

      <div className="ao-card ao-table-card">
        <div className="ao-jobs-header">
          <div className="flex flex-wrap items-center gap-3">
            <SHeading>Backfill jobs</SHeading>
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
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {data && !data.paused && (
              <SButton onClick={() => ask({ action: "pause" })}>
                Pause all
              </SButton>
            )}
            <SButton
              variant="tertiary"
              icon="refresh"
              accessibilityLabel="Refresh"
              onClick={refresh}
            />
          </div>
        </div>
        <div
          className={`ao-table-body ${loading ? "ao-table-body--loading" : ""}`}
        >
          <STable loading={loading}>
            <STableHeaderRow>
              <STableHeader listSlot="primary">Store</STableHeader>
              <STableHeader listSlot="labeled">Status</STableHeader>
              <STableHeader listSlot="labeled">Range</STableHeader>
              <STableHeader listSlot="labeled" format="numeric">
                Imported
              </STableHeader>
              <STableHeader listSlot="labeled" format="numeric">
                Attempts
              </STableHeader>
              <STableHeader listSlot="labeled">Requested by</STableHeader>
              <STableHeader listSlot="labeled">Created</STableHeader>
              <STableHeader listSlot="labeled">Started</STableHeader>
              <STableHeader listSlot="labeled">Finished</STableHeader>
              <STableHeader listSlot="labeled">Error</STableHeader>
              <STableHeader listSlot="labeled">Actions</STableHeader>
            </STableHeaderRow>
            <STableBody>
              {rows.map((job) => (
                <JobRow
                  key={job.id}
                  job={job}
                  canRetry={data?.enabled ?? false}
                  onAsk={ask}
                  onShowError={() => setShownError(job)}
                />
              ))}
            </STableBody>
          </STable>
          {!loading && rows.length === 0 && <NoRows title="No jobs found" />}
        </div>
        <TableFooter
          page={page}
          pageSize={PAGE_SIZE}
          shown={rows.length}
          total={data?.total ?? 0}
          noun="jobs"
          onPage={(next) =>
            update({ page: next > 1 ? String(next) : null }, { keepPage: true })
          }
        />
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
          <div className="flex flex-col gap-3">
            {actionError && <SBanner tone="critical">{actionError}</SBanner>}
            <SParagraph>{copy.body}</SParagraph>
          </div>
        </Modal>
      )}
      {shownError && (
        <Modal
          open
          title={`Error: ${domainOf(shownError)}`}
          onClose={() => setShownError(null)}
        >
          <p className="[overflow-wrap:anywhere]">{shownError.error}</p>
        </Modal>
      )}
    </>
  );
}

function JobRow({
  job,
  canRetry,
  onAsk,
  onShowError,
}: {
  job: BackfillJob;
  canRetry: boolean;
  onAsk: (confirm: Confirm) => void;
  onShowError: () => void;
}) {
  const { label, tone } = BACKFILL_STATUS[job.status];
  const note = stepNote(job);
  return (
    <STableRow>
      <STableCell>
        <SText fontWeight="semibold">{domainOf(job)}</SText>
      </STableCell>
      <STableCell>
        <div className="ao-status">
          <SBadge tone={tone}>{label}</SBadge>
          {note && <p className="ao-status__note">{note}</p>}
        </div>
      </STableCell>
      <STableCell>
        <div>{RANGE_LABELS[job.range] ?? "—"}</div>
        {job.since && (
          <SText color="subdued">
            {`Since ${formatDate(job.since, false)}`}
          </SText>
        )}
      </STableCell>
      <STableCell>
        <div>
          {job.orders_imported.toLocaleString()}
          {/* Shopify counts all orders, so with a start date the two don't compare. */}
          {isActive(job) && job.expected_orders !== null && !job.since
            ? ` of ${job.expected_orders.toLocaleString()}`
            : ""}
        </div>
        {job.skipped_orders > 0 && (
          <div className="text-pui-text-critical">
            {`${job.skipped_orders.toLocaleString()} skipped`}
          </div>
        )}
        {job.orphan_lines > 0 && (
          <div className="text-pui-text-critical">
            {`${job.orphan_lines.toLocaleString()} ${job.orphan_lines === 1 ? "line" : "lines"} not saved`}
          </div>
        )}
      </STableCell>
      <STableCell>{job.attempts}</STableCell>
      <STableCell>{job.requested_by}</STableCell>
      <STableCell>{formatDate(job.created_at)}</STableCell>
      <STableCell>{formatDate(job.started_at)}</STableCell>
      <STableCell>{formatDate(job.finished_at)}</STableCell>
      <STableCell>
        {job.error ? (
          <button type="button" className="ao-error" onClick={onShowError}>
            {job.error}
          </button>
        ) : (
          "—"
        )}
      </STableCell>
      <STableCell>
        {isActive(job) && (
          <SButton onClick={() => onAsk({ action: "cancel", job })}>
            Cancel
          </SButton>
        )}
        {(job.status === "FAILED" || job.status === "CANCELLED") && (
          <SButton
            disabled={!canRetry}
            onClick={() => onAsk({ action: "retry", job })}
          >
            Retry
          </SButton>
        )}
      </STableCell>
    </STableRow>
  );
}
