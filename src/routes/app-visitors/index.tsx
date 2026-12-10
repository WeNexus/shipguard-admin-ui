import {
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  Checkbox,
  Icon,
  OptionList,
  Page,
  Pagination,
  Popover,
  Select,
  SkeletonBodyText,
  Tag,
  Text,
  TextField,
} from "@shopify/polaris";
import type { PopoverPublicAPI } from "@shopify/polaris";
import { FilterIcon, RefreshIcon, SearchIcon } from "@shopify/polaris-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import TopBarContent, {
  TopBarTitle,
} from "../../components/layout/topbar-content";
import { ApiError, apiFetch } from "../../lib/api-client";
import { pageParam } from "./helpers";
import StoresTable from "./stores-table";
import type { PeopleList, StoresList } from "./type";
import VisitorsTable from "./visitors-table";

const VIEW_OPTIONS = [
  { value: "visitors", label: "Visitors" },
  { value: "stores", label: "Store" },
];

const ROLE_OPTIONS = [
  { label: "Any role", value: "" },
  { label: "Owner", value: "owner" },
  { label: "Collaborator", value: "collaborator" },
  { label: "Staff", value: "staff" },
  { label: "Unknown", value: "unknown" },
];

const LAST_SEEN_OPTIONS = [
  { label: "Any time", value: "" },
  { label: "Last 24 hours", value: "today" },
  { label: "Last 7 days", value: "7d" },
  { label: "Last 30 days", value: "30d" },
  { label: "90 days ago or earlier", value: "90d+" },
];

const STATUS_OPTIONS = [
  { label: "Any status", value: "" },
  { label: "Installed", value: "installed" },
  { label: "Uninstalled", value: "uninstalled" },
];

const DEFAULT_SORT = "lastSeen desc";
const COMMON_SORTS = [
  { label: "Last seen · newest first", value: DEFAULT_SORT },
  { label: "Last seen · oldest first", value: "lastSeen asc" },
  { label: "Visits · most first", value: "visits desc" },
  { label: "Visits · fewest first", value: "visits asc" },
];

const SORTS = {
  visitors: [
    ...COMMON_SORTS,
    { label: "First seen · newest first", value: "firstSeen desc" },
    { label: "First seen · oldest first", value: "firstSeen asc" },
    { label: "Visitor name · A–Z", value: "name asc" },
    { label: "Visitor name · Z–A", value: "name desc" },
  ],
  stores: [
    ...COMMON_SORTS,
    { label: "Visitors · most first", value: "users desc" },
    { label: "Visitors · fewest first", value: "users asc" },
    { label: "Store domain · A–Z", value: "name asc" },
    { label: "Store domain · Z–A", value: "name desc" },
  ],
};

type ListTab = keyof typeof SORTS;
type ListResult = PeopleList | StoresList;
type ListNavigationState = { otherTabQuery?: string };

function listView(params: URLSearchParams): ListTab {
  return params.get("tab") === "visitors" ? "visitors" : "stores";
}

function activeSort(params: URLSearchParams, tab: ListTab) {
  return (
    SORTS[tab].find((option) => option.value === params.get("sort"))?.value ??
    DEFAULT_SORT
  );
}

