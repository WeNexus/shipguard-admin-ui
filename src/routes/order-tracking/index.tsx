import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  Icon,
  InlineStack,
  Page,
  Pagination,
  Popover,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { FilterIcon, RefreshIcon, SearchIcon } from "@shopify/polaris-icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import TopBarContent, {
  TopBarTitle,
} from "../../components/layout/topbar-content";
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

/**
 * Order Tracking (beta): every parcel the tracking engine follows for the partner stores in the
 * secret beta. Built for people who are not developers too, so codes are shown in words (see
 * labels.ts). Every filter, the sort, the page and the open parcel live in the URL, so a link
 * pasted into chat opens exactly the same view.
 */
export default function OrderTracking() {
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
  const [filtersOpen, setFiltersOpen] = useState(false);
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
      <TopBarContent
        heading={<TopBarTitle>Order Tracking (beta)</TopBarTitle>}
      />
      <Page fullWidth>
        <BlockStack gap="400">
          <InlineStack align="space-between" blockAlign="end" gap="300">
            <InlineStack gap="300" blockAlign="end">
              <Box minWidth="20rem">
                <Select
                  label="Store"
                  options={storeOptions}
                  value={storeId}
                  onChange={(v) => update({ store: v || null, parcel: null })}
                />
              </Box>
              <Select
                label="Shipped"
                options={SHIPPED_OPTIONS}
                value={shipped}
                onChange={(v) =>
                  update({ shipped: v === DEFAULT_SHIPPED ? null : v })
                }
              />
              <Button
                icon={RefreshIcon}
                loading={loading}
                onClick={() => setRevision((n) => n + 1)}
              >
                Refresh
              </Button>
              <Text as="span" tone="subdued" variant="bodySm">
                {loadedAt ? `Updated ${timeAgo(loadedAt)}` : ""}
              </Text>
            </InlineStack>
            <InlineStack gap="200" blockAlign="center">
              {summary?.providers.map((p) => (
                <Badge
                  key={p.provider}
                  tone={
                    !p.configured || !p.enabled
                      ? undefined
                      : healthTone(p.health)
                  }
                >
                  {`${providerLabel(p.provider)}: ${
                    !p.configured
                      ? "Not set up"
                      : !p.enabled
                        ? "Turned off"
                        : healthLabel(p.health)
                  }`}
                </Badge>
              ))}
            </InlineStack>
          </InlineStack>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {cards.map((c) => {
              const active = view === c.key;
              return (
                <button
                  key={c.key ?? "all"}
                  type="button"
                  title={c.hint}
                  onClick={() => update({ view: c.key, parcel: null })}
                  className={`rounded-xl border bg-white p-3 text-left shadow-sm transition hover:border-gray-400 ${
                    active
                      ? "border-gray-900 ring-1 ring-gray-900"
                      : "border-gray-200"
                  }`}
                >
                  <Text as="p" tone="subdued" variant="bodySm">
                    {c.label}
                  </Text>
                  <Text as="p" variant="headingLg">
                    {c.count ?? "–"}
                  </Text>
                </button>
              );
            })}
            <div
              className="rounded-xl border border-dashed border-gray-200 bg-white p-3"
              title="Tracking emails sent to customers in this period"
            >
              <Text as="p" tone="subdued" variant="bodySm">
                Emails sent
              </Text>
              <Text as="p" variant="headingLg">
                {summary?.emailsSent ?? "–"}
              </Text>
            </div>
          </div>

          {error && (
            <Banner tone="critical" title="Couldn’t load the parcels">
              <p>{error}</p>
            </Banner>
          )}

          <Card padding="0">
            <Box padding="300">
              <InlineStack gap="200" blockAlign="center" wrap={false}>
                <div className="flex-1">
                  <TextField
                    label="Search"
                    labelHidden
                    type="search"
                    prefix={<Icon source={SearchIcon} tone="subdued" />}
                    placeholder="Order number, tracking number, customer name or email"
                    value={search}
                    onChange={setSearch}
                    autoComplete="off"
                    clearButton
                    onClearButtonClick={() => {
                      setSearch("");
                      update({ q: null });
                    }}
                  />
                </div>
                <Popover
                  active={filtersOpen}
                  onClose={() => setFiltersOpen(false)}
                  preferredAlignment="right"
                  activator={
                    <Button
                      icon={FilterIcon}
                      disclosure
                      pressed={filtersOpen}
                      onClick={() => setFiltersOpen((o) => !o)}
                    >
                      {activeFilters.length
                        ? `Filters (${activeFilters.length})`
                        : "Filters"}
                    </Button>
                  }
                >
                  <Box padding="400" minWidth="16rem">
                    <BlockStack gap="300">
                      <Select
                        label="Tracked by"
                        options={[
                          { label: "Anyone", value: "" },
                          ...PROVIDER_OPTIONS,
                        ]}
                        value={provider}
                        onChange={(v) => update({ provider: v || null })}
                      />
                      <TextField
                        label="Carrier"
                        placeholder="e.g. ups, usps, dhl"
                        value={carrierDraft}
                        onChange={setCarrierDraft}
                        autoComplete="off"
                      />
                      {activeFilters.length > 0 && (
                        <Button
                          variant="plain"
                          onClick={() => {
                            setCarrierDraft("");
                            update({ provider: null, carrier: null });
                          }}
                        >
                          Clear filters
                        </Button>
                      )}
                    </BlockStack>
                  </Box>
                </Popover>
                <Box minWidth="16rem">
                  <Select
                    label="Sort"
                    labelHidden
                    options={SORT_OPTIONS}
                    value={sort}
                    onChange={(v) =>
                      update({ sort: v === DEFAULT_SORT ? null : v })
                    }
                  />
                </Box>
              </InlineStack>
            </Box>
            <ParcelsTable
              rows={rows}
              loading={loading}
              showStore={!storeId}
              selectedId={openParcel}
              onOpen={(id) => openRow(id)}
            />
            <Box padding="300">
              <InlineStack align="space-between" blockAlign="center">
                <Text as="span" tone="subdued" variant="bodySm">
                  {total
                    ? `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} of ${total} parcels`
                    : ""}
                </Text>
                <Pagination
                  hasPrevious={page > 1}
                  hasNext={page < pageCount}
                  onPrevious={() =>
                    update({ page: page > 2 ? String(page - 1) : null }, true)
                  }
                  onNext={() => update({ page: String(page + 1) }, true)}
                />
              </InlineStack>
            </Box>
          </Card>
        </BlockStack>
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
