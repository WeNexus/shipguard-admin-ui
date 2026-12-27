import { useEffect, useState } from "react";
import {
  Modal,
  Page,
  Pagination,
  SBadge,
  SBanner,
  SButton,
  SParagraph,
  SSection,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  SText,
  Select,
  TextField,
} from "../../components/ui";
import { ApiError, apiFetch } from "../../lib/api-client";
import { formatDate } from "./labels";
import RecentOrdersDialog from "./recent-orders-dialog";
import {
  storeName,
  type InstalledStore,
  type InstalledStorePage,
} from "./stores-type";
import TrackingTabs from "./tracking-tabs";

const PAGE_SIZE = 25;
const TRACKING_OPTIONS = [
  { label: "All stores", value: "" },
  { label: "Tracking on", value: "on" },
  { label: "Tracking off", value: "off" },
  { label: "Not set up", value: "none" },
];

/**
 * Every installed store, to decide who joins the tracking beta: look at the store's latest orders,
 * then switch tracking on. Merchants can't do it themselves while their page says "Coming soon".
 *
 * `onlyOn` is the "Tracking on" tab: just the stores already in, to switch them off again.
 */
export default function StoresTab({ onlyOn = false }: { onlyOn?: boolean }) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(""); // `search`, once typing has stopped
  const [tracking, setTracking] = useState(onlyOn ? "on" : "");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<InstalledStorePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<InstalledStore | null>(null);
  const [switching, setSwitching] = useState<InstalledStore | null>(null);

  useEffect(() => {
    if (search.trim() === query) return;
    const timer = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [search, query]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    apiFetch<InstalledStorePage>("admin/tracking/installed-stores", {
      signal: controller.signal,
      query: {
        search: query || undefined,
        tracking: tracking || undefined,
        page,
        limit: PAGE_SIZE,
      },
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setError(null);
        const last = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
        if (page > last) {
          setPage(last); // the last store of this page left the filter
          return;
        }
        setData(result);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setData(null); // old rows under new filters would mislead
        setError(
          e instanceof ApiError ? e.message : "The stores could not be loaded.",
        );
        setLoading(false);
      });
    return () => controller.abort();
  }, [query, tracking, page, revision]);

  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <Page fullWidth>
        <TrackingTabs selected={onlyOn ? "tracking-on" : "stores"} />
        {error && (
          <SBanner tone="critical" heading="Couldn’t load the stores">
            {error}
          </SBanner>
        )}
        <SSection padding="none">
          <div className="flex flex-wrap items-center gap-2 p-3">
            <div className="min-w-56 flex-1">
              <TextField
                label="Search stores"
                labelHidden
                type="search"
                placeholder="Store name or domain"
                value={search}
                onValueChange={setSearch}
                maxLength={200}
                autoComplete="off"
              />
            </div>
            {!onlyOn && (
              <div className="w-56 max-w-full">
                <Select
                  label="Tracking"
                  labelHidden
                  options={TRACKING_OPTIONS}
                  value={tracking}
                  onValueChange={(v) => {
                    setTracking(v);
                    setPage(1);
                  }}
                />
              </div>
            )}
          </div>
          {/* min-h while loading: s-table draws its spinner over the headers when it has no rows. */}
          <div className={loading ? "min-h-60" : undefined}>
            <STable loading={loading}>
              <STableHeaderRow>
                <STableHeader listSlot="primary">Store</STableHeader>
                <STableHeader listSlot="labeled">Paid plan</STableHeader>
                <STableHeader listSlot="inline">Tracking</STableHeader>
                <STableHeader listSlot="labeled" format="numeric">
                  Orders
                </STableHeader>
                <STableHeader listSlot="labeled" format="numeric">
                  Parcels
                </STableHeader>
                <STableHeader listSlot="labeled">Actions</STableHeader>
              </STableHeaderRow>
              <STableBody>
                {rows.map((store) => (
                  <StoreRow
                    key={store.storeId}
                    store={store}
                    onView={() => setViewing(store)}
                    onSwitch={() => setSwitching(store)}
                  />
                ))}
              </STableBody>
            </STable>
          </div>
          {!loading && !error && rows.length === 0 && (
            <div className="flex justify-center py-10">
              <SParagraph color="subdued">
                {onlyOn && !query
                  ? "Tracking isn’t on for any store yet."
                  : "No stores match these filters."}
              </SParagraph>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between pl-4">
            <SText color="subdued">{data ? `${total} stores` : ""}</SText>
            <Pagination
              page={page}
              totalPages={pageCount}
              hasPrevious={page > 1}
              hasNext={page < pageCount}
              onPrevious={() => setPage(page - 1)}
              onNext={() => setPage(page + 1)}
            />
          </div>
        </SSection>
      </Page>

      {viewing && (
        <RecentOrdersDialog
          store={viewing}
          onClose={() => setViewing(null)}
          onSwitch={() => {
            setViewing(null);
            setSwitching(viewing);
          }}
        />
      )}
      {switching && (
        <SwitchDialog
          store={switching}
          onClose={() => setSwitching(null)}
          onDone={() => {
            setSwitching(null);
            setRevision((n) => n + 1);
          }}
        />
      )}
    </>
  );
}

