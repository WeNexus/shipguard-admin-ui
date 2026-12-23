import { useCallback, useEffect, useRef, useState } from "react";
import {
  Page,
  SBadge,
  SBanner,
  SButton,
  SLink,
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
import { apiFetch } from "../../lib/api-client";
import useDebounce from "../../hooks/debounce";
import {
  CATEGORY_SELECT_OPTIONS,
  FEATURE_REQUESTS_PATH,
  PRIVACY_LABELS,
  PRIVACY_SELECT_OPTIONS,
  STATUS_SELECT_OPTIONS,
  badgeTone,
  categoryLabel,
  errorText,
  formatDate,
  statusLabel,
  storeLabel,
  userLabel,
} from "./types";
import type { AdminFeatureRequest, AdminFeatureRequestPage } from "./types";
import { FeatureRequestDetailModal } from "./components/detail-modal";
import { CreateFeatureRequestModal } from "./components/create-modal";

const PAGE_SIZE = 25;

const STATUS_FILTER_OPTIONS = [
  { label: "All statuses", value: "" },
  ...STATUS_SELECT_OPTIONS,
];
const CATEGORY_FILTER_OPTIONS = [
  { label: "All categories", value: "" },
  ...CATEGORY_SELECT_OPTIONS,
];
const PRIVACY_FILTER_OPTIONS = [
  { label: "All privacy levels", value: "" },
  ...PRIVACY_SELECT_OPTIONS,
];
const SORT_OPTIONS = [
  { label: "Most voted", value: "votes" },
  { label: "Newest", value: "newest" },
];

/** Every merchant feature request, hidden ones included, for the team to triage. */
export default function FeatureRequests() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [privacy, setPrivacy] = useState("");
  const [sort, setSort] = useState("votes");

  const [rows, setRows] = useState<AdminFeatureRequest[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const listRequest = useRef<AbortController | null>(null);

  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const debouncedSearch = useDebounce(search, 500);

  const fetchPage = useCallback(
    (signal: AbortSignal, cursor?: string) =>
      apiFetch<AdminFeatureRequestPage>(FEATURE_REQUESTS_PATH, {
        signal,
        query: {
          q: debouncedSearch.trim() || undefined,
          status: status || undefined,
          category: category || undefined,
          privacy: privacy || undefined,
          sort,
          limit: PAGE_SIZE,
          cursor,
        },
      }),
    [debouncedSearch, status, category, privacy, sort],
  );

  useEffect(() => {
    const controller = new AbortController();
    listRequest.current = controller;
    const { signal } = controller;
    setLoading(true);
    setLoadingMore(false);
    setRows([]);
    setNextCursor(null);
    setError(null);
    fetchPage(signal)
      .then((page) => {
        if (signal.aborted) return;
        setRows(page.items);
        setNextCursor(page.nextCursor);
      })
      .catch((e) => {
        if (!signal.aborted)
          setError(errorText(e, "Could not load feature requests"));
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, [fetchPage, refresh]);

  const loadMore = async () => {
    const signal = listRequest.current?.signal;
    if (!nextCursor || loading || loadingMore || !signal || signal.aborted)
      return;
    setLoadingMore(true);
    setError(null);
    try {
      const page = await fetchPage(signal, nextCursor);
      if (signal.aborted) return;
      // Vote-sorted pages can shift between requests; drop rows we already show.
      setRows((prev) => {
        const seen = new Set(prev.map((row) => row.id));
        return [...prev, ...page.items.filter((row) => !seen.has(row.id))];
      });
      setNextCursor(page.nextCursor);
    } catch (e) {
      if (!signal.aborted)
        setError(errorText(e, "Could not load more requests"));
    } finally {
      if (!signal.aborted) setLoadingMore(false);
    }
  };

  const reload = useCallback(() => {
    listRequest.current?.abort();
    setRefresh((previous) => previous + 1);
  }, []);

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setCategory("");
    setPrivacy("");
  };

  const isFiltered = !!(search || status || category || privacy);

  return (
    <Page fullWidth>
      <SSection>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1">
            <TextField
              type="search"
              label="Search"
              placeholder="title or description"
              autoComplete="off"
              value={search}
              onValueChange={setSearch}
            />
          </div>
          <div className="min-w-44">
            <Select
              label="Status"
              options={STATUS_FILTER_OPTIONS}
              value={status}
              onValueChange={setStatus}
            />
          </div>
          <div className="min-w-44">
            <Select
              label="Category"
              options={CATEGORY_FILTER_OPTIONS}
              value={category}
              onValueChange={setCategory}
            />
          </div>
          <div className="min-w-44">
            <Select
              label="Privacy"
              options={PRIVACY_FILTER_OPTIONS}
              value={privacy}
              onValueChange={setPrivacy}
            />
          </div>
          <div className="min-w-36">
            <Select
              label="Sort"
              options={SORT_OPTIONS}
              value={sort}
              onValueChange={setSort}
            />
          </div>
          {isFiltered ? (
            <SButton variant="tertiary" onClick={clearFilters}>
              Clear filters
            </SButton>
          ) : null}
          <SButton variant="primary" onClick={() => setCreating(true)}>
            New request
          </SButton>
        </div>
      </SSection>

      <SSection padding="none">
        {error ? (
          <div className="p-3">
            <SBanner tone="critical">{error}</SBanner>
          </div>
        ) : null}

        {/* min-h while loading: s-table centres its spinner on itself, so a table with no rows
            would draw it on top of the column headers. */}
        <div className={loading ? "min-h-60" : undefined}>
          <STable loading={loading}>
            <STableHeaderRow>
              <STableHeader listSlot="primary">Request</STableHeader>
              <STableHeader listSlot="inline">Status</STableHeader>
              <STableHeader listSlot="labeled" format="numeric">
                Votes
              </STableHeader>
              <STableHeader listSlot="labeled" format="numeric">
                Comments
              </STableHeader>
              <STableHeader listSlot="labeled">Created by</STableHeader>
              <STableHeader listSlot="labeled">Created</STableHeader>
            </STableHeaderRow>
            <STableBody>
              {rows.map((row) => {
                // The row passes its click on to the title's link, which is also what keyboard
                // users tab to.
                const linkId = `feature-request-${row.id}`;
                return (
                  <STableRow key={row.id} clickDelegate={linkId}>
                    <STableCell>
                      <div className="max-w-[360px] whitespace-normal">
                        <div className="flex flex-wrap items-center gap-2">
                          <SLink id={linkId} onClick={() => setOpenId(row.id)}>
                            {row.title}
                          </SLink>
                          {row.privacy !== "ALL" ? (
                            <SBadge
                              tone={
                                row.privacy === "ADMIN_ONLY"
                                  ? "critical"
                                  : "info"
                              }
                            >
                              {PRIVACY_LABELS[row.privacy]}
                            </SBadge>
                          ) : null}
                        </div>
                        <SText color="subdued">
                          {categoryLabel(row.category)}
                        </SText>
                      </div>
                    </STableCell>
                    <STableCell>
                      <SBadge tone={badgeTone(row.status)}>
                        {statusLabel(row.status)}
                      </SBadge>
                    </STableCell>
                    <STableCell>{row.vote_count}</STableCell>
                    <STableCell>{row.comment_count}</STableCell>
                    <STableCell>
                      {row.is_team ? <SBadge tone="info">Team</SBadge> : null}
                      {storeLabel(row.store) ? (
                        <div>
                          <SText fontWeight="medium">
                            {storeLabel(row.store)}
                          </SText>
                        </div>
                      ) : null}
                      {userLabel(row.user) ? (
                        <div>
                          <SText color="subdued">{userLabel(row.user)}</SText>
                        </div>
                      ) : null}
                    </STableCell>
                    <STableCell>{formatDate(row.created_at)}</STableCell>
                  </STableRow>
                );
              })}
            </STableBody>
          </STable>
        </div>

        {!loading && rows.length === 0 ? (
          <div className="flex justify-center p-6">
            <SParagraph color="subdued">
              {isFiltered
                ? "No requests match these filters."
                : "No feature requests yet."}
            </SParagraph>
          </div>
        ) : null}

        {nextCursor ? (
          <div className="flex justify-center p-3">
            <SButton onClick={loadMore} loading={loadingMore}>
              Load more
            </SButton>
          </div>
        ) : null}
      </SSection>

      <FeatureRequestDetailModal
        key={openId}
        id={openId}
        onClose={() =>
          setOpenId((current) => (current === openId ? null : current))
        }
        onChanged={reload}
      />

      <CreateFeatureRequestModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={reload}
      />
    </Page>
  );
}
