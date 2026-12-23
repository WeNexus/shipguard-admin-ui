import {
  SBadge,
  SBanner,
  SButton,
  SDivider,
  SHeading,
  SLink,
  SParagraph,
  SStack,
  SText,
  SkeletonText,
} from "../../components/ui";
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
    <SStack gap="small-200">
      <SHeading>{title}</SHeading>
      {children}
    </SStack>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <div className="w-34 shrink-0">
        <SText color="subdued">{label}</SText>
      </div>
      <div className="min-w-0 break-words">
        <SText>{value ?? "—"}</SText>
      </div>
    </div>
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
        className="fixed right-0 top-0 z-40 h-full w-full max-w-[560px] overflow-y-auto bg-pui-surface shadow-pui-popover sm:rounded-l-pui-section"
        aria-label="Parcel details"
      >
        <div className="sticky top-0 z-10 border-b border-pui-border-subdued bg-pui-surface px-5 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <SHeading>
                {p ? `Order ${p.orderName ?? "(unknown)"}` : "Parcel"}
              </SHeading>
              {p && (
                <SText color="subdued">{p.storeName ?? p.storeDomain}</SText>
              )}
            </div>
            <div className="flex shrink-0 gap-1">
              <SButton
                icon="chevron-up"
                accessibilityLabel="Previous parcel (↑)"
                disabled={!onPrev}
                onClick={onPrev}
                variant="tertiary"
              />
              <SButton
                icon="chevron-down"
                accessibilityLabel="Next parcel (↓)"
                disabled={!onNext}
                onClick={onNext}
                variant="tertiary"
              />
              <SButton
                icon="x"
                accessibilityLabel="Close (Esc)"
                onClick={onClose}
                variant="tertiary"
              />
            </div>
          </div>
        </div>

        <div className="p-5" aria-busy={!current}>
          {!current && <SkeletonText lines={12} />}
          {current?.error && (
            <SBanner tone="critical" heading="Couldn’t load this parcel">
              {current.error}
            </SBanner>
          )}
          {d && p && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2">
                <SBadge tone={viewTone(p.view)}>{viewLabel(p.view)}</SBadge>
                <SText color="subdued">
                  {p.lastEventAt
                    ? `Last update ${formatDate(p.lastEventAt)}`
                    : "No update from the carrier yet"}
                </SText>
              </div>
              {p.stopReason && (
                <SBanner
                  tone="warning"
                  heading="We stopped tracking this parcel"
                >
                  {reasonSentence(p.stopReason)}
                </SBanner>
              )}
              {d.customer?.orderCancelledAt && (
                <SBanner tone="warning">
                  {`This order was cancelled on ${formatDate(d.customer.orderCancelledAt)}.`}
                </SBanner>
              )}
              <div className="flex flex-wrap gap-2">
                {d.links.shopifyOrder && (
                  <SButton
                    href={d.links.shopifyOrder}
                    target="_blank"
                    icon="external"
                  >
                    Open in Shopify
                  </SButton>
                )}
                {d.links.trackPage && (
                  <SButton
                    href={d.links.trackPage}
                    target="_blank"
                    icon="external"
                  >
                    Customer’s tracking page
                  </SButton>
                )}
              </div>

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

              <SDivider />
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
                  <SParagraph color="subdued">
                    {d.customer
                      ? "No shipping address on the order."
                      : "Address unavailable (Shopify could not be reached for this store)."}
                  </SParagraph>
                )}
              </Section>

              <SDivider />
              <Section title={`Tracking updates (${events.length})`}>
                {events.length === 0 ? (
                  <SParagraph color="subdued">
                    No tracker found — the carrier has not sent any update yet.
                  </SParagraph>
                ) : (
                  <ol className="ml-1.5 border-l-2 border-pui-border pl-4">
                    {events.map((e, i) => (
                      <li
                        key={`${e.occurredAt}-${i}`}
                        className="relative mb-3"
                      >
                        <span
                          className={`absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full ${
                            i === 0 ? "bg-pui-success" : "bg-pui-border-control"
                          }`}
                        />
                        <SParagraph fontWeight={i === 0 ? "semibold" : "base"}>
                          {e.message || statusLabel(e.status)}
                        </SParagraph>
                        <SParagraph color="subdued" fontSize="small">
                          {[formatDate(e.occurredAt), placeOf(e.location)]
                            .filter(Boolean)
                            .join(" · ")}
                        </SParagraph>
                      </li>
                    ))}
                  </ol>
                )}
              </Section>

              <SDivider />
              <Section title="Who tracked it">
                {d.subscriptions.length === 0 && (
                  <SParagraph color="subdued">
                    Not handed to any tracker yet.
                  </SParagraph>
                )}
                {d.subscriptions.map((s, i) => (
                  <div key={i}>
                    <SParagraph fontWeight={s.current ? "semibold" : "base"}>
                      {historyLine(s)}
                    </SParagraph>
                    <SParagraph color="subdued" fontSize="small">
                      {formatDate(s.activatedAt)}
                      {s.deactivatedAt
                        ? ` → ${formatDate(s.deactivatedAt)}`
                        : " → now"}
                      {s.reason ? ` · ${reasonSentence(s.reason)}` : ""}
                    </SParagraph>
                  </div>
                ))}
              </Section>

              <SDivider />
              <Section title={`Emails to the customer (${d.emails.length})`}>
                {d.emails.length === 0 && (
                  <SParagraph color="subdued">
                    No tracking email sent for this parcel.
                  </SParagraph>
                )}
                {d.emails.map((e, i) => {
                  const badge = emailStatusBadge(e.status);
                  return (
                    <div key={i}>
                      <div className="flex flex-wrap items-center gap-2">
                        <SText>{templateLabel(e.template)}</SText>
                        <SBadge tone={badge.tone}>{badge.label}</SBadge>
                      </div>
                      <SParagraph color="subdued" fontSize="small">
                        {`${formatDate(e.createdAt)} · to ${e.to}`}
                        {e.error ? ` · ${e.error}` : ""}
                      </SParagraph>
                    </div>
                  );
                })}
              </Section>

              {d.siblings.length > 0 && (
                <>
                  <SDivider />
                  <Section title="Other parcels in this order">
                    {d.siblings.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <SLink onClick={() => onOpenParcel(s.id)}>
                          {s.trackingNumber}
                        </SLink>
                        <SBadge tone={viewTone(s.view)}>
                          {viewLabel(s.view)}
                        </SBadge>
                      </div>
                    ))}
                  </Section>
                </>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
