import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  Divider,
  InlineStack,
  SkeletonBodyText,
  Text,
} from "@shopify/polaris";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ExternalIcon,
  XIcon,
} from "@shopify/polaris-icons";
import { useEffect, useState } from "react";
import { ApiError, apiFetch } from "../../lib/api-client";
import {
  emailStatusBadge,
  formatDate,
  historyLine,
  placeOf,
  providerLabel,
  reasonSentence,
  statusLabel,
  templateLabel,
  viewLabel,
  viewTone,
} from "./labels";
import type { ParcelDetail } from "./type";

interface Props {
  trackerId: string;
  onClose: () => void;
  /** Step to the previous / next row of the table; absent at either end. */
  onPrev?: () => void;
  onNext?: () => void;
  onOpenParcel: (trackerId: string) => void;
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <BlockStack gap="200">
      <Text as="h3" variant="headingSm">
        {title}
      </Text>
      {children}
    </BlockStack>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <InlineStack gap="200" wrap={false} blockAlign="start">
      <Box minWidth="8.5rem">
        <Text as="span" tone="subdued">
          {label}
        </Text>
      </Box>
      <Text as="span" breakWord>
        {value ?? "—"}
      </Text>
    </InlineStack>
  );
}

/**
 * Everything about one parcel, in a side panel over the table: who it is for, where it is, who
 * tracked it and why that changed, and which emails the customer got. Esc closes it; ↑/↓ step
 * through the table rows without closing.
 */
