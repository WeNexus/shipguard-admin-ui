import {
  Badge,
  Banner,
  BlockStack,
  Button,
  Card,
  Icon,
  IndexTable,
  InlineStack,
  SkeletonBodyText,
  Text,
} from "@shopify/polaris";
import { ChevronRightIcon, ExternalIcon } from "@shopify/polaris-icons";
import { useEffect, useState, type ReactNode } from "react";
import TopBarContent, {
  TopBarTitle,
} from "../../components/layout/topbar-content";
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
    <div className="ao-page">
      {/* The top bar already says "All Orders"; this continues it. */}
      <TopBarContent
        heading={
          <InlineStack gap="200" blockAlign="center" wrap={false}>
            <span>
              <Icon source={ChevronRightIcon} tone="subdued" />
            </span>
            <TopBarTitle>{order?.order_name ?? "Order"}</TopBarTitle>
            {order && (
              <Badge tone={paymentTone(order.financial_status)}>
                {words(order.financial_status)}
              </Badge>
            )}
          </InlineStack>
        }
        actions={<Button onClick={onBack}>Back to orders</Button>}
      />
      <div className="ao-detail">
        {error && (
          <Banner tone="critical" title="Couldn’t load this order">
            <p>{error}</p>
          </Banner>
        )}
        {!order && !error && (
          <Card>
            <SkeletonBodyText lines={12} />
          </Card>
        )}
        {order && <Details order={order} />}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <BlockStack gap="050">
      <Text as="span" variant="bodySm" tone="subdued">
        {label}
      </Text>
      <Text as="span" breakWord>
        {children === null || children === "" ? "—" : children}
      </Text>
    </BlockStack>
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
  const fontWeight = strong ? "semibold" : "regular";
  return (
    <InlineStack align="space-between">
      <Text as="span" fontWeight={fontWeight}>
        {label}
      </Text>
      <Text as="span" fontWeight={fontWeight} numeric>
        {value}
      </Text>
    </InlineStack>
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
    <Card>
      <BlockStack gap="200">
        <Text as="h2" variant="headingSm">
          {title}
        </Text>
        <div>
          {lines.length
            ? lines.map((line, index) => (
                <Text as="p" key={index}>
                  {line}
                </Text>
              ))
            : "—"}
        </div>
      </BlockStack>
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
          <BlockStack gap="300">
            <InlineStack align="space-between" blockAlign="center">
              <InlineStack gap="200" blockAlign="center">
                <Text as="h2" variant="headingMd">
                  {order.order_name}
                </Text>
                <Badge tone={paymentTone(order.financial_status)}>
                  {words(order.financial_status)}
                </Badge>
                <Badge tone={fulfillmentTone(order.fulfillment_status)}>
                  {fulfillmentLabel(order.fulfillment_status)}
                </Badge>
                <Badge>{sourceLabel(order.source)}</Badge>
                {order.is_test && <Badge>Test</Badge>}
                {order.has_protection && <Badge tone="info">Protected</Badge>}
              </InlineStack>
              <Button
                variant="plain"
                icon={ExternalIcon}
                url={shopifyUrl}
                target="_blank"
              >
                Open in Shopify
              </Button>
            </InlineStack>
            <div className="ao-detail__fields">
              <Field label="Store">
                <InlineStack gap="150" blockAlign="center" wrap={false}>
                  {storeLabel(order.store)} ({order.store.domain})
                  <CopyButton value={order.store.domain} label="domain" />
                </InlineStack>
              </Field>
              <Field label="Shopify order ID">
                <InlineStack gap="150" blockAlign="center">
                  {numericId(order.order_id)}
                  <CopyButton
                    value={numericId(order.order_id)}
                    label="order ID"
                  />
                </InlineStack>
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
                  <InlineStack gap="100">
                    {order.discount_codes.map((code) => (
                      <Badge key={code}>{code}</Badge>
                    ))}
                  </InlineStack>
                ) : null}
              </Field>
              <Field label="Tags">{order.tags.join(", ")}</Field>
            </div>
          </BlockStack>
        </Card>
        <Card>
          <BlockStack gap="200">
            <Text as="h2" variant="headingSm">
              Totals
            </Text>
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
          </BlockStack>
        </Card>
      </div>

      <div className="ao-detail__thirds">
        <Card>
          <BlockStack gap="200">
            <Text as="h2" variant="headingSm">
              Customer
            </Text>
            <Field label="Name">{order.customer_name}</Field>
            <Field label="Email">{order.customer_email}</Field>
            <Field label="Phone">{order.customer_phone}</Field>
            <Field label="Customer ID">
              {order.customer_id ? numericId(order.customer_id) : "Guest"}
            </Field>
          </BlockStack>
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

      <Card padding="0">
        <div className="p-4">
          <Text as="h2" variant="headingSm">
            Line items
          </Text>
        </div>
        <IndexTable
          resourceName={{ singular: "item", plural: "items" }}
          itemCount={items.length}
          selectable={false}
          headings={[
            { title: "Title" },
            { title: "Variant" },
            { title: "SKU" },
            { title: "Qty", alignment: "end" },
            { title: "Price", alignment: "end" },
            { title: "Discount", alignment: "end" },
          ]}
          emptyState={
            <div className="py-6 text-center">
              <Text as="p" tone="subdued">
                No line items
              </Text>
            </div>
          }
        >
          {items.map((item, index) => (
            <IndexTable.Row
              id={item.id ?? String(index)}
              key={item.id ?? index}
              position={index}
            >
              <IndexTable.Cell>
                <div className="whitespace-normal">
                  {item.title ?? "—"}
                  {item.currentQuantity === 0 ? " (refunded or removed)" : ""}
                </div>
              </IndexTable.Cell>
              <IndexTable.Cell>{item.variantTitle || "—"}</IndexTable.Cell>
              <IndexTable.Cell>{item.sku || "—"}</IndexTable.Cell>
              <IndexTable.Cell>
                <Text as="p" alignment="end" numeric>
                  {item.quantity ?? 0}
                </Text>
              </IndexTable.Cell>
              <IndexTable.Cell>
                <Text as="p" alignment="end" numeric>
                  {amount(item.originalUnitPriceSet?.shopMoney?.amount ?? "0")}
                </Text>
              </IndexTable.Cell>
              <IndexTable.Cell>
                <Text as="p" alignment="end" numeric>
                  {amount(item.totalDiscountSet?.shopMoney?.amount ?? "0")}
                </Text>
              </IndexTable.Cell>
            </IndexTable.Row>
          ))}
        </IndexTable>
      </Card>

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
    <Card>
      <BlockStack gap="300">
        <Text as="h2" variant="headingSm">
          Fraud signals
        </Text>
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
      </BlockStack>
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
      <BlockStack gap="300">
        <InlineStack align="space-between" blockAlign="center">
          <Text as="h2" variant="headingSm">
            Raw Shopify data
          </Text>
          <Button
            variant="plain"
            disclosure={open ? "up" : "down"}
            onClick={() => setOpen(!open)}
          >
            {open ? "Hide" : "Show"}
          </Button>
        </InlineStack>
        {!open && (
          <Text as="p" tone="subdued">
            GraphQL payload, in five parts
          </Text>
        )}
        {open && (
          <>
            <InlineStack align="space-between" blockAlign="center">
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
            </InlineStack>
            {payload ? (
              <pre className="ao-json">{text}</pre>
            ) : (
              <Text as="p" tone="subdued">
                Not read from Shopify yet.
              </Text>
            )}
          </>
        )}
      </BlockStack>
    </Card>
  );
}
