import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import {
  Page,
  Pagination,
  SBadge,
  SBanner,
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
import {
  errorText,
  FILTER_OPTIONS,
  formatDateTime,
  SESSION,
  STATUS,
} from "./labels";
import type { ShopPage } from "./type";

const PAGE_SIZE = 25;

/**
 * Every store with its DB status next to its session state, to find the ones whose status is wrong.
 * The filter, search and page live in the URL, so coming back from a store restores the same list.
 */
export default function ShopValidator() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const filter = params.get("filter") ?? "";
  const q = params.get("q") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [search, setSearch] = useState(q);
  const [list, setList] = useState<ShopPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const update = useCallback(
    (patch: Record<string, string>) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("page"); // a new filter starts at page 1, unless the patch sets the page
          for (const [key, value] of Object.entries(patch)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  // One request per pause in typing, not per key.
  useEffect(() => {
    if (search.trim() === q) return;
    const timer = window.setTimeout(() => update({ q: search.trim() }), 400);
    return () => window.clearTimeout(timer);
  }, [search, q, update]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    apiFetch<ShopPage>("admin/shop-validator", {
      signal: controller.signal,
      query: {
        page,
        limit: PAGE_SIZE,
        filter: filter || undefined,
        search: q || undefined,
      },
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        setList(data);
        setError(null);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setList(null); // never leave the previous filter's rows under the new one
        setError(errorText(e));
        setLoading(false);
      });
    return () => controller.abort();
  }, [page, filter, q]);

  const rows = list?.data ?? [];
  const pagination = list?.pagination;

  return (
    <Page
      title="Shop validator"
      back={{ label: "Dashboard", href: "/" }}
      fullWidth
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-80 max-w-full">
          <TextField
            type="search"
            label="Search"
            placeholder="Name, domain or email"
            value={search}
            onValueChange={setSearch}
            autoComplete="off"
          />
        </div>
        <div className="w-80 max-w-full">
          <Select
            label="Show"
            options={FILTER_OPTIONS}
            value={filter}
            onValueChange={(value) => update({ filter: value })}
          />
        </div>
      </div>

      {error && <SBanner tone="critical">{error}</SBanner>}

      <SSection padding="none">
        {/* min-h while loading: s-table centres its spinner on itself, so an empty table would
            draw it on top of the column headers. */}
        <div className={loading ? "min-h-60" : undefined}>
          <STable loading={loading}>
            <STableHeaderRow>
              <STableHeader listSlot="primary">Store</STableHeader>
              <STableHeader listSlot="inline">DB status</STableHeader>
              <STableHeader listSlot="labeled">Session</STableHeader>
              <STableHeader listSlot="labeled">Installed</STableHeader>
              <STableHeader listSlot="labeled">Uninstalled</STableHeader>
            </STableHeaderRow>
            <STableBody>
              {rows.map((shop) => {
                // The row passes its click on to this link, which keyboard users tab to.
                const linkId = `shop-${shop.id}`;
                return (
                  <STableRow key={shop.id} clickDelegate={linkId}>
                    <STableCell>
                      <SLink
                        id={linkId}
                        onClick={() =>
                          navigate(`/shop-validator/${shop.id}`, {
                            state: { listSearch: location.search },
                          })
                        }
                      >
                        <SText fontWeight="semibold">
                          {shop.name ?? shop.domain}
                        </SText>
                      </SLink>
                      <div>
                        <SText color="subdued">{shop.domain}</SText>
                      </div>
                    </STableCell>
                    <STableCell>
                      <span className="inline-flex flex-wrap gap-2">
                        <SBadge tone={STATUS[shop.appStatus].tone}>
                          {STATUS[shop.appStatus].label}
                        </SBadge>
                        {shop.suspicious && (
                          <SBadge tone="caution">Suspicious</SBadge>
                        )}
                      </span>
                    </STableCell>
                    <STableCell>
                      <SBadge tone={SESSION[shop.session].tone}>
                        {SESSION[shop.session].label}
                      </SBadge>
                    </STableCell>
                    <STableCell>{formatDateTime(shop.installedAt)}</STableCell>
                    <STableCell>
                      {formatDateTime(shop.uninstalledAt)}
                    </STableCell>
                  </STableRow>
                );
              })}
            </STableBody>
          </STable>
        </div>
        {!loading && rows.length === 0 && (
          <div className="flex justify-center py-10">
            <SParagraph color="subdued">No stores to show.</SParagraph>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between pl-4">
          <SText color="subdued">
            {pagination ? `${pagination.totalCount} stores` : ""}
          </SText>
          <Pagination
            page={pagination?.page ?? page}
            totalPages={pagination?.totalPages ?? 1}
            hasPrevious={!loading && !!pagination?.hasPrevPage}
            hasNext={!loading && !!pagination?.hasNextPage}
            onPrevious={() => update({ page: String(page - 1) })}
            onNext={() => update({ page: String(page + 1) })}
          />
        </div>
      </SSection>
    </Page>
  );
}