export default function AppVisitors() {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const navigationState = state as ListNavigationState | null;
  const tab = listView(params);
  const storesTab = tab === "stores";
  const noun = storesTab ? "store" : "visitor";
  const page = pageParam(params.get("page"));
  const q = params.get("q") ?? "";
  const hideTeam = params.get("team") === "hide";
  const paramsKey = params.toString();

  const [searchDraft, setSearchDraft] = useState<{
    tab: ListTab;
    from: string;
    value: string;
  } | null>(null);
  const queryValue =
    searchDraft?.tab === tab && searchDraft.from === q ? searchDraft.value : q;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const viewPopover = useRef<PopoverPublicAPI>(null);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    data: ListResult;
  } | null>(null);
  const [completion, setCompletion] = useState<{
    key: string;
    revision: number;
    error?: string;
  } | null>(null);

  const update = useCallback(
    (patch: Record<string, string | null>, keepPage = false) => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(patch)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          if (!keepPage) next.delete("page");
          return next;
        },
        { replace: true, state: navigationState },
      );
    },
    [setParams, navigationState],
  );

  useEffect(() => {
    if (q === queryValue) return;
    const timer = window.setTimeout(() => {
      setSearchDraft(null);
      update({ q: queryValue });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [q, queryValue, update]);

  useEffect(() => {
    const current = new URLSearchParams(paramsKey);
    const view = listView(current);
    const byStore = view === "stores";
    const controller = new AbortController();
    const [sort, dir] = activeSort(current, view).split(" ");
    apiFetch<ListResult>(
      `admin/app-visitors/${byStore ? "stores" : "people"}`,
      {
        signal: controller.signal,
        query: {
          page: pageParam(current.get("page")),
          limit: 50,
          q: current.get("q"),
          role: current.get("role"),
          lastSeen: current.get("lastSeen"),
          hideTeam: current.get("team") === "hide" ? "true" : undefined,
          sort,
          dir,
          ...(byStore
            ? {
                ownerNeverVisited: current.get("ownerNeverVisited"),
                status: current.get("status"),
              }
            : { multiStore: current.get("multiStore") }),
        },
      },
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        setResult({ key: paramsKey, data });
        setCompletion({ key: paramsKey, revision });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setCompletion({
          key: paramsKey,
          revision,
          error:
            error instanceof ApiError
              ? error.message
              : "The list could not be loaded.",
        });
      });

    return () => controller.abort();
  }, [paramsKey, revision]);

  const data = result?.key === paramsKey ? result.data : null;
  const loading =
    completion?.key !== paramsKey || completion.revision !== revision;
  const error = loading ? undefined : completion?.error;
  const pagination = data?.pagination;
  const total = pagination?.totalCount ?? 0;
  const pageCount = Math.max(1, pagination?.totalPages ?? 1);

  useEffect(() => {
    if (data && page > pageCount) {
      update({ page: pageCount > 1 ? String(pageCount) : null }, true);
    }
  }, [data, page, pageCount, update]);

  const selectFilters = [
    {
      key: "role",
      label: storesTab ? "Last visitor’s role" : "Role at any store",
      options: ROLE_OPTIONS,
    },
    { key: "lastSeen", label: "Last seen", options: LAST_SEEN_OPTIONS },
    ...(storesTab
      ? [{ key: "status", label: "App status", options: STATUS_OPTIONS }]
      : []),
  ];
  const checkboxFilter = storesTab
    ? { key: "ownerNeverVisited", label: "No owner visit recorded" }
    : { key: "multiStore", label: "Visited 2 or more stores" };
  const activeFilters = selectFilters.flatMap(({ key, options }) => {
    const selected = options.find(
      ({ value }) => value && value === params.get(key),
    );
    return selected ? [{ key, label: selected.label }] : [];
  });
  if (params.get(checkboxFilter.key) === "true")
    activeFilters.push(checkboxFilter);
  if (hideTeam)
    activeFilters.push({ key: "team", label: "Team visits excluded" });

  const queryLabel = storesTab
    ? "Search stores by name or domain"
    : "Search visitors by name or email";
  const filtered = Boolean(q || activeFilters.length);

  function selectView(view: string) {
    viewPopover.current?.close();
    if (view === tab) return;

    const previous = new URLSearchParams(params);
    if (queryValue !== q) {
      if (queryValue) previous.set("q", queryValue);
      else previous.delete("q");
      previous.delete("page");
    }

    const next = new URLSearchParams(navigationState?.otherTabQuery);
    if (view === "visitors") next.set("tab", "visitors");
    else next.delete("tab");

    const team = hideTeam ? "hide" : null;
    if (team !== next.get("team")) next.delete("page");
    if (team) next.set("team", team);
    else next.delete("team");

    setFiltersOpen(false);
    setSearchDraft(null);
    setParams(next, {
      replace: true,
      state: {
        otherTabQuery: previous.toString(),
      } satisfies ListNavigationState,
    });
  }

  function clearSearchAndFilters() {
    setSearchDraft(null);
    update({
      q: null,
      ...Object.fromEntries(activeFilters.map(({ key }) => [key, null])),
    });
  }

  return (
    <>
      <TopBarContent heading={<TopBarTitle>App visitors</TopBarTitle>} />
      <Page fullWidth>
        <BlockStack gap="300">
          <Text as="p" tone="subdued">
            See who opened ShipGuard and what they did.
          </Text>
          {error && (
            <Banner
              tone="critical"
              title={
                data ? "Couldn’t refresh the list" : `Couldn’t load ${noun}s`
              }
            >
              <p>
                {data ? "Showing the last loaded results. " : ""}
                {error}
              </p>
            </Banner>
          )}
          <Card padding="0">
            <div className="visitor-toolbar">
              <Popover
                ref={viewPopover}
                activator={
                  <Button
                    disclosure
                    onClick={() => setViewOpen((open) => !open)}
                  >
                    {`Sort data by: ${storesTab ? "Store" : "Visitors"}`}
                  </Button>
                }
                active={viewOpen}
                onClose={() => setViewOpen(false)}
                preferredAlignment="left"
                autofocusTarget="first-node"
              >
                <OptionList
                  options={VIEW_OPTIONS}
                  selected={[tab]}
                  onChange={([view]) => selectView(view)}
                />
              </Popover>
              <div className="visitor-search">
                <TextField
                  label={queryLabel}
                  labelHidden
                  type="search"
                  prefix={<Icon source={SearchIcon} tone="subdued" />}
                  placeholder={
                    storesTab
                      ? "Search store name or domain"
                      : "Search name or email"
                  }
                  value={queryValue}
                  onChange={(value) => setSearchDraft({ tab, from: q, value })}
                  autoComplete="off"
                  clearButton
                  onClearButtonClick={() => {
                    setSearchDraft(null);
                    update({ q: null });
                  }}
                />
              </div>
              <Popover
                activator={
                  <Button
                    icon={FilterIcon}
                    disclosure
                    pressed={filtersOpen}
                    onClick={() => setFiltersOpen((open) => !open)}
                  >
                    {activeFilters.length
                      ? `Filters (${activeFilters.length})`
                      : "Filters"}
                  </Button>
                }
                active={filtersOpen}
                onClose={() => setFiltersOpen(false)}
                preferredAlignment="right"
              >
                <Box padding="400" minWidth="15rem">
                  <BlockStack gap="300">
                    {selectFilters.map(({ key, label, options }) => (
                      <Select
                        key={key}
                        label={label}
                        options={options}
                        value={params.get(key) ?? ""}
                        onChange={(value) => update({ [key]: value })}
                      />
                    ))}
                    <Checkbox
                      label={checkboxFilter.label}
                      checked={params.get(checkboxFilter.key) === "true"}
                      onChange={(checked) =>
                        update({
                          [checkboxFilter.key]: checked ? "true" : null,
                        })
                      }
                    />
                    <Checkbox
                      label="Hide our team"
                      checked={hideTeam}
                      onChange={(checked) =>
                        update({ team: checked ? "hide" : null })
                      }
                    />
                  </BlockStack>
                </Box>
              </Popover>
              <div className="visitor-sort">
                <Select
                  label="Sort results"
                  labelHidden
                  options={SORTS[tab]}
                  value={activeSort(params, tab)}
                  onChange={(value) =>
                    update({ sort: value === DEFAULT_SORT ? null : value })
                  }
                />
              </div>
              <Button
                icon={RefreshIcon}
                variant="tertiary"
                loading={loading}
                onClick={() => setRevision((value) => value + 1)}
              >
                Refresh
              </Button>
            </div>
            <div className="visitor-result-bar">
              <p aria-live="polite">
                {queryValue !== q
                  ? `Searching ${noun}s…`
                  : data
                    ? `${total.toLocaleString()} ${noun}${total === 1 ? "" : "s"}`
                    : loading
                      ? `Loading ${noun}s…`
                      : ""}
              </p>
              {activeFilters.map(({ key, label }) => (
                <Tag key={key} onRemove={() => update({ [key]: null })}>
                  {label}
                </Tag>
              ))}
            </div>
            <div aria-busy={loading || queryValue !== q}>
              {data && total > 0 ? (
                "stores" in data ? (
                  <StoresTable stores={data.stores} />
                ) : (
                  <VisitorsTable people={data.people} />
                )
              ) : !data && loading ? (
                <Box padding="400">
                  <SkeletonBodyText lines={5} />
                </Box>
              ) : data && !error ? (
                <Box padding="500">
                  <BlockStack gap="200" inlineAlign="start">
                    <Text as="h2" variant="headingSm">
                      {filtered ? `No matching ${noun}s` : `No ${noun}s yet`}
                    </Text>
                    {filtered ? (
                      <Button variant="plain" onClick={clearSearchAndFilters}>
                        Clear search and filters
                      </Button>
                    ) : (
                      <Text as="p" tone="subdued">
                        Records appear after someone opens ShipGuard.
                      </Text>
                    )}
                  </BlockStack>
                </Box>
              ) : null}
            </div>
            {pagination && pageCount > 1 && (
              <div className="visitor-pagination">
                <Pagination
                  label={`Page ${page} of ${pageCount}`}
                  hasPrevious={pagination.hasPrevPage && !loading}
                  hasNext={pagination.hasNextPage && !loading}
                  onPrevious={() =>
                    update({ page: page > 2 ? String(page - 1) : null }, true)
                  }
                  onNext={() => update({ page: String(page + 1) }, true)}
                />
              </div>
            )}
          </Card>
        </BlockStack>
      </Page>
    </>
  );
}
