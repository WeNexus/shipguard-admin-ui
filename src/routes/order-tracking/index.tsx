import {
  Page,
  Pagination,
  SBadge,
  SBanner,
  SButton,
  SPopover,
  SSection,
  SText,
  Select,
  TextField,
} from "../../components/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ApiError, apiFetch } from "../../lib/api-client";
import {
  DEFAULT_SHIPPED,
  DEFAULT_SORT,
  healthLabel,
  healthTone,
  PROVIDER_OPTIONS,
  providerLabel,
  SHIPPED_OPTIONS,
  SORT_OPTIONS,
  timeAgo,
  VIEWS,
} from "./labels";
import ParcelPanel from "./parcel-panel";
import ParcelsTable from "./parcels-table";
import StoresTab from "./stores-tab";
import TrackingTabs from "./tracking-tabs";
import type {
  ParcelPage,
  TrackerView,
  TrackingStore,
  TrackingSummary,
} from "./type";

const PAGE_SIZE = 50;

/** `?shipped=30` → an ISO lower bound; "all" → none. */
function shippedFrom(shipped: string): string | undefined {
  const days = Number(shipped);
  if (!Number.isFinite(days) || days <= 0) return undefined;
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

/** Label over a big number, the inside of every count card. */
function CountCardText({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <>
      <SText color="subdued">{label}</SText>
      <div className="font-display text-xl font-bold text-brand-ink">
        {value}
      </div>
    </>
  );
}

/** Three tabs: the tracked parcels, every installed store, and the stores with tracking on. */
export default function OrderTracking() {
  const [params] = useSearchParams();
  const tab = params.get("tab");
  // Keys: without them React would carry the search and page from one store tab to the other.
  if (tab === "stores") return <StoresTab key="stores" />;
  if (tab === "tracking-on") return <StoresTab key="tracking-on" onlyOn />;
  return <ParcelsTab />;
}

/**
 * Order Tracking (beta): every parcel the tracking engine follows for the partner stores in the
 * secret beta. Built for people who are not developers too, so codes are shown in words (see
 * labels.ts). Every filter, the sort, the page and the open parcel live in the URL, so a link
 * pasted into chat opens exactly the same view.
 */
function ParcelsTab() {
  const [params, setParams] = useSearchParams();
  const storeId = params.get("store") ?? "";
  const view = (params.get("view") as TrackerView | null) ?? null;
  const q = params.get("q") ?? "";
  const provider = params.get("provider") ?? "";
  const carrier = params.get("carrier") ?? "";
  const sort = SORT_OPTIONS.some((o) => o.value === params.get("sort"))
    ? (params.get("sort") as string)
    : DEFAULT_SORT;
  const shipped = params.get("shipped") ?? DEFAULT_SHIPPED;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const openParcel = params.get("parcel");

  const [search, setSearch] = useState(q);
  const [carrierDraft, setCarrierDraft] = useState(carrier);
  const [revision, setRevision] = useState(0);
  const [stores, setStores] = useState<TrackingStore[]>([]);
  const [summary, setSummary] = useState<TrackingSummary | null>(null);
  const [list, setList] = useState<{ key: string; data: ParcelPage } | null>(
    null,
  );
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const update = useCallback(
    (patch: Record<string, string | null>, keepPage = false) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v) next.set(k, v);
            else next.delete(k);
          }
          if (!keepPage) next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  // Type, pause, search: one request per pause, not per key.
  useEffect(() => {
    if (search === q) return;
    const t = window.setTimeout(
      () => update({ q: search.trim() || null }),
      400,
    );
    return () => window.clearTimeout(t);
  }, [search, q, update]);
  useEffect(() => {
    if (carrierDraft === carrier) return;
    const t = window.setTimeout(
      () => update({ carrier: carrierDraft.trim().toLowerCase() || null }),
      400,
    );
    return () => window.clearTimeout(t);
  }, [carrierDraft, carrier, update]);

  // Keeps "Updated 3 min ago" honest without refetching.
  useEffect(() => {
    const t = window.setInterval(() => setTick((n) => n + 1), 30_000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<TrackingStore[]>("admin/tracking/stores", {
      signal: controller.signal,
    })
      .then((s) => !controller.signal.aborted && setStores(s))
      .catch(() => undefined);
    return () => controller.abort();
  }, [revision]);

  const from = shippedFrom(shipped);
  const filterKey = JSON.stringify({ storeId, from: shipped, revision });
  const listKey = JSON.stringify({
    storeId,
    shipped,
    view,
    q,
    provider,
    carrier,
    sort,
    page,
    revision,
  });

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<TrackingSummary>("admin/tracking/summary", {
      signal: controller.signal,
      query: { storeId: storeId || undefined, from },
    })
      .then((s) => !controller.signal.aborted && setSummary(s))
      .catch(() => undefined);
    return () => controller.abort();
    // `from` is derived from `shipped`, which filterKey already carries.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  useEffect(() => {
    const controller = new AbortController();
    const [sortBy, direction] = sort.split(" ");
    setLoadingKey(listKey);
    apiFetch<ParcelPage>("admin/tracking/parcels", {
      signal: controller.signal,
      query: {
        storeId: storeId || undefined,
        from,
        view: view ?? undefined,
        q: q || undefined,
        provider: provider || undefined,
        carrier: carrier || undefined,
        sort: sortBy,
        direction,
        page,
        limit: PAGE_SIZE,
      },
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        setList({ key: listKey, data });
        setError(null);
        setLoadedAt(new Date().toISOString());
        setLoadingKey(null);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          e instanceof ApiError
            ? e.message
            : "The parcels could not be loaded.",
        );
        setLoadingKey(null);
      });
    return () => controller.abort();
    // listKey carries every input above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey]);

  const rows = useMemo(() => list?.data.data ?? [], [list]);
  const total = list?.data.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const loading = loadingKey !== null;

  const openIndex = rows.findIndex((r) => r.id === openParcel);
  const openRow = (id: string | null) => update({ parcel: id }, true);

  const storeOptions = [
    { label: `All beta stores (${stores.length})`, value: "" },
    ...stores.map((s) => ({
      label: `${s.name ?? s.domain}${s.trackingOn ? "" : " · tracking off"} — ${s.parcels} parcels`,
      value: s.storeId,
    })),
  ];
  const activeFilters = [
    provider && `Tracked by: ${providerLabel(provider as never)}`,
    carrier && `Carrier: ${carrier}`,
  ].filter(Boolean) as string[];

  const counts = summary?.counts;
  const cards: {
    key: TrackerView | null;
    label: string;
    hint: string;
    count?: number;
  }[] = [
    {
      key: null,
      label: "All parcels",
      hint: "Every tracked parcel",
      count: counts?.total,
    },
    ...VIEWS.map((v) => ({
      key: v.view,
      label: v.label,
      hint: v.hint,
      count: counts?.[v.view],
    })),
  ];

  return (
    <>
      <Page fullWidth>
        <TrackingTabs selected="parcels" />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-80 max-w-full">
              {/* key: s-select keeps showing the old text when its selected option is relabelled,
                    so it is remounted once the stores (and their count) arrive. */}
              <Select
                key={stores.length}
                label="Store"
                options={storeOptions}
                value={storeId}
                onValueChange={(v) =>
                  update({ store: v || null, parcel: null })
                }
              />
            </div>
            <div className="w-60 max-w-full">
              <Select
                label="Shipped"
                options={SHIPPED_OPTIONS}
                value={shipped}
                onValueChange={(v) =>
                  update({ shipped: v === DEFAULT_SHIPPED ? null : v })
                }
              />
            </div>
            <SButton
              icon="refresh"
              loading={loading}
              onClick={() => setRevision((n) => n + 1)}
            >
              Refresh
            </SButton>
            <SText color="subdued">
              {loadedAt ? `Updated ${timeAgo(loadedAt)}` : ""}
            </SText>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {summary?.providers.map((p) => (
              <SBadge
                key={p.provider}
                tone={
                  !p.configured || !p.enabled ? undefined : healthTone(p.health)
                }
              >
                {`${providerLabel(p.provider)}: ${
                  !p.configured
                    ? "Not set up"
                    : !p.enabled
                      ? "Turned off"
                      : healthLabel(p.health)
                }`}
              </SBadge>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
          {cards.map((c) => {
            const active = view === c.key;
            return (
              <button
                key={c.key ?? "all"}
                type="button"
                title={c.hint}
                onClick={() => update({ view: c.key, parcel: null })}
                className={`rounded-pui-section bg-pui-surface p-3 text-left transition-shadow focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-pui-focus ${
                  active
                    ? "ring-2 ring-pui-inverse"
                    : "shadow-pui-section hover:ring-1 hover:ring-pui-border-control"
                }`}
              >
                <CountCardText label={c.label} value={c.count ?? "–"} />
              </button>
            );
          })}
          <div
            className="rounded-pui-section border border-dashed border-pui-border bg-pui-surface p-3"
            title="Tracking emails sent to customers in this period"
          >
            <CountCardText
              label="Emails sent"
              value={summary?.emailsSent ?? "–"}
            />
          </div>
        </div>

        {error && (
          <SBanner tone="critical" heading="Couldn’t load the parcels">
            {error}
          </SBanner>
        )}

        <SSection padding="none">
          <div className="flex flex-wrap items-center gap-2 p-3">
            <div className="min-w-56 flex-1">
              <TextField
                label="Search"
                labelHidden
                type="search"
                placeholder="Order number, tracking number, customer name or email"
                value={search}
                onValueChange={setSearch}
                autoComplete="off"
              />
            </div>
            <SButton icon="filter" commandFor="order-tracking-filters">
              {activeFilters.length
                ? `Filters (${activeFilters.length})`
                : "Filters"}
            </SButton>
            <SPopover id="order-tracking-filters">
              {/* Fixed width: the popover sizes to its content, and a field has no width of
                    its own. */}
              <div className="flex w-64 flex-col items-stretch gap-3 p-4">
                <Select
                  label="Tracked by"
                  options={[
                    { label: "Anyone", value: "" },
                    ...PROVIDER_OPTIONS,
                  ]}
                  value={provider}
                  onValueChange={(v) => update({ provider: v || null })}
                />
                <TextField
                  label="Carrier"
                  placeholder="e.g. ups, usps, dhl"
                  value={carrierDraft}
                  onValueChange={setCarrierDraft}
                  autoComplete="off"
                />
                {activeFilters.length > 0 && (
                  <div>
                    <SButton
                      variant="tertiary"
                      onClick={() => {
                        setCarrierDraft("");
                        update({ provider: null, carrier: null });
                      }}
                    >
                      Clear filters
                    </SButton>
                  </div>
                )}
              </div>
            </SPopover>
            <div className="w-64 max-w-full">
              <Select
                label="Sort"
                labelHidden
                options={SORT_OPTIONS}
                value={sort}
                onValueChange={(v) =>
                  update({ sort: v === DEFAULT_SORT ? null : v })
                }
              />
            </div>
          </div>
          <ParcelsTable
            rows={rows}
            loading={loading}
            showStore={!storeId}
            selectedId={openParcel}
            onOpen={(id) => openRow(id)}
          />
          <div className="flex flex-wrap items-center justify-between pl-4">
            <SText color="subdued">
              {total
                ? `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} of ${total} parcels`
                : ""}
            </SText>
            <Pagination
              page={page}
              totalPages={pageCount}
              hasPrevious={page > 1}
              hasNext={page < pageCount}
              onPrevious={() =>
                update({ page: page > 2 ? String(page - 1) : null }, true)
              }
              onNext={() => update({ page: String(page + 1) }, true)}
            />
          </div>
        </SSection>
      </Page>

      {openParcel && (
        <ParcelPanel
          trackerId={openParcel}
          onClose={() => openRow(null)}
          onPrev={
            openIndex > 0 ? () => openRow(rows[openIndex - 1].id) : undefined
          }
          onNext={
            openIndex >= 0 && openIndex < rows.length - 1
              ? () => openRow(rows[openIndex + 1].id)
              : undefined
          }
          onOpenParcel={(id) => openRow(id)}
        />
      )}
    </>
  );
}
