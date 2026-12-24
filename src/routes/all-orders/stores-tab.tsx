import {
  Badge,
  Banner,
  BlockStack,
  Button,
  Card,
  EmptySearchResult,
  Icon,
  IndexTable,
  InlineStack,
  Modal,
  Text,
  TextField,
} from "@shopify/polaris";
import { SearchIcon } from "@shopify/polaris-icons";
import { useCallback, useEffect, useState } from "react";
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
import { CopyButton, TableFooter } from "./parts";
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
  const { access, check } = useAccessCheck();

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
        <Banner
          tone="warning"
          title="Backfills are switched off on this server"
        >
          <p>Set ORDER_BACKFILL_ENABLED=true and restart the backend.</p>
        </Banner>
      )}
      {error && (
        <Banner tone="critical" title="Couldn’t load the stores">
          <p>{error}</p>
        </Banner>
      )}
      <div className="ao-table-card">
        <Card padding="0">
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
                  label="Search stores"
                  labelHidden
                  prefix={<Icon source={SearchIcon} tone="subdued" />}
                  placeholder="Search stores"
                  value={search}
                  onChange={setSearch}
                  maxLength={200}
                  autoComplete="off"
                  clearButton
                  onClearButtonClick={() => setSearch("")}
                />
              </div>
            </div>
          </div>
          <div className="ao-table-body">
            <IndexTable
              resourceName={{ singular: "store", plural: "stores" }}
              itemCount={rows.length}
              loading={loading}
              selectable={false}
              headings={[
                { title: "Store" },
                { title: "Backfilled" },
                { title: "Orders imported", alignment: "end" },
                { title: "Latest backfill" },
                { title: "Actions" },
              ]}
              emptyState={
                <EmptySearchResult
                  title="No stores found"
                  description="Try changing the filters or search term"
                  withIllustration
                />
              }
            >
              {rows.map((store, index) => (
                <StoreRow
                  key={store.id}
                  store={store}
                  index={index}
                  enabled={data?.enabled ?? false}
                  onStart={() => {
                    setAsking(store);
                    void check([store.id], undefined);
                  }}
                />
              ))}
            </IndexTable>
          </div>
          <TableFooter
            page={page}
            pageSize={PAGE_SIZE}
            shown={rows.length}
            total={data?.total ?? 0}
            noun="stores"
            onPage={setPage}
          />
        </Card>
      </div>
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
  index,
  enabled,
  onStart,
}: {
  store: BackfillStore;
  index: number;
  enabled: boolean;
  onStart: () => void;
}) {
  const { completed, latest } = store;
  const active = latest !== null && isActive(latest);
  const partial = completed && partialNote(completed);
  const step = latest && stepNote(latest);
  return (
    <IndexTable.Row id={store.id} position={index}>
      <IndexTable.Cell>
        <Text as="p" fontWeight="semibold">
          {storeLabel(store)}
        </Text>
        <InlineStack gap="150" blockAlign="center" wrap={false}>
          <Text as="span" tone="subdued" variant="bodySm">
            {store.domain}
          </Text>
          <CopyButton value={store.domain} label="domain" />
        </InlineStack>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <div className="ao-status">
          <Badge tone={completed ? "success" : undefined}>
            {completed ? "Yes" : "No"}
          </Badge>
          {completed && (
            <p className="ao-status__note">
              {formatDate(completed.finished_at)}
              {partial && ` (${partial})`}
            </p>
          )}
        </div>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Text as="p" alignment="end" numeric>
          {completed ? completed.orders_imported.toLocaleString() : "—"}
        </Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        {latest ? (
          <div className="ao-status">
            <Badge tone={BACKFILL_STATUS[latest.status].tone}>
              {BACKFILL_STATUS[latest.status].label}
            </Badge>
            {step && <p className="ao-status__note">{step}</p>}
          </div>
        ) : (
          "—"
        )}
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Button size="slim" disabled={!enabled || active} onClick={onStart}>
          {completed ? "Run again" : "Start backfill"}
        </Button>
      </IndexTable.Cell>
    </IndexTable.Row>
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
      <Modal.Section>
        <BlockStack gap="300">
          {error && (
            <Banner tone="critical" title="Nothing was started">
              <p>{error}</p>
            </Banner>
          )}
          <AccessWarning access={access} stores={[]} total={1} />
          <Text as="p">
            All orders Shopify lets us read are copied, customer details
            included.
            {store.completed &&
              " Orders we already have are updated, not duplicated."}
          </Text>
        </BlockStack>
      </Modal.Section>
    </Modal>
  );
}
