import { useCallback, useEffect, useState } from "react";
import {
  Modal,
  SBadge,
  SBanner,
  SButton,
  SParagraph,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  SText,
  TextField,
} from "../../components/ui";
import { apiFetch } from "../../lib/api-client";
import AccessWarning from "./access-warning";
import {
  BACKFILL_STATUS,
  errorText,
  formatDate,
  isActive,
  lastPage,
  reasonText,
  stepNote,
  storeLabel,
} from "./labels";
import { CopyButton, NoRows, TableFooter } from "./parts";
import StoreDetailDialog from "./store-detail";
import type {
  BackfillJob,
  BackfillStore,
  BackfillStorePage,
  StartResult,
} from "./type";
import { isLimited, useAccessCheck } from "./use-access-check";

const PAGE_SIZE = 25;
const REFRESH_MS = 15_000;
const FILTERS = [
  { value: "", label: "All" },
  { value: "yes", label: "Backfilled" },
  { value: "no", label: "Not backfilled" },
];

/** Installed stores, whether their history is imported, and a button to import it. */
export default function StoresTab() {
  const [backfilled, setBackfilled] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(""); // `search`, once typing has stopped
  const [page, setPage] = useState(1);
  const [data, setData] = useState<BackfillStorePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [asking, setAsking] = useState<BackfillStore | null>(null);
  const [viewing, setViewing] = useState<BackfillStore | null>(null);
  const { access, check } = useAccessCheck();

  const ask = (store: BackfillStore) => {
    setAsking(store);
    void check([store.id], undefined);
  };

  useEffect(() => {
    if (search.trim() === query) return;
    const timer = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [search, query]);

  const load = useCallback(
    async (signal: AbortSignal, background: boolean) => {
      if (!background) setLoading(true);
      try {
        const result = await apiFetch<BackfillStorePage>(
          "admin/all-orders/backfill-stores",
          {
            signal,
            background,
            query: {
              search: query || undefined,
              backfilled: backfilled || undefined,
              page,
              limit: PAGE_SIZE,
            },
          },
        );
        if (signal.aborted) return;
        setError(null);
        const last = lastPage(result.total, PAGE_SIZE);
        if (page > last) {
          setPage(last); // stores left this filter meanwhile
          return;
        }
        setData(result);
      } catch (e: unknown) {
        if (signal.aborted) return;
        if (!background) setData(null); // old rows under new filters would mislead
        setError(errorText(e));
      }
      setLoading(false);
    },
    [query, backfilled, page],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, false);
    return () => controller.abort();
  }, [load, revision]);

  const rows = data?.items ?? [];
  const anyActive = rows.some(({ latest }) => latest && isActive(latest));
  useEffect(() => {
    if (!anyActive) return;
    const controller = new AbortController();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load(controller.signal, true);
    }, REFRESH_MS);
    return () => {
      window.clearInterval(timer);
      controller.abort();
    };
  }, [anyActive, load]);

  return (
    <>
      {data && !data.enabled && (
        <SBanner
          tone="warning"
          heading="Backfills are switched off on this server"
        >
          <p>Set ORDER_BACKFILL_ENABLED=true and restart the backend.</p>
        </SBanner>
      )}
      {error && (
        <SBanner tone="critical" heading="Couldn’t load the stores">
          <p>{error}</p>
        </SBanner>
      )}
      <div className="ao-card ao-table-card">
        <div className="ao-filter">
          <div className="ao-filter__tabs" role="group" aria-label="Backfill">
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={backfilled === value}
                className={`ao-filter__tab ${backfilled === value ? "ao-filter__tab--active" : ""}`}
                onClick={() => {
                  setBackfilled(value);
                  setPage(1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="ao-filter__right">
            <div className="ao-filter__search">
              <TextField
                type="search"
                label="Search stores"
                labelHidden
                placeholder="Search stores"
                value={search}
                onValueChange={setSearch}
                maxLength={200}
                autoComplete="off"
              />
            </div>
          </div>
        </div>
        <div
          className={`ao-table-body ${loading ? "ao-table-body--loading" : ""}`}
        >
          <STable loading={loading}>
            <STableHeaderRow>
              <STableHeader listSlot="primary">Store</STableHeader>
              <STableHeader listSlot="labeled">Backfilled</STableHeader>
              <STableHeader listSlot="labeled" format="numeric">
                Orders imported
              </STableHeader>
              <STableHeader listSlot="labeled">Latest backfill</STableHeader>
              <STableHeader listSlot="labeled">Actions</STableHeader>
            </STableHeaderRow>
            <STableBody>
              {rows.map((store) => (
                <StoreRow
                  key={store.id}
                  store={store}
                  enabled={data?.enabled ?? false}
                  onStart={() => ask(store)}
                  onDetails={() => setViewing(store)}
                />
              ))}
            </STableBody>
          </STable>
          {!loading && rows.length === 0 && <NoRows title="No stores found" />}
        </div>
        <TableFooter
          page={page}
          pageSize={PAGE_SIZE}
          shown={rows.length}
          total={data?.total ?? 0}
          noun="stores"
          onPage={setPage}
        />
      </div>
      {viewing && (
        <StoreDetailDialog
          store={viewing}
          enabled={data?.enabled ?? false}
          onClose={() => setViewing(null)}
          onStart={() => {
            setViewing(null);
            ask(viewing);
          }}
        />
      )}
      {asking && (
        <StartDialog
          store={asking}
          access={access}
          onClose={() => setAsking(null)}
          onStarted={() => {
            setAsking(null);
            setRevision((n) => n + 1);
          }}
        />
      )}
    </>
  );
}

/** A partial import is a "Yes" too, so say what is missing. */
function partialNote(job: BackfillJob): string | null {
  const notes = [
    job.range === "LAST_60_DAYS" && "last 60 days only",
    job.since && `since ${formatDate(job.since, false)}`,
  ].filter(Boolean);
  return notes.length > 0 ? notes.join(", ") : null;
}

function StoreRow({
  store,
  enabled,
  onStart,
  onDetails,
}: {
  store: BackfillStore;
  enabled: boolean;
  onStart: () => void;
  onDetails: () => void;
}) {
  const { completed, latest } = store;
  const active = latest !== null && isActive(latest);
  const partial = completed && partialNote(completed);
  const step = latest && stepNote(latest);
  return (
    <STableRow>
      <STableCell>
        <SText fontWeight="semibold">{storeLabel(store)}</SText>
        <div className="flex items-center gap-1.5">
          <SText color="subdued">{store.domain}</SText>
          <CopyButton value={store.domain} label="domain" />
        </div>
      </STableCell>
      <STableCell>
        <div className="ao-status">
          <SBadge tone={completed ? "success" : undefined}>
            {completed ? "Yes" : "No"}
          </SBadge>
          {completed && (
            <p className="ao-status__note">
              {formatDate(completed.finished_at)}
              {partial && ` (${partial})`}
            </p>
          )}
        </div>
      </STableCell>
      <STableCell>
        {completed ? completed.orders_imported.toLocaleString() : "—"}
      </STableCell>
      <STableCell>
        {latest ? (
          <div className="ao-status">
            <SBadge tone={BACKFILL_STATUS[latest.status].tone}>
              {BACKFILL_STATUS[latest.status].label}
            </SBadge>
            {step && <p className="ao-status__note">{step}</p>}
          </div>
        ) : (
          "—"
        )}
      </STableCell>
      <STableCell>
        <div className="flex items-center gap-2">
          <SButton disabled={!enabled || active} onClick={onStart}>
            {completed ? "Run again" : "Start backfill"}
          </SButton>
          <SButton onClick={onDetails}>Details</SButton>
        </div>
      </STableCell>
    </STableRow>
  );
}

function StartDialog({
  store,
  access,
  onClose,
  onStarted,
}: {
  store: BackfillStore;
  access: ReturnType<typeof useAccessCheck>["access"];
  onClose: () => void;
  onStarted: () => void;
}) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const limited = isLimited(access);

  const start = async () => {
    setWorking(true);
    setError(null);
    try {
      const { created, skipped } = await apiFetch<StartResult>(
        "admin/all-orders/backfill",
        {
          method: "POST",
          body: {
            storeIds: [store.id],
            includeCompleted: store.completed !== null,
          },
        },
      );
      if (created.length > 0) {
        onStarted();
        return;
      }
      setError(reasonText(skipped[0]?.reason ?? "Nothing was started"));
    } catch (e: unknown) {
      setError(errorText(e));
    }
    setWorking(false);
  };

  return (
    <Modal
      open
      title={`Start a backfill for ${storeLabel(store)}?`}
      onClose={() => !working && onClose()}
      primaryAction={{
        content: limited ? "Yes, import 60 days" : "Start backfill",
        loading: working,
        disabled: access === "checking",
        onAction: () => void start(),
      }}
      secondaryActions={[
        {
          content: limited ? "No" : "Cancel",
          disabled: working,
          onAction: onClose,
        },
      ]}
    >
      <div className="flex flex-col gap-3">
        {error && (
          <SBanner tone="critical" heading="Nothing was started">
            <p>{error}</p>
          </SBanner>
        )}
        <AccessWarning access={access} stores={[]} total={1} />
        <SParagraph>
          All orders Shopify lets us read are copied, customer details included.
          {store.completed &&
            " Orders we already have are updated, not duplicated."}
        </SParagraph>
      </div>
    </Modal>
  );
}