function StoreRow({
  store,
  onView,
  onSwitch,
}: {
  store: InstalledStore;
  onView: () => void;
  onSwitch: () => void;
}) {
  return (
    <STableRow>
      <STableCell>
        <SText fontWeight="semibold">{storeName(store)}</SText>
        <div>
          <SText color="subdued">{store.domain}</SText>
        </div>
      </STableCell>
      <STableCell>{store.planActive ? "Active" : "None"}</STableCell>
      <STableCell>
        <SBadge tone={store.trackingOn ? "success" : undefined}>
          {store.trackingOn ? "On" : store.hasSettings ? "Off" : "Not set up"}
        </SBadge>
        {store.trackingOnSince && (
          <div>
            <SText color="subdued">
              {`since ${formatDate(store.trackingOnSince, false)}`}
            </SText>
          </div>
        )}
      </STableCell>
      <STableCell>{store.orders.toLocaleString("en-US")}</STableCell>
      <STableCell>{store.parcels}</STableCell>
      <STableCell>
        <div className="flex items-center gap-2">
          <SButton onClick={onView}>View more</SButton>
          {/* Off is always allowed; on needs a paid plan, which the backend checks too. */}
          <SButton
            disabled={!store.trackingOn && !store.planActive}
            onClick={onSwitch}
          >
            {store.trackingOn ? "Turn off" : "Turn on"}
          </SButton>
        </div>
      </STableCell>
    </STableRow>
  );
}

function SwitchDialog({
  store,
  onClose,
  onDone,
}: {
  store: InstalledStore;
  onClose: () => void;
  onDone: () => void;
}) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const turnOn = !store.trackingOn;

  const save = async () => {
    setWorking(true);
    setError(null);
    try {
      await apiFetch(
        `admin/tracking/installed-stores/${encodeURIComponent(store.storeId)}`,
        { method: "PATCH", body: { enabled: turnOn } },
      );
      onDone();
    } catch (e: unknown) {
      setError(
        e instanceof ApiError ? e.message : "The change could not be saved.",
      );
      setWorking(false);
    }
  };

  return (
    <Modal
      open
      title={`Turn ${turnOn ? "on" : "off"} tracking for ${storeName(store)}?`}
      onClose={() => !working && onClose()}
      primaryAction={{
        content: turnOn ? "Turn on" : "Turn off",
        destructive: !turnOn,
        loading: working,
        onAction: () => void save(),
      }}
      secondaryActions={[
        { content: "Cancel", disabled: working, onAction: onClose },
      ]}
    >
      <div className="flex flex-col gap-3">
        {error && (
          <SBanner tone="critical" heading="Nothing was changed">
            {error}
          </SBanner>
        )}
        <SParagraph>
          {turnOn
            ? "Only orders placed from now on are tracked. Older orders are not."
            : "New orders stop being tracked. Parcels already tracked keep updating. If you turn it on again, orders placed before that are not picked up."}
        </SParagraph>
      </div>
    </Modal>
  );
}
