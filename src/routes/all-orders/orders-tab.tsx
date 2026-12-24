import {
  Badge,
  Banner,
  Button,
  Card,
  DatePicker,
  EmptySearchResult,
  Icon,
  IndexTable,
  InlineStack,
  Popover,
  Text,
  TextField,
} from "@shopify/polaris";
import { CalendarIcon, SearchIcon } from "@shopify/polaris-icons";
import { useEffect, useState } from "react";
import { apiFetch } from "../../lib/api-client";
import type { UpdateParams } from "./index";
import {
  errorText,
  formatDate,
  fromDay,
  fulfillmentLabel,
  fulfillmentTone,
  lastPage,
  money,
  numericId,
  PAYMENT_TABS,
  paymentTone,
  sourceLabel,
  storeLabel,
  toDay,
  words,
} from "./labels";
import { CopyButton, TableFooter } from "./parts";
import type { OrderPage, StatusCounts } from "./type";

const PAGE_SIZE = 25;

export interface TabProps {
  params: URLSearchParams;
  update: UpdateParams;
}

export default function OrdersTab({ params, update }: TabProps) {
  const status = params.get("status") ?? "";
  const q = params.get("q") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [search, setSearch] = useState(q);
  // The address can change without typing (Back, or a click on the tab). Then the box follows it,
  // but not when it only caught up with what was typed.
  const [seenQ, setSeenQ] = useState(q);
  const [sentQ, setSentQ] = useState<string | null>(null);
  if (q !== seenQ) {
    setSeenQ(q);
    setSentQ(null);
    if (q !== sentQ) setSearch(q);
  }
  const [list, setList] = useState<OrderPage | null>(null);
  const [counts, setCounts] = useState<StatusCounts | null>(null);
  const [countsFailed, setCountsFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (search.trim() === q) return;
    const timer = window.setTimeout(() => {
      setSentQ(search.trim());
      update({ q: search.trim() || null });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [search, q, update]);

  useEffect(() => {
    const controller = new AbortController();
    setCounts(null);
    setCountsFailed(false);
    apiFetch<StatusCounts>("admin/all-orders/count-by-status", {
      signal: controller.signal,
      query: {
        search: q || undefined,
        from: fromDay(from)?.toISOString(),
        to: fromDay(to, 1)?.toISOString(),
        includeTest: true,
      },
    })
      .then((result) => !controller.signal.aborted && setCounts(result))
      .catch(() => !controller.signal.aborted && setCountsFailed(true));
    return () => controller.abort();
  }, [q, from, to]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    apiFetch<OrderPage>("admin/all-orders", {
      signal: controller.signal,
      query: {
        search: q || undefined,
        financialStatus: status || undefined,
        from: fromDay(from)?.toISOString(),
        to: fromDay(to, 1)?.toISOString(),
        includeTest: true,
        page,
        limit: PAGE_SIZE,
      },
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setError(null);
        const last = lastPage(result.total ?? Infinity, PAGE_SIZE);
        if (page > last) {
          // An old link, or fewer orders than before.
          update({ page: last > 1 ? String(last) : null }, { keepPage: true });
          return;
        }
        setList(result);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setList(null); // old rows under new filters would mislead
        setError(errorText(e));
        setLoading(false);
      });
    return () => controller.abort();
  }, [q, status, from, to, page, update]);

  const rows = list?.items ?? [];
  // Rare statuses get a tab only when there are such orders, or it is the one selected.
  const tabs = new Set([
    "",
    ...PAYMENT_TABS,
    ...Object.keys(counts?.byStatus ?? {}).sort(),
    status,
  ]);

  return (
    <>
      {error && (
        <Banner tone="critical" title="Couldn’t load the orders">
          <p>{error}</p>
        </Banner>
      )}
      {countsFailed && !error && (
        <Banner tone="warning">
          <p>
            Counting these orders took too long or failed. The numbers on the
            tabs are missing.
          </p>
        </Banner>
      )}
      {list?.tooManyStores && (
        <Banner tone="warning">
          <p>
            Too many stores match this search, so store names were not searched.
            Type more of the name.
          </p>
        </Banner>
      )}
      <div className="ao-table-card">
        <Card padding="0">
          <div className="ao-filter">
            <div className="ao-filter__tabs" role="group" aria-label="Payment">
              {[...tabs].map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={status === code}
                  className={`ao-filter__tab ${status === code ? "ao-filter__tab--active" : ""}`}
                  onClick={() => update({ status: code || null })}
                >
                  {code ? words(code) : "All"}
                  {counts && (
                    <Count
                      value={code ? (counts.byStatus[code] ?? 0) : counts.total}
                    />
                  )}
                </button>
              ))}
            </div>
            <div className="ao-filter__right">
              <DateFilter
                from={from}
                to={to}
                onChange={(range) => update(range)}
              />
              <div className="ao-filter__search">
                <TextField
                  label="Search orders"
                  labelHidden
                  prefix={<Icon source={SearchIcon} tone="subdued" />}
                  placeholder="Search orders"
                  value={search}
                  onChange={setSearch}
                  maxLength={200}
                  autoComplete="off"
                  clearButton
                  onClearButtonClick={() => {
                    setSearch("");
                    update({ q: null });
                  }}
                />
              </div>
            </div>
          </div>
          <div className="ao-table-body">
            <IndexTable
              resourceName={{ singular: "order", plural: "orders" }}
              itemCount={rows.length}
              loading={loading}
              selectable={false}
              headings={[
                { title: "Order" },
                { title: "Store" },
                { title: "Customer" },
                { title: "Date" },
                { title: "Total", alignment: "end" },
                { title: "Payment" },
                { title: "Fulfillment" },
                { title: "Source" },
              ]}
              emptyState={
                <EmptySearchResult
                  title="No orders found"
                  description="Try changing the filters or search term"
                  withIllustration
                />
              }
            >
              {rows.map((row, index) => (
                <IndexTable.Row
                  id={`${row.store_id}:${row.order_id}`}
                  key={`${row.store_id}:${row.order_id}`}
                  position={index}
                  onClick={() =>
                    update(
                      { store: row.store_id, order: numericId(row.order_id) },
                      { keepPage: true, newEntry: true },
                    )
                  }
                >
                  <IndexTable.Cell>
                    <InlineStack gap="150" blockAlign="center" wrap={false}>
                      <Text as="span" fontWeight="semibold">
                        {row.order_name}
                      </Text>
                      {row.is_test && <Badge size="small">Test</Badge>}
                      {row.cancelled_at && (
                        <Badge size="small" tone="critical">
                          Cancelled
                        </Badge>
                      )}
                    </InlineStack>
                    <InlineStack gap="150" blockAlign="center" wrap={false}>
                      <Text as="span" tone="subdued" variant="bodySm">
                        {numericId(row.order_id)}
                      </Text>
                      <CopyButton
                        value={numericId(row.order_id)}
                        label="order ID"
                      />
                    </InlineStack>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Text as="p">{storeLabel(row.store)}</Text>
                    <InlineStack gap="150" blockAlign="center" wrap={false}>
                      <Text as="span" tone="subdued" variant="bodySm">
                        {row.store.domain}
                      </Text>
                      <CopyButton value={row.store.domain} label="domain" />
                    </InlineStack>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Text as="p">{row.customer_name ?? "—"}</Text>
                    {row.customer_email && (
                      <Text as="p" tone="subdued" variant="bodySm">
                        {row.customer_email}
                      </Text>
                    )}
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    {formatDate(row.ordered_at)}
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Text as="p" alignment="end" numeric>
                      {money(row.total_amount, row.currency_code)}
                    </Text>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Badge tone={paymentTone(row.financial_status)}>
                      {words(row.financial_status)}
                    </Badge>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Badge tone={fulfillmentTone(row.fulfillment_status)}>
                      {fulfillmentLabel(row.fulfillment_status)}
                    </Badge>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Badge>{sourceLabel(row.source)}</Badge>
                  </IndexTable.Cell>
                </IndexTable.Row>
              ))}
            </IndexTable>
          </div>
          <TableFooter
            page={page}
            pageSize={PAGE_SIZE}
            shown={rows.length}
            total={list ? list.total : 0}
            noun="orders"
            onPage={(next) =>
              update(
                { page: next > 1 ? String(next) : null },
                { keepPage: true },
              )
            }
          />
        </Card>
      </div>
    </>
  );
}

