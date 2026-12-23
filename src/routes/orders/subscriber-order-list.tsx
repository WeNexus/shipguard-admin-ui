import {
  IndexFilters,
  Pagination,
  SBadge,
  SEmptyState,
  SParagraph,
  SSection,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  SText,
  type TabItem,
} from "../../components/ui";
import { useEffect, useMemo, useState } from "react";
import { moneyFormater } from "../../utils/money-format";
import type { ProtectionOrders } from "./type";
import { DateTime } from "luxon";

const SubscriberOrderList = ({
  orders,
  withStoreName = false,
  loading = false,
  pagination,
  page = 1,
  setPage = () => {},
  setFilters = () => {},
  setQueryValue = () => {},
  queryValue,
}: {
  orders: ProtectionOrders;
  withStoreName?: boolean;
  loading?: boolean;
  pagination: Record<string, any>;
  page: number;
  setPage: Function;
  setFilters: Function;
  setQueryValue: Function;
  queryValue: string;
}) => {
  const [itemStrings] = useState(["All", "Protected", "Unprotected"]);

  const tabs: TabItem[] = itemStrings.map((item) => ({ content: item }));

  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (selected === 0) {
      setFilters("all");
    } else if (selected === 1) {
      setFilters("protected");
    } else {
      setFilters("unprotected");
    }
  }, [selected]);

  const rowMarkup = useMemo(() => {
    return orders?.map(
      ({
        id,
        orderName,
        channelName,
        protectionFee,
        orderAmount,
        fulfillmentStatus,
        orderDate,
        hasClaimRequest,
        hasPackageProtection,
        PackageProtectionClaimOrder,
        Store,
      }) => {
        const status = PackageProtectionClaimOrder?.map((i) => i.claimStatus);
        const claimStatus:
          "Requested" | "Processing" | "Canceled" | "Approved" = status?.every(
          (i) => i === "CANCEL",
        )
          ? "Canceled"
          : status?.every((i) => i === "REQUESTED")
            ? "Requested"
            : status?.every((i) => i === "APPROVE")
              ? "Approved"
              : "Processing";

        const formattedTime = DateTime.fromJSDate(new Date(orderDate), {
          zone: Store.timezoneId,
        }).toFormat("ff");
        const localTime = DateTime.fromJSDate(new Date(orderDate)).toFormat(
          "ff",
        );

        return (
          <STableRow key={id}>
            <STableCell>
              <SText fontWeight="bold">{orderName}</SText>
            </STableCell>
            {withStoreName && <STableCell>{Store.name}</STableCell>}
            <STableCell>
              {moneyFormater(protectionFee, Store.currencyCode)}
            </STableCell>
            <STableCell>
              {moneyFormater(orderAmount, Store.currencyCode)}
            </STableCell>
            <STableCell>
              <SBadge
                icon={hasPackageProtection ? "check-circle" : "incomplete"}
                tone={hasPackageProtection ? "success" : "critical"}
              >
                {hasPackageProtection ? "Protected" : "Non Protected"}
              </SBadge>
            </STableCell>
            <STableCell>
              <SBadge
                icon={
                  fulfillmentStatus === "PARTIALLY_FULFILLED"
                    ? "circle-dashed"
                    : fulfillmentStatus === "FULFILLED"
                      ? "check-circle"
                      : "incomplete"
                }
                tone={
                  fulfillmentStatus === "PARTIALLY_FULFILLED"
                    ? "warning"
                    : fulfillmentStatus === "FULFILLED"
                      ? "success"
                      : "caution"
                }
              >
                {/* In JS, not CSS: a `capitalize` class does not reach the badge's text. */}
                {fulfillmentStatus.charAt(0).toUpperCase() +
                  fulfillmentStatus.slice(1).toLowerCase()}
              </SBadge>
            </STableCell>

            <STableCell>
              {hasClaimRequest ? (
                <div className="flex gap-1">
                  <SBadge
                    icon={
                      claimStatus === "Requested"
                        ? "incomplete"
                        : claimStatus === "Approved"
                          ? "check-circle"
                          : "circle-dashed"
                    }
                    tone={
                      claimStatus === "Approved"
                        ? "success"
                        : claimStatus === "Canceled"
                          ? "critical"
                          : claimStatus === "Requested"
                            ? "warning"
                            : "info"
                    }
                  >
                    {claimStatus}
                  </SBadge>
                  <SBadge
                    tone={
                      claimStatus === "Approved"
                        ? "success"
                        : claimStatus === "Canceled"
                          ? "critical"
                          : claimStatus === "Requested"
                            ? "warning"
                            : "info"
                    }
                  >
                    {PackageProtectionClaimOrder?.length.toString()}
                  </SBadge>
                </div>
              ) : (
                "-"
              )}
            </STableCell>
            <STableCell>{channelName ?? "-"}</STableCell>
            <STableCell>{formattedTime}</STableCell>
            <STableCell>{localTime}</STableCell>
          </STableRow>
        );
      },
    );
  }, [orders, withStoreName]);

  return (
    <SSection padding="none" accessibilityLabel="Orders">
      <STable loading={loading}>
        <IndexFilters
          slot="filters"
          queryValue={queryValue}
          queryPlaceholder="Searching in Order Name"
          onQueryChange={(value: string) => setQueryValue(value)}
          tabs={tabs}
          selectedTab={selected}
          onSelectTab={setSelected}
        />
        <STableHeaderRow>
          <STableHeader listSlot="primary">Order</STableHeader>
          {withStoreName && <STableHeader>Store Name</STableHeader>}
          <STableHeader>Protection Fees</STableHeader>
          <STableHeader>Order Amount</STableHeader>
          <STableHeader>Order Status</STableHeader>
          <STableHeader>Fulfillment status</STableHeader>
          <STableHeader>Claim status</STableHeader>
          <STableHeader>Channel</STableHeader>
          <STableHeader>Order Date</STableHeader>
          <STableHeader>Local Time</STableHeader>
        </STableHeaderRow>
        <STableBody>{rowMarkup}</STableBody>
      </STable>
      {!loading && !orders?.length && (
        <SEmptyState heading="No items found">
          <SParagraph slot="subheading">
            Try changing the filters or search term
          </SParagraph>
        </SEmptyState>
      )}
      <Pagination
        page={page}
        totalPages={pagination?.totalPages}
        hasPrevious={pagination?.hasPrevPage}
        hasNext={pagination?.hasNextPage}
        onPrevious={() => setPage((prev: number) => prev - 1)}
        onNext={() => setPage((prev: number) => prev + 1)}
      />
    </SSection>
  );
};

export default SubscriberOrderList;
