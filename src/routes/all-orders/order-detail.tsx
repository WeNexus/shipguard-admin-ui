import { useEffect, useState, type ReactNode } from "react";
import TopBarContent, {
  TopBarHeading,
} from "../../components/layout/topbar-content";
import {
  Page,
  SBadge,
  SBanner,
  SButton,
  SHeading,
  SIcon,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  SText,
  SkeletonText,
} from "../../components/ui";
import { apiFetch } from "../../lib/api-client";
import {
  errorText,
  formatDate,
  fulfillmentLabel,
  fulfillmentTone,
  money,
  numericId,
  paymentTone,
  sourceLabel,
  storeLabel,
  words,
} from "./labels";
import { CopyButton } from "./parts";
import type { OrderDetail, Payload } from "./type";

interface MoneySet {
  shopMoney?: { amount?: string };
}
interface LineItem {
  id?: string;
  title?: string;
  variantTitle?: string | null;
  sku?: string | null;
  quantity?: number;
  currentQuantity?: number;
  originalUnitPriceSet?: MoneySet | null;
  totalDiscountSet?: MoneySet | null;
}

const RAW_PARTS = [
  { key: "core_payload", title: "Order" },
  { key: "fulfillment_orders_payload", title: "Fulfillment orders" },
  { key: "ledger_payload", title: "Sales and timeline" },
  { key: "extras_payload", title: "Discounts and visits" },
  { key: "detail_payload", title: "Refunds and deliveries" },
] as const;

interface Props {
  storeId: string;
  /** The number at the end of the Shopify id. */
  orderId: string;
  onBack: () => void;
}

export default function OrderDetailPage({ storeId, orderId, onBack }: Props) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<OrderDetail>("admin/all-orders/detail", {
      signal: controller.signal,
      query: { storeId, orderId: `gid://shopify/Order/${orderId}` },
    })
      .then((result) => !controller.signal.aborted && setOrder(result))
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(errorText(e));
      });
    return () => controller.abort();
  }, [storeId, orderId]);

  return (
    <Page fullWidth>
      {/* Not Page's title: the top bar already says "All Orders"; this continues it. */}
      <TopBarContent
        heading={
          <div className="flex min-w-0 items-center gap-2">
            <SIcon type="chevron-right" color="subdued" />
            <TopBarHeading
              title={order?.order_name ?? "Order"}
              badge={
                order && (
                  <SBadge tone={paymentTone(order.financial_status)}>
                    {words(order.financial_status)}
                  </SBadge>
                )
              }
            />
          </div>
        }
        actions={<SButton onClick={onBack}>Back to orders</SButton>}
      />
      {error && (
        <SBanner tone="critical" heading="Couldn’t load this order">
          <p>{error}</p>
        </SBanner>
      )}
      {!order && !error && (
        <Card>
          <SkeletonText lines={12} />
        </Card>
      )}
      {order && <Details order={order} />}
    </Page>
  );
}

/** Not SSection: cards in one row have to be equally tall. */
function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="ao-card flex flex-col gap-3 p-4">
      {title && <SHeading>{title}</SHeading>}
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <SText color="subdued">{label}</SText>
      <div className="[overflow-wrap:anywhere]">
        {children === null || children === "" ? "—" : children}
      </div>
    </div>
  );
}