export default function ParcelPanel({
  trackerId,
  onClose,
  onPrev,
  onNext,
  onOpenParcel,
}: Props) {
  const [state, setState] = useState<{
    id: string;
    data?: ParcelDetail;
    error?: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<ParcelDetail>(
      `admin/tracking/parcels/${encodeURIComponent(trackerId)}`,
      {
        signal: controller.signal,
      },
    )
      .then(
        (data) =>
          !controller.signal.aborted && setState({ id: trackerId, data }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          id: trackerId,
          error:
            error instanceof ApiError
              ? error.message
              : "The parcel could not be loaded.",
        });
      });
    return () => controller.abort();
  }, [trackerId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = (e.target as HTMLElement)?.closest(
        "input, textarea, select",
      );
      if (e.key === "Escape") onClose();
      else if (!typing && e.key === "ArrowUp" && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (!typing && e.key === "ArrowDown" && onNext) {
        e.preventDefault();
        onNext();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onPrev, onNext]);

  const current = state?.id === trackerId ? state : null;
  const d = current?.data;
  const p = d?.parcel;
  const address = d?.customer?.shippingAddress;
  // Newest first: the question asked is almost always "where is it now?".
  const events = d ? [...d.timeline.events].reverse() : [];

  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/20" onClick={onClose} />
      <aside
        className="fixed right-0 top-0 z-40 h-full w-full max-w-[560px] overflow-y-auto bg-white shadow-2xl"
        aria-label="Parcel details"
      >
        <div className="sticky top-0 z-10 border-b border-gray-200 bg-white px-5 py-3">
          <InlineStack align="space-between" blockAlign="center" wrap={false}>
            <BlockStack gap="050">
              <Text as="h2" variant="headingMd">
                {p ? `Order ${p.orderName ?? "(unknown)"}` : "Parcel"}
              </Text>
              {p && (
                <Text as="span" tone="subdued" variant="bodySm">
                  {p.storeName ?? p.storeDomain}
                </Text>
              )}
            </BlockStack>
            <InlineStack gap="100" wrap={false}>
              <Button
                icon={ChevronUpIcon}
                accessibilityLabel="Previous parcel (↑)"
                disabled={!onPrev}
                onClick={onPrev}
                variant="tertiary"
              />
              <Button
                icon={ChevronDownIcon}
                accessibilityLabel="Next parcel (↓)"
                disabled={!onNext}
                onClick={onNext}
                variant="tertiary"
              />
              <Button
                icon={XIcon}
                accessibilityLabel="Close (Esc)"
                onClick={onClose}
                variant="tertiary"
              />
            </InlineStack>
          </InlineStack>
        </div>

        <Box padding="500">
          {!current && <SkeletonBodyText lines={12} />}
          {current?.error && (
            <Banner tone="critical" title="Couldn’t load this parcel">
              <p>{current.error}</p>
            </Banner>
          )}
          {d && p && (
            <BlockStack gap="500">
              <InlineStack gap="200" blockAlign="center">
                <Badge tone={viewTone(p.view)}>{viewLabel(p.view)}</Badge>
                <Text as="span" tone="subdued">
                  {p.lastEventAt
                    ? `Last update ${formatDate(p.lastEventAt)}`
                    : "No update from the carrier yet"}
                </Text>
              </InlineStack>
              {p.stopReason && (
                <Banner tone="warning" title="We stopped tracking this parcel">
                  <p>{reasonSentence(p.stopReason)}</p>
                </Banner>
              )}
              {d.customer?.orderCancelledAt && (
                <Banner tone="warning">
                  <p>
                    This order was cancelled on{" "}
                    {formatDate(d.customer.orderCancelledAt)}.
                  </p>
                </Banner>
              )}
              <InlineStack gap="200">
                {d.links.shopifyOrder && (
                  <Button
                    url={d.links.shopifyOrder}
                    target="_blank"
                    icon={ExternalIcon}
                  >
                    Open in Shopify
                  </Button>
                )}
                {d.links.trackPage && (
                  <Button
                    url={d.links.trackPage}
                    target="_blank"
                    icon={ExternalIcon}
                  >
                    Customer’s tracking page
                  </Button>
                )}
              </InlineStack>

              <Section title="Parcel">
                <Field
                  label="Tracking number"
                  value={<code>{p.trackingNumber}</code>}
                />
                <Field label="Carrier" value={p.carrierHint ?? p.carrierCode} />
                <Field label="Status" value={statusLabel(p.status)} />
                <Field
                  label="Expected delivery"
                  value={formatDate(p.estDeliveryDate, false)}
                />
                {p.deliveredAt && (
                  <Field label="Delivered" value={formatDate(p.deliveredAt)} />
                )}
                <Field label="Shipped" value={formatDate(p.createdAt)} />
                <Field label="Tracked by" value={providerLabel(p.provider)} />
              </Section>

              <Divider />
              <Section title="Customer">
                <Field
                  label="Name"
                  value={d.customer?.name ?? p.customerName}
                />
                <Field
                  label="Email"
                  value={d.customer?.email ?? p.customerEmail}
                />
                {address ? (
                  <Field
                    label="Ship to"
                    value={[
                      address.name,
                      address.address1,
                      address.address2,
                      [address.city, address.province, address.zip]
                        .filter(Boolean)
                        .join(" "),
                      address.country,
                      address.phone,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  />
                ) : (
                  <Text as="p" tone="subdued">
                    {d.customer
                      ? "No shipping address on the order."
                      : "Address unavailable (Shopify could not be reached for this store)."}
                  </Text>
                )}
              </Section>

              <Divider />
              <Section title={`Tracking updates (${events.length})`}>
                {events.length === 0 ? (
                  <Text as="p" tone="subdued">
                    No tracker found — the carrier has not sent any update yet.
                  </Text>
                ) : (
                  <ol className="border-l-2 border-gray-200 pl-4">
                    {events.map((e, i) => (
                      <li
                        key={`${e.occurredAt}-${i}`}
                        className="relative mb-3"
                      >
                        <span
                          className={`absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full ${
                            i === 0 ? "bg-green-600" : "bg-gray-300"
                          }`}
                        />
                        <Text
                          as="p"
                          fontWeight={i === 0 ? "semibold" : "regular"}
                        >
                          {e.message || statusLabel(e.status)}
                        </Text>
                        <Text as="p" tone="subdued" variant="bodySm">
                          {[formatDate(e.occurredAt), placeOf(e.location)]
                            .filter(Boolean)
                            .join(" · ")}
                        </Text>
                      </li>
                    ))}
                  </ol>
                )}
              </Section>

              <Divider />
              <Section title="Who tracked it">
                {d.subscriptions.length === 0 && (
                  <Text as="p" tone="subdued">
                    Not handed to any tracker yet.
                  </Text>
                )}
                {d.subscriptions.map((s, i) => (
                  <BlockStack key={i} gap="050">
                    <Text
                      as="p"
                      fontWeight={s.current ? "semibold" : "regular"}
                    >
                      {historyLine(s)}
                    </Text>
                    <Text as="p" tone="subdued" variant="bodySm">
                      {formatDate(s.activatedAt)}
                      {s.deactivatedAt
                        ? ` → ${formatDate(s.deactivatedAt)}`
                        : " → now"}
                      {s.reason ? ` · ${reasonSentence(s.reason)}` : ""}
                    </Text>
                  </BlockStack>
                ))}
              </Section>

              <Divider />
              <Section title={`Emails to the customer (${d.emails.length})`}>
                {d.emails.length === 0 && (
                  <Text as="p" tone="subdued">
                    No tracking email sent for this parcel.
                  </Text>
                )}
                {d.emails.map((e, i) => {
                  const badge = emailStatusBadge(e.status);
                  return (
                    <BlockStack key={i} gap="050">
                      <InlineStack gap="200" blockAlign="center">
                        <Text as="span">{templateLabel(e.template)}</Text>
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </InlineStack>
                      <Text as="p" tone="subdued" variant="bodySm">
                        {`${formatDate(e.createdAt)} · to ${e.to}`}
                        {e.error ? ` · ${e.error}` : ""}
                      </Text>
                    </BlockStack>
                  );
                })}
              </Section>

              {d.siblings.length > 0 && (
                <>
                  <Divider />
                  <Section title="Other parcels in this order">
                    {d.siblings.map((s) => (
                      <InlineStack key={s.id} gap="200" blockAlign="center">
                        <Button
                          variant="plain"
                          onClick={() => onOpenParcel(s.id)}
                        >
                          {s.trackingNumber}
                        </Button>
                        <Badge tone={viewTone(s.view)}>
                          {viewLabel(s.view)}
                        </Badge>
                      </InlineStack>
                    ))}
                  </Section>
                </>
              )}
            </BlockStack>
          )}
        </Box>
      </aside>
    </>
  );
}
