import {
  Banner,
  Card,
  ChoiceList,
  IndexFilters,
  Page,
  useSetIndexFiltersMode,
} from "@shopify/polaris";
import type { IndexFiltersProps, TabProps } from "@shopify/polaris";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useDebounce } from "../../hooks/debounce";
import { ApiError, apiFetch } from "../../lib/api-client";
import type { QueryValue } from "../../lib/api-client";
import { pageParam } from "./helpers";
import StoresTable from "./stores-table";
import type { PeopleList, StoresList } from "./type";
import VisitorsTable from "./visitors-table";

type Tab = "visitors" | "stores";

const TABS: TabProps[] = [
  { id: "visitors", content: "Visitors" },
  { id: "stores", content: "Stores" },
];

const ROLE_CHOICES = [
  { label: "Owner", value: "owner" },
  { label: "Collaborator", value: "collaborator" },
  { label: "Staff", value: "staff" },
  { label: "Unknown", value: "unknown" },
];

const LAST_SEEN_CHOICES = [
  { label: "Last 24 hours", value: "today" },
  { label: "Last 7 days", value: "7d" },
  { label: "Last 30 days", value: "30d" },
  { label: "Not in 90+ days", value: "90d+" },
];

// Filters that only exist on one tab; switching tabs drops them so a hidden filter never
// silently narrows the other list.
const TAB_ONLY: Record<Tab, string[]> = {
  visitors: ["multiStore"],
  stores: ["ownerNeverVisited", "status"],
};

const SORTS: Record<Tab, IndexFiltersProps["sortOptions"]> = {
  visitors: [
    { label: "Last seen", value: "lastSeen desc", directionLabel: "Newest" },
    { label: "Last seen", value: "lastSeen asc", directionLabel: "Oldest" },
    { label: "Visits", value: "visits desc", directionLabel: "Most" },
    { label: "Visits", value: "visits asc", directionLabel: "Fewest" },
    { label: "First seen", value: "firstSeen desc", directionLabel: "Newest" },
    { label: "First seen", value: "firstSeen asc", directionLabel: "Oldest" },
    { label: "Name", value: "name asc", directionLabel: "A–Z" },
    { label: "Name", value: "name desc", directionLabel: "Z–A" },
  ],
  stores: [
    { label: "Last seen", value: "lastSeen desc", directionLabel: "Newest" },
    { label: "Last seen", value: "lastSeen asc", directionLabel: "Oldest" },
    { label: "Visits", value: "visits desc", directionLabel: "Most" },
    { label: "Visits", value: "visits asc", directionLabel: "Fewest" },
    { label: "Users", value: "users desc", directionLabel: "Most" },
    { label: "Users", value: "users asc", directionLabel: "Fewest" },
    { label: "Store", value: "name asc", directionLabel: "A–Z" },
    { label: "Store", value: "name desc", directionLabel: "Z–A" },
  ],
};

/**
 * Merchant admin users who opened ShipGuard, saved in the DB (plan 02, phase 10).
 *
 * Everything the user picks — tab, search, filters, sort, page — lives in the URL, so Refresh,
 * Back from a detail page and a pasted link all land on the same view.
 */