function Total({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex justify-between gap-2 tabular-nums ${strong ? "font-semibold" : ""}`}
    >
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function Address({ title, value }: { title: string; value: unknown }) {
  const a = (value ?? {}) as Record<string, string | null | undefined>;
  const lines = [
    a.name,
    a.company,
    a.address1,
    a.address2,
    [a.city, a.provinceCode ?? a.province, a.zip].filter(Boolean).join(", "),
    a.country,
    a.phone,
  ].filter(Boolean);
  return (
    <Card title={title}>
      <div>
        {lines.length
          ? lines.map((line, index) => <p key={index}>{line}</p>)
          : "—"}
      </div>
    </Card>
  );
}

function Details({ order }: { order: OrderDetail }) {
  const amount = (value: string) => money(value, order.currency_code);
  const items = (order.core_payload.lineItems ?? []) as LineItem[];
  const shopifyUrl = `https://admin.shopify.com/store/${order.store.domain.replace(".myshopify.com", "")}/orders/${numericId(order.order_id)}`;

  return (
    <>
      <div className="ao-detail__top">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <SHeading>{order.order_name}</SHeading>
              <SBadge tone={paymentTone(order.financial_status)}>
                {words(order.financial_status)}
              </SBadge>
              <SBadge tone={fulfillmentTone(order.fulfillment_status)}>
                {fulfillmentLabel(order.fulfillment_status)}
              </SBadge>
              <SBadge>{sourceLabel(order.source)}</SBadge>
              {order.is_test && <SBadge>Test</SBadge>}
              {order.has_protection && <SBadge tone="info">Protected</SBadge>}
            </div>
            <SButton
              variant="tertiary"
              icon="external"
              href={shopifyUrl}
              target="_blank"
            >
              Open in Shopify
            </SButton>
          </div>
          <div className="ao-detail__fields">
            <Field label="Store">
              <div className="flex items-center gap-1.5">
                <span>
                  {storeLabel(order.store)} ({order.store.domain})
                </span>
                <CopyButton value={order.store.domain} label="domain" />
              </div>
            </Field>
            <Field label="Shopify order ID">
              <div className="flex items-center gap-1.5">
                {numericId(order.order_id)}
                <CopyButton
                  value={numericId(order.order_id)}
                  label="order ID"
                />
              </div>
            </Field>
            <Field label="Created">{formatDate(order.ordered_at)}</Field>
            <Field label="Updated">
              {formatDate(order.shopify_updated_at)}
            </Field>
            <Field label="Processed">{formatDate(order.processed_at)}</Field>
            <Field label="Cancelled">
              {order.cancelled_at
                ? `${formatDate(order.cancelled_at)} · ${words(order.cancel_reason)}`
                : null}
            </Field>
            <Field label="Closed">{formatDate(order.closed_at)}</Field>
            <Field label="Delivered">{formatDate(order.delivered_at)}</Field>
            <Field label="Sales channel">{order.source_name}</Field>
            <Field label="Last webhook topic">{order.last_topic}</Field>
            <Field label="Discount codes">
              {order.discount_codes.length ? (
                <div className="flex flex-wrap gap-1">
                  {order.discount_codes.map((code) => (
                    <SBadge key={code}>{code}</SBadge>
                  ))}
                </div>
              ) : null}
            </Field>
            <Field label="Tags">{order.tags.join(", ")}</Field>
          </div>
        </Card>
        <Card title="Totals">
          <Total label="Subtotal" value={amount(order.subtotal_amount)} />
          <Total label="Discounts" value={amount(order.discount_amount)} />
          <Total label="Shipping" value={amount(order.shipping_amount)} />
          <Total label="Tax" value={amount(order.tax_amount)} />
          <Total label="Total" value={amount(order.total_amount)} strong />
          {Number(order.refunded_amount) > 0 && (
            <Total label="Refunded" value={amount(order.refunded_amount)} />
          )}
          {order.has_protection && (
            <Total
              label="Protection fee (included)"
              value={amount(order.protection_fee)}
            />
          )}
        </Card>
      </div>

      <div className="ao-detail__thirds">
        <Card title="Customer">
          <Field label="Name">{order.customer_name}</Field>
          <Field label="Email">{order.customer_email}</Field>
          <Field label="Phone">{order.customer_phone}</Field>
          <Field label="Customer ID">
            {order.customer_id ? numericId(order.customer_id) : "Guest"}
          </Field>
        </Card>
        <Address
          title="Shipping address"
          value={order.core_payload.shippingAddress}
        />
        <Address
          title="Billing address"
          value={order.core_payload.billingAddress}
        />
      </div>

      <section className="ao-card overflow-hidden">
        <div className="p-4">
          <SHeading>Line items</SHeading>
        </div>
        <STable>
          <STableHeaderRow>
            <STableHeader listSlot="primary">Title</STableHeader>
            <STableHeader listSlot="labeled">Variant</STableHeader>
            <STableHeader listSlot="labeled">SKU</STableHeader>
            <STableHeader listSlot="labeled" format="numeric">
              Qty
            </STableHeader>
            <STableHeader listSlot="labeled" format="numeric">
              Price
            </STableHeader>
            <STableHeader listSlot="labeled" format="numeric">
              Discount
            </STableHeader>
          </STableHeaderRow>
          <STableBody>
            {items.map((item, index) => (
              <STableRow key={item.id ?? index}>
                <STableCell>
                  {item.title ?? "—"}
                  {item.currentQuantity === 0 ? " (refunded or removed)" : ""}
                </STableCell>
                <STableCell>{item.variantTitle || "—"}</STableCell>
                <STableCell>{item.sku || "—"}</STableCell>
                <STableCell>{item.quantity ?? 0}</STableCell>
                <STableCell>
                  {amount(item.originalUnitPriceSet?.shopMoney?.amount ?? "0")}
                </STableCell>
                <STableCell>
                  {amount(item.totalDiscountSet?.shopMoney?.amount ?? "0")}
                </STableCell>
              </STableRow>
            ))}
          </STableBody>
        </STable>
        {items.length === 0 && (
          <div className="flex justify-center py-6">
            <SText color="subdued">No line items</SText>
          </div>
        )}
      </section>

      <FraudSignals order={order} />
      <RawData order={order} />
    </>
  );
}

/** Not on the FlashX page: only our import saves these fields. */
function FraudSignals({ order }: { order: OrderDetail }) {
  const card = order.card_last4
    ? `•••• ${order.card_last4}${order.card_bin ? ` (starts with ${order.card_bin})` : ""}`
    : null;
  return (
    <Card title="Fraud signals">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Field label="Shopify’s advice">
          {words(order.risk_recommendation)}
        </Field>
        <Field label="Dispute">{words(order.dispute_status)}</Field>
        <Field label="Failed payments">{order.failed_payment_count}</Field>
        <Field label="Paid with">{order.payment_gateway}</Field>
        <Field label="Card">{card}</Field>
        <Field label="Address check (AVS)">{order.avs_result_code}</Field>
        <Field label="Security code (CVV)">{order.cvv_result_code}</Field>
        <Field label="Billing matches shipping">
          {order.billing_matches_shipping === null
            ? null
            : order.billing_matches_shipping
              ? "Yes"
              : "No"}
        </Field>
        <Field label="IP address">{order.client_ip}</Field>
        <Field label="Customer’s order count">
          {order.customer_order_index}
        </Field>
      </div>
    </Card>
  );
}

/** A payload can be megabytes, so it becomes text only once someone opens it. */
function RawData({ order }: { order: OrderDetail }) {
  const [open, setOpen] = useState(false);
  const [part, setPart] =
    useState<(typeof RAW_PARTS)[number]["key"]>("core_payload");
  const payload: Payload | null = order[part];
  const text = open && payload ? JSON.stringify(payload, null, 2) : "";
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <SHeading>Raw Shopify data</SHeading>
        <SButton
          variant="tertiary"
          icon={open ? "chevron-up" : "chevron-down"}
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide" : "Show"}
        </SButton>
      </div>
      {!open && <SText color="subdued">GraphQL payload, in five parts</SText>}
      {open && (
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="ao-filter__tabs">
              {RAW_PARTS.map(({ key, title }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={key === part}
                  className={`ao-filter__tab ${key === part ? "ao-filter__tab--active" : ""}`}
                  onClick={() => setPart(key)}
                >
                  {title}
                </button>
              ))}
            </div>
            {payload && <CopyButton value={text} label="JSON" />}
          </div>
          {payload ? (
            <pre className="ao-json">{text}</pre>
          ) : (
            <SText color="subdued">Not read from Shopify yet.</SText>
          )}
        </>
      )}
    </Card>
  );
}
