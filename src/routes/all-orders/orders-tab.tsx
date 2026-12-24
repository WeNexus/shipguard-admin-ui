import { useEffect, useRef, useState } from "react";
import {
  DatePicker,
  SBadge,
  SBanner,
  SButton,
  SHeading,
  SLink,
  SPopover,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  SText,
  TextField,
  type PolarisElement,
} from "../../components/ui";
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
import { CopyButton, NoRows, TableFooter } from "./parts";
import type { OrderPage, StatusCounts } from "./type";

const PAGE_SIZE = 25;
const DATE_POPOVER = "all-orders-dates";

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
        <SBanner tone="critical" heading="Couldn’t load the orders">
          <p>{error}</p>
        </SBanner>
      )}
      {countsFailed && !error && (
        <SBanner tone="warning">
          Counting these orders took too long or failed. The numbers on the tabs
          are missing.
        </SBanner>
      )}
      {list?.tooManyStores && (
        <SBanner tone="warning">
          Too many stores match this search, so store names were not searched.
          Type more of the name.
        </SBanner>
      )}
      <div className="ao-card ao-table-card">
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
                type="search"
                label="Search orders"
                labelHidden
                placeholder="Search orders"
                value={search}
                onValueChange={setSearch}
                maxLength={200}
                autoComplete="off"
              />
            </div>
          </div>
        </div>
        <div
          className={`ao-table-body ${loading ? "ao-table-body--loading" : ""}`}
        >
          <STable loading={loading}>
            <STableHeaderRow>
              <STableHeader listSlot="primary">Order</STableHeader>
              <STableHeader listSlot="labeled">Store</STableHeader>
              <STableHeader listSlot="labeled">Customer</STableHeader>
              <STableHeader listSlot="labeled">Date</STableHeader>
              <STableHeader listSlot="labeled" format="numeric">
                Total
              </STableHeader>
              <STableHeader listSlot="labeled">Payment</STableHeader>
              <STableHeader listSlot="labeled">Fulfillment</STableHeader>
              <STableHeader listSlot="labeled">Source</STableHeader>
            </STableHeaderRow>
            <STableBody>
              {rows.map((row) => {
                const id = numericId(row.order_id);
                // The row passes its click on to this link, which keyboard users tab to.
                const linkId = `order-${row.store_id}-${id}`;
                return (
                  <STableRow key={linkId} clickDelegate={linkId}>
                    <STableCell>
                      <div className="flex items-center gap-1.5">
                        <SLink
                          id={linkId}
                          onClick={() =>
                            update(
                              { store: row.store_id, order: id },
                              { keepPage: true, newEntry: true },
                            )
                          }
                        >
                          <SText fontWeight="semibold">{row.order_name}</SText>
                        </SLink>
                        {row.is_test && <SBadge>Test</SBadge>}
                        {row.cancelled_at && (
                          <SBadge tone="critical">Cancelled</SBadge>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <SText color="subdued">{id}</SText>
                        <CopyButton value={id} label="order ID" />
                      </div>
                    </STableCell>
                    <STableCell>
                      <div>{storeLabel(row.store)}</div>
                      <div className="flex items-center gap-1.5">
                        <SText color="subdued">{row.store.domain}</SText>
                        <CopyButton value={row.store.domain} label="domain" />
                      </div>
                    </STableCell>
                    <STableCell>
                      <div>{row.customer_name ?? "—"}</div>
                      {row.customer_email && (
                        <SText color="subdued">{row.customer_email}</SText>
                      )}
                    </STableCell>
                    <STableCell>{formatDate(row.ordered_at)}</STableCell>
                    <STableCell>
                      {money(row.total_amount, row.currency_code)}
                    </STableCell>
                    <STableCell>
                      <SBadge tone={paymentTone(row.financial_status)}>
                        {words(row.financial_status)}
                      </SBadge>
                    </STableCell>
                    <STableCell>
                      <SBadge tone={fulfillmentTone(row.fulfillment_status)}>
                        {fulfillmentLabel(row.fulfillment_status)}
                      </SBadge>
                    </STableCell>
                    <STableCell>
                      <SBadge>{sourceLabel(row.source)}</SBadge>
                    </STableCell>
                  </STableRow>
                );
              })}
            </STableBody>
          </STable>
          {!loading && rows.length === 0 && <NoRows title="No orders found" />}
        </div>
        <TableFooter
          page={page}
          pageSize={PAGE_SIZE}
          shown={rows.length}
          total={list ? list.total : 0}
          noun="orders"
          onPage={(next) =>
            update({ page: next > 1 ? String(next) : null }, { keepPage: true })
          }
        />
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
  const start = fromDay(from);
  const end = fromDay(to);
  const appliedFrom = toDay(start ?? new Date());
  const appliedTo = end ? toDay(end) : appliedFrom;
  const applied = `${appliedFrom}--${appliedTo}`;
  // Read on Apply, not kept in state: the calendar fires no event while only one day is picked.
  const calendar = useRef<PolarisElement<"s-date-picker">>(null);
  const [month, setMonth] = useState(appliedTo.slice(0, 7));

  const day = (date: Date) => formatDate(date.toISOString(), false);
  const label =
    start && end
      ? from === to
        ? day(start)
        : `${day(start)} – ${day(end)}`
      : "All time";
  const apply = () => {
    // `2026-12-01--2026-12-24`, or `2026-12-01--` after one click: that single day.
    const [first, last] = (calendar.current?.value ?? "").split("--");
    if (first) onChange({ from: first, to: last || first });
  };

  return (
    <>
      <SButton icon="calendar" commandFor={DATE_POPOVER}>
        {`Order date: ${label}`}
      </SButton>
      <SPopover
        id={DATE_POPOVER}
        // Drops what was picked but not applied last time.
        onShow={() => {
          if (calendar.current) calendar.current.value = applied;
          setMonth(appliedTo.slice(0, 7));
        }}
      >
        <div className="ao-date-filter">
          <SHeading>Order date</SHeading>
          <div className="py-3">
            <DatePicker
              ref={calendar}
              type="range"
              view={month}
              value={applied}
              onViewChange={(event) => setMonth(event.currentTarget.view)}
            />
          </div>
          <div className="flex items-center justify-between">
            <SButton
              variant="tertiary"
              disabled={!start && !end}
              commandFor={DATE_POPOVER}
              command="--hide"
              onClick={() => onChange({ from: null, to: null })}
            >
              Clear
            </SButton>
            <div className="flex gap-2">
              <SButton commandFor={DATE_POPOVER} command="--hide">
                Cancel
              </SButton>
              <SButton
                variant="primary"
                commandFor={DATE_POPOVER}
                command="--hide"
                onClick={apply}
              >
                Apply
              </SButton>
            </div>
          </div>
        </div>
      </SPopover>
    </>
  );
}
