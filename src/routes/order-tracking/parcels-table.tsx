import { Badge, Button, IndexTable, Text, Tooltip } from "@shopify/polaris";
import { ClipboardIcon } from "@shopify/polaris-icons";
import {
  formatDate,
  placeOf,
  providerLabel,
  statusLabel,
  timeAgo,
  viewLabel,
  viewTone,
} from "./labels";
import type { Parcel } from "./type";

interface Props {
  rows: Parcel[];
  loading: boolean;
  showStore: boolean;
  selectedId: string | null;
  onOpen: (id: string) => void;
}

/** One row per parcel (a tracking number on an order). Clicking a row opens the side panel. */
export default function ParcelsTable({
  rows,
  loading,
  showStore,
  selectedId,
  onOpen,
}: Props) {
  const headings = [
    { title: "Order" },
    ...(showStore ? [{ title: "Store" }] : []),
    { title: "Customer" },
    { title: "Tracking number" },
    { title: "Status" },
    { title: "Latest update" },
    { title: "Expected delivery" },
    { title: "Tracked by" },
    { title: "Emails" },
    { title: "Shipped" },
  ] as [{ title: string }, ...{ title: string }[]];

  return (
    <IndexTable
      resourceName={{ singular: "parcel", plural: "parcels" }}
      itemCount={rows.length}
      loading={loading}
      selectable={false}
      headings={headings}
      emptyState={
        <div className="py-10 text-center">
          <Text as="p" tone="subdued">
            No parcels match these filters.
          </Text>
        </div>
      }
    >
      {rows.map((r, i) => {
        const place = placeOf(r.lastEventLocation);
        return (
          <IndexTable.Row
            id={r.id}
            key={r.id}
            position={i}
            selected={r.id === selectedId}
            onClick={() => onOpen(r.id)}
          >
            <IndexTable.Cell>
              <Text as="span" fontWeight="semibold">
                {r.orderName ?? "—"}
              </Text>
            </IndexTable.Cell>
            {showStore && (
              <IndexTable.Cell>
                <Text as="span" variant="bodySm">
                  {r.storeName ?? r.storeDomain}
                </Text>
              </IndexTable.Cell>
            )}
            <IndexTable.Cell>
              <Text as="p">{r.customerName ?? "—"}</Text>
              <Text as="p" tone="subdued" variant="bodySm">
                {r.customerEmail ?? ""}
              </Text>
            </IndexTable.Cell>
            <IndexTable.Cell>
              <span className="inline-flex items-center gap-1">
                <code className="text-xs">{r.trackingNumber}</code>
                {/* Stop the click reaching the row, or copying would also open the panel. */}
                <span onClick={(e) => e.stopPropagation()}>
                  <Tooltip content="Copy">
                    <Button
                      variant="plain"
                      icon={ClipboardIcon}
                      accessibilityLabel="Copy tracking number"
                      onClick={() =>
                        void navigator.clipboard?.writeText(r.trackingNumber)
                      }
                    />
                  </Tooltip>
                </span>
              </span>
              <Text as="p" tone="subdued" variant="bodySm">
                {r.carrierHint ?? r.carrierCode ?? ""}
              </Text>
            </IndexTable.Cell>
            <IndexTable.Cell>
              <Badge tone={viewTone(r.view)}>{viewLabel(r.view)}</Badge>
            </IndexTable.Cell>
            <IndexTable.Cell>
              {r.lastEventAt ? (
                <>
                  <Text as="p">
                    {r.lastEventMessage || statusLabel(r.status)}
                  </Text>
                  <Text as="p" tone="subdued" variant="bodySm">
                    {[timeAgo(r.lastEventAt), place]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </>
              ) : (
                <Text as="span" tone="subdued">
                  No update yet
                </Text>
              )}
            </IndexTable.Cell>
            <IndexTable.Cell>
              {formatDate(r.estDeliveryDate, false)}
            </IndexTable.Cell>
            <IndexTable.Cell>{providerLabel(r.provider)}</IndexTable.Cell>
            <IndexTable.Cell>{r.emailsSent}</IndexTable.Cell>
            <IndexTable.Cell>{formatDate(r.createdAt, false)}</IndexTable.Cell>
          </IndexTable.Row>
        );
      })}
    </IndexTable>
  );
}