function Count({ value }: { value: number }) {
  return (
    <span className="ao-filter__count" title={value.toLocaleString()}>
      {value > 99 ? "99+" : value}
    </span>
  );
}

function DateFilter({
  from,
  to,
  onChange,
}: {
  from: string;
  to: string;
  onChange: (range: { from: string | null; to: string | null }) => void;
}) {
  const applied = () => {
    const start = fromDay(from) ?? new Date();
    return { start, end: fromDay(to) ?? start };
  };
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState(applied);
  const [{ month, year }, setMonth] = useState({
    month: range.end.getMonth(),
    year: range.end.getFullYear(),
  });

  const start = fromDay(from);
  const end = fromDay(to);
  const day = (date: Date) => formatDate(date.toISOString(), false);
  const label =
    start && end
      ? from === to
        ? day(start)
        : `${day(start)} – ${day(end)}`
      : "All time";
  const close = () => setOpen(false);

  return (
    <Popover
      active={open}
      onClose={close}
      preferredAlignment="right"
      autofocusTarget="none"
      activator={
        <Button
          icon={CalendarIcon}
          disclosure
          onClick={() => {
            if (!open) {
              const current = applied();
              setRange(current);
              setMonth({
                month: current.end.getMonth(),
                year: current.end.getFullYear(),
              });
            }
            setOpen(!open);
          }}
        >
          {`Order date: ${label}`}
        </Button>
      }
    >
      <div className="ao-date-filter">
        <Text as="h3" variant="headingSm">
          Order date
        </Text>
        <div className="py-3">
          <DatePicker
            month={month}
            year={year}
            selected={range}
            onChange={setRange}
            onMonthChange={(nextMonth, nextYear) =>
              setMonth({ month: nextMonth, year: nextYear })
            }
            allowRange
          />
        </div>
        <InlineStack align="space-between" blockAlign="center">
          <Button
            variant="plain"
            disabled={!start && !end}
            onClick={() => {
              onChange({ from: null, to: null });
              close();
            }}
          >
            Clear
          </Button>
          <InlineStack gap="200">
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                onChange({ from: toDay(range.start), to: toDay(range.end) });
                close();
              }}
            >
              Apply
            </Button>
          </InlineStack>
        </InlineStack>
      </div>
    </Popover>
  );
}