export default function AppVisitors() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "stores" ? "stores" : "visitors";
  const page = pageParam(params.get("page"));
  const sort = params.get("sort") ?? "lastSeen desc";

  const { mode, setMode } = useSetIndexFiltersMode();
  const [queryValue, setQueryValue] = useState(params.get("q") ?? "");
  const q = useDebounce(queryValue, 400);

  const [people, setPeople] = useState<PeopleList | null>(null);
  const [stores, setStores] = useState<StoresList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  /** Any change but paging starts again from page 1. */
  const update = useCallback(
    (patch: Record<string, string | null>, keepPage = false) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            if (value === null || value === "") next.delete(key);
            else next.set(key, value);
          }
          if (!keepPage) next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  // Push the debounced search into the URL only when it actually differs, so loading a URL that
  // already carries `q` does not reset its page.
  useEffect(() => {
    setParams(
      (prev) => {
        if ((prev.get("q") ?? "") === q) return prev;
        const next = new URLSearchParams(prev);
        if (q) next.set("q", q);
        else next.delete("q");
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  }, [q, setParams]);

  const paramsKey = params.toString();
  useEffect(() => {
    const controller = new AbortController();
    const [sortKey, dir] = sort.split(" ");
    const query: Record<string, QueryValue> = {
      page,
      limit: 50,
      q: params.get("q"),
      role: params.get("role"),
      lastSeen: params.get("lastSeen"),
      hideTeam: params.get("team") === "hide" ? "true" : undefined,
      sort: sortKey,
      dir,
    };

    setLoading(true);
    setError(null);
    const request =
      tab === "visitors"
        ? apiFetch<PeopleList>("admin/app-visitors/people", {
            query: { ...query, multiStore: params.get("multiStore") },
            signal: controller.signal,
          }).then(setPeople)
        : apiFetch<StoresList>("admin/app-visitors/stores", {
            query: {
              ...query,
              ownerNeverVisited: params.get("ownerNeverVisited"),
              status: params.get("status"),
            },
            signal: controller.signal,
          }).then(setStores);

    request
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiError ? err.message : "Failed to load visitors.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
    // paramsKey stands in for `params`, whose identity changes on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey, reloadKey]);

  const choice = (
    key: string,
    label: string,
    choices: { label: string; value: string }[],
  ) => ({
    key,
    label,
    shortcut: true,
    filter: (
      <ChoiceList
        title={label}
        titleHidden
        choices={choices}
        selected={params.get(key) ? [params.get(key) as string] : []}
        onChange={(value) => update({ [key]: value[0] ?? null })}
      />
    ),
  });

  const filters: IndexFiltersProps["filters"] = [
    choice(
      "role",
      tab === "stores" ? "Last visitor's role" : "Role",
      ROLE_CHOICES,
    ),
    choice("lastSeen", "Last seen", LAST_SEEN_CHOICES),
    ...(tab === "visitors"
      ? [
          choice("multiStore", "Stores", [
            { label: "2 or more stores", value: "true" },
          ]),
        ]
      : [
          choice("ownerNeverVisited", "Owner", [
            { label: "Owner never opened the app", value: "true" },
          ]),
          choice("status", "App status", [
            { label: "Installed", value: "installed" },
            { label: "Uninstalled", value: "uninstalled" },
          ]),
        ]),
    {
      key: "team",
      label: "Our team",
      shortcut: true,
      filter: (
        <ChoiceList
          title="Our team"
          titleHidden
          choices={[
            { label: "Show @wenexus.io", value: "show" },
            { label: "Hide @wenexus.io", value: "hide" },
          ]}
          selected={[params.get("team") === "hide" ? "hide" : "show"]}
          onChange={(value) =>
            update({ team: value[0] === "hide" ? "hide" : null })
          }
        />
      ),
    },
  ];

  const labelOf = (key: string): string | null => {
    const value = params.get(key);
    if (!value) return null;
    const choices = [...ROLE_CHOICES, ...LAST_SEEN_CHOICES];
    switch (key) {
      case "team":
        return value === "hide" ? "Our team hidden" : null;
      case "multiStore":
        return "2 or more stores";
      case "ownerNeverVisited":
        return "Owner never opened the app";
      case "status":
        return value === "installed" ? "Installed" : "Uninstalled";
      default:
        return choices.find((c) => c.value === value)?.label ?? value;
    }
  };

  const appliedFilters: IndexFiltersProps["appliedFilters"] = filters.flatMap(
    (f) => {
      const label = labelOf(f.key);
      return label
        ? [{ key: f.key, label, onRemove: () => update({ [f.key]: null }) }]
        : [];
    },
  );

  const onPage = (next: number) =>
    update({ page: next === 1 ? null : String(next) }, true);

  return (
    <Page
      fullWidth
      title="App visitors"
      subtitle="Merchant admin users who opened ShipGuard"
      primaryAction={{
        content: "Refresh",
        onAction: () => setReloadKey((k) => k + 1),
        loading,
      }}
    >
      {error && (
        <div className="mb-3">
          <Banner tone="critical">{error}</Banner>
        </div>
      )}

      <Card padding="0">
        <IndexFilters
          mode={mode}
          setMode={setMode}
          tabs={TABS}
          selected={tab === "stores" ? 1 : 0}
          onSelect={(index) => {
            const next: Tab = index === 1 ? "stores" : "visitors";
            if (next === tab) return;
            const drop = Object.fromEntries(
              TAB_ONLY[tab].map((k) => [k, null]),
            );
            update({
              ...drop,
              tab: next === "stores" ? "stores" : null,
              sort: null,
            });
          }}
          canCreateNewView={false}
          queryValue={queryValue}
          queryPlaceholder={
            tab === "stores"
              ? "Search store domain or name"
              : "Search name or email"
          }
          onQueryChange={setQueryValue}
          onQueryClear={() => setQueryValue("")}
          filters={filters}
          appliedFilters={appliedFilters}
          onClearAll={() =>
            update(Object.fromEntries(filters.map((f) => [f.key, null])))
          }
          sortOptions={SORTS[tab]}
          sortSelected={[sort]}
          onSort={(value) =>
            update({ sort: value[0] === "lastSeen desc" ? null : value[0] })
          }
          cancelAction={{ onAction: () => setQueryValue("") }}
          loading={loading}
        />

        {tab === "visitors" ? (
          <VisitorsTable
            data={people}
            loading={loading}
            page={page}
            onPage={onPage}
          />
        ) : (
          <StoresTable
            data={stores}
            loading={loading}
            page={page}
            onPage={onPage}
          />
        )}
      </Card>
    </Page>
  );
}
