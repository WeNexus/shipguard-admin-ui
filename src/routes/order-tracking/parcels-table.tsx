import {
  IconButton,
  SBadge,
  SIcon,
  SLink,
  SParagraph,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  SText,
} from "../../components/ui";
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
  return (
    <>
      {/* min-h while loading: s-table centres its spinner on itself, so a table with no rows
          would draw it on top of the column headers. */}
      <div className={loading ? "min-h-60" : undefined}>
        <STable loading={loading}>
          <STableHeaderRow>
            <STableHeader listSlot="primary">Order</STableHeader>
            {showStore && <STableHeader listSlot="kicker">Store</STableHeader>}
            <STableHeader listSlot="labeled">Customer</STableHeader>
            <STableHeader listSlot="labeled">Tracking number</STableHeader>
            <STableHeader listSlot="inline">Status</STableHeader>
            <STableHeader listSlot="labeled">Latest update</STableHeader>
            <STableHeader listSlot="labeled">Expected delivery</STableHeader>
            <STableHeader listSlot="labeled">Tracked by</STableHeader>
            <STableHeader listSlot="labeled">Emails</STableHeader>
            <STableHeader listSlot="labeled">Shipped</STableHeader>
          </STableHeaderRow>
          <STableBody>
            {rows.map((r) => {
              const place = placeOf(r.lastEventLocation);
              // The row passes its click on to the order name's link, which is also what
              // keyboard users tab to.
              const linkId = `parcel-${r.id}`;
              return (
                <STableRow key={r.id} clickDelegate={linkId}>
                  <STableCell>
                    <span className="inline-flex items-center gap-1">
                      {/* s-table-row has no selected style, so an icon marks the open parcel. */}
                      {r.id === selectedId && (
                        <SIcon type="view" size="small" tone="info" />
                      )}
                      <SLink id={linkId} onClick={() => onOpen(r.id)}>
                        <SText fontWeight="semibold">
                          {r.orderName ?? "—"}
                        </SText>
                      </SLink>
                    </span>
                  </STableCell>
                  {showStore && (
                    <STableCell>{r.storeName ?? r.storeDomain}</STableCell>
                  )}
                  <STableCell>
                    <div>{r.customerName ?? "—"}</div>
                    <SText color="subdued">{r.customerEmail ?? ""}</SText>
                  </STableCell>
                  <STableCell>
                    <span className="inline-flex items-center gap-1">
                      <code className="text-xs">{r.trackingNumber}</code>
                      {/* Stop the click reaching the row, or copying would also open the panel. */}
                      <span onClick={(e) => e.stopPropagation()}>
                        <IconButton
                          variant="tertiary"
                          icon="clipboard"
                          label="Copy tracking number"
                          onClick={() =>
                            void navigator.clipboard?.writeText(
                              r.trackingNumber,
                            )
                          }
                        />
                      </span>
                    </span>
                    <div>
                      <SText color="subdued">
                        {r.carrierHint ?? r.carrierCode ?? ""}
                      </SText>
                    </div>
                  </STableCell>
                  <STableCell>
                    <SBadge tone={viewTone(r.view)}>{viewLabel(r.view)}</SBadge>
                  </STableCell>
                  <STableCell>
                    {r.lastEventAt ? (
                      <>
                        <div>{r.lastEventMessage || statusLabel(r.status)}</div>
                        <SText color="subdued">
                          {[timeAgo(r.lastEventAt), place]
                            .filter(Boolean)
                            .join(" · ")}
                        </SText>
                      </>
                    ) : (
                      <SText color="subdued">No update yet</SText>
                    )}
                  </STableCell>
                  <STableCell>
                    {formatDate(r.estDeliveryDate, false)}
                  </STableCell>
                  <STableCell>{providerLabel(r.provider)}</STableCell>
                  <STableCell>{r.emailsSent}</STableCell>
                  <STableCell>{formatDate(r.createdAt, false)}</STableCell>
                </STableRow>
              );
            })}
          </STableBody>
        </STable>
      </div>
      {!loading && rows.length === 0 && (
        <div className="flex justify-center py-10">
          <SParagraph color="subdued">
            No parcels match these filters.
          </SParagraph>
        </div>
      )}
    </>
  );
}
