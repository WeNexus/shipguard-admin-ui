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
  type TabItem,
} from "../../components/ui";
import { useState, useMemo, useEffect } from "react";
import { moneyFormater } from "../../utils/money-format";
import SwitchButton from "../../components/common/switch-button";
import type { StoreRecordList } from "./type";
import { apiFetch } from "../../lib/api-client";
import { Link } from "react-router";

const SubscriberList = ({
  stores,
  loading,
  pagination,
  page = 1,
  setPage = () => {},
  setFilters = () => {},
  setQueryValue = () => {},
  setReFetch = () => {},
  queryValue,
}: {
  stores: StoreRecordList;
  loading: boolean;
  pagination: Record<string, any>;
  page: number;
  setPage: Function;
  setFilters: Function;
  setQueryValue: Function;

  setReFetch: Function;
  queryValue: string;
}) => {
  const [itemStrings] = useState(["All", "Active", "Inactive"]);

  const tabs: TabItem[] = itemStrings.map((item) => ({ content: item }));
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (selected === 0) {
      setFilters("all");
    } else if (selected === 1) {
      setFilters("active");
    } else {
      setFilters("inactive");
    }
  }, [selected]);

  const handleStatusSwitch = (id: string, development: boolean) => {
    const formData = new FormData();
    formData.append("storeId", id);
    formData.append("development", development.toString());
    formData.append("action", "updateStore");

    apiFetch("admin/api/subscriber", { method: "POST", body: formData })
      .then((data) => {
        if (data.success) {
          setReFetch((prev: boolean) => !prev);
        } else {
          console.error(data.error);
        }
      })
      .catch((err) => {
        console.error("Error updating store status:", err);
      });
  };

  const orders = useMemo(() => {
    return stores?.map((store) => {
      const totalOrders = store.PackageProtectionOrders.length;
      const protectedOrders = store.PackageProtectionOrders.filter(
        (e) => e.hasPackageProtection,
      ).length;
      const unProtectedOrders =
        store.PackageProtectionOrders.length - protectedOrders;
      const revenue = store.PackageProtectionOrders?.reduce((sum, order) => {
        return order.hasPackageProtection
          ? sum + parseFloat(order.orderAmount)
          : sum;
      }, 0).toFixed(2);
      const insuranceEarning = store.PackageProtectionOrders.reduce(
        (a, b) => a + parseFloat(b.protectionFee),
        0,
      ).toFixed(2);

      const conversionRate = isNaN((protectedOrders / totalOrders) * 100)
        ? 0
        : (protectedOrders / totalOrders) * 100;
      // Optional-chained: `Country` is nullable by construction (a store whose Shopify profile
      // has not synced has no country). An unguarded read threw inside this useMemo, which
      // white-screened the entire Subscribers page.
      const country = store.Timezone?.Country?.name ?? "—";

      return {
        id: store.id,
        domain: store.domain,
        storeName: store.name,
        plan: <SBadge tone="critical">{"Free"}</SBadge>,
        totalOrders: totalOrders,
        totalProtectionOrders: protectedOrders,
        totalUnprotectionOrders: unProtectedOrders,
        revenue: moneyFormater(revenue, store.currencyCode),
        insuranceEarning: moneyFormater(insuranceEarning, store.currencyCode),
        conversionRate: conversionRate.toFixed(2),
        country: country,
        storePlan: store.plan,
        status: (
          <SwitchButton
            switchOn={!store.development}
            handleSwitch={() =>
              handleStatusSwitch(store.id, !store.development)
            }
          />
        ),
        createdAt: new Date(store.createdAt).toDateString(),
      };
    });
  }, [stores]);

  const rowMarkup = orders?.map(
    ({
      id,
      plan,
      domain,
      status,
      country,
      revenue,
      storeName,
      createdAt,
      storePlan,
      totalOrders,
      conversionRate,
      insuranceEarning,
      totalProtectionOrders,
      totalUnprotectionOrders,
    }) => (
      <STableRow key={id}>
        <STableCell>
          <Link
            to={`${domain}`}
            className="font-semibold text-pui-link hover:underline"
          >
            {storeName}
          </Link>
        </STableCell>
        <STableCell>{plan}</STableCell>
        <STableCell>{totalOrders}</STableCell>
        <STableCell>{totalProtectionOrders}</STableCell>
        <STableCell>{totalUnprotectionOrders}</STableCell>
        <STableCell>{revenue}</STableCell>
        <STableCell>{insuranceEarning}</STableCell>
        <STableCell>{conversionRate} % </STableCell>
        <STableCell>{storePlan}</STableCell>
        <STableCell>{country}</STableCell>
        <STableCell>{createdAt}</STableCell>
        <STableCell>{status}</STableCell>
      </STableRow>
    ),
  );

  return (
    <SSection padding="none" accessibilityLabel="Subscribers">
      <STable loading={loading}>
        <IndexFilters
          slot="filters"
          queryValue={queryValue}
          queryPlaceholder="Searching in Store Name"
          onQueryChange={(value: string) => setQueryValue(value)}
          tabs={tabs}
          selectedTab={selected}
          onSelectTab={setSelected}
        />
        <STableHeaderRow>
          <STableHeader listSlot="primary">Store Name</STableHeader>
          <STableHeader>Plan</STableHeader>
          <STableHeader>Total Orders</STableHeader>
          <STableHeader>Protected Order</STableHeader>
          <STableHeader>Unprotected Order</STableHeader>
          <STableHeader>Secured Revenue</STableHeader>
          <STableHeader>Insurance Earning</STableHeader>
          <STableHeader>Conversion Rate</STableHeader>
          <STableHeader>Shopify Status</STableHeader>
          <STableHeader>Country</STableHeader>
          <STableHeader>Installed At</STableHeader>
          <STableHeader>Status</STableHeader>
        </STableHeaderRow>
        <STableBody>{rowMarkup}</STableBody>
      </STable>
      {!loading && orders.length === 0 && (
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

export default SubscriberList;
