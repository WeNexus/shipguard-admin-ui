import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Card,
  IndexTable,
  InlineStack,
  Page,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import TopBarContent, {
  TopBarTitle,
} from "../../components/layout/topbar-content";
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
    <Page fullWidth>
      <TopBarContent heading={<TopBarTitle>Shop validator</TopBarTitle>} />
      <BlockStack gap="400">
        <InlineStack gap="300" blockAlign="end">
          <Box minWidth="20rem">
            <TextField
              label="Search"
              placeholder="Name, domain or email"
              value={search}
              onChange={setSearch}
              clearButton
              onClearButtonClick={() => setSearch("")}
              autoComplete="off"
            />
          </Box>
          <Box minWidth="20rem">
            <Select
              label="Show"
              options={FILTER_OPTIONS}
              value={filter}
              onChange={(value) => update({ filter: value })}
            />
          </Box>
        </InlineStack>

        {error && <Banner tone="critical">{error}</Banner>}

        <Card padding="0">
          <IndexTable
            resourceName={{ singular: "store", plural: "stores" }}
            itemCount={rows.length}
            loading={loading}
            selectable={false}
            headings={[
              { title: "Store" },
              { title: "DB status" },
              { title: "Session" },
              { title: "Installed" },
              { title: "Uninstalled" },
            ]}
            emptyState={
              <div className="py-10 text-center">
                <Text as="p" tone="subdued">
                  {loading ? "Loading stores…" : "No stores to show."}
                </Text>
              </div>
            }
            pagination={{
              hasPrevious: !loading && !!pagination?.hasPrevPage,
              hasNext: !loading && !!pagination?.hasNextPage,
              onPrevious: () => update({ page: String(page - 1) }),
              onNext: () => update({ page: String(page + 1) }),
              label: pagination
                ? `Page ${pagination.page} of ${Math.max(1, pagination.totalPages)} · ${pagination.totalCount} stores`
                : undefined,
            }}
          >
            {rows.map((shop, index) => (
              <IndexTable.Row
                id={shop.id}
                key={shop.id}
                position={index}
                onClick={() =>
                  navigate(`/shop-validator/${shop.id}`, {
                    state: { listSearch: location.search },
                  })
                }
              >
                <IndexTable.Cell>
                  <Text as="p" fontWeight="semibold">
                    {shop.name ?? shop.domain}
                  </Text>
                  <Text as="p" tone="subdued" variant="bodySm">
                    {shop.domain}
                  </Text>
                </IndexTable.Cell>
                <IndexTable.Cell>
                  <InlineStack gap="200">
                    <Badge tone={STATUS[shop.appStatus].tone}>
                      {STATUS[shop.appStatus].label}
                    </Badge>
                    {shop.suspicious && (
                      <Badge tone="attention">Suspicious</Badge>
                    )}
                  </InlineStack>
                </IndexTable.Cell>
                <IndexTable.Cell>
                  <Badge tone={SESSION[shop.session].tone}>
                    {SESSION[shop.session].label}
                  </Badge>
                </IndexTable.Cell>
                <IndexTable.Cell>
                  {formatDateTime(shop.installedAt)}
                </IndexTable.Cell>
                <IndexTable.Cell>
                  {formatDateTime(shop.uninstalledAt)}
                </IndexTable.Cell>
              </IndexTable.Row>
            ))}
          </IndexTable>
        </Card>
      </BlockStack>
    </Page>
  );
}
