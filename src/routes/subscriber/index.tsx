import { Page, SLink, SSection, SText } from "../../components/ui";
import SubscriberOrderList from "../orders/subscriber-order-list";
import SubscriberDetailsCart from "./subscriber-details-card";
import AppControlCard from "./app-control-card";
import WidgetSettings from "./widget-settings";
import AppSubscription from "./app-subscription";
import Product from "./product";
import SubscriberTabSelect, {
  type SubscriberTabId,
} from "./subscriber-tab-select";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { apiFetch } from "../../lib/api-client";
import type { IPackagePackageProtection, ProtectionOrderList } from "./type";
import useDebounce from "../../hooks/debounce";

const Subscriber = () => {
  const [selectedTab, setSelectedTab] = useState<SubscriberTabId>("order");
  // The route param is the store DOMAIN, not an id. It was named `storeId` here and in the old API,
  // which is why the backend endpoint was renamed to `?domain=` (Phase 14) — see the note below.
  const { domain } = useParams<{ domain: string }>();
  const [reFetch, setReFetch] = useState<boolean>(false);

  const [orders, setOrders] = useState<ProtectionOrderList>([]);
  const [stats, setStats] = useState<any>({});
  const [store, setStore] = useState<any>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [pagination, setPagination] = useState<any>({});
  const [page, setPage] = useState<number>(1);
  const [filters, setFilters] = useState<string>("all");
  const [queryValue, setQueryValue] = useState("");
  const searchTerm = useDebounce(queryValue, 700);
  const [packageProtection, setPackageProtection] =
    useState<IPackagePackageProtection>({} as IPackagePackageProtection);

  useEffect(() => {
    // The old Remix route was the `admin.api.$` splat — `GET /admin/api?storeId=<DOMAIN>`, where the
    // param was a misnomer (the loader did `findFirst({ where: { domain } })`). The new backend exposes
    // it honestly as `subscriber-detail?domain=`. `POST /admin/api` is the LOGIN endpoint now, so the
    // old shape could not have been kept even if we wanted to.
    apiFetch("admin/api/subscriber-detail", {
      query: { domain, page, limit: 50, filter: filters, searchTerm },
    })
      .then((res) => {
        setStore(res.store);
        setOrders(res.orders);
        setPackageProtection(res.packageProtection);
        setStats(res.stats);
        setPagination(res.pagination);
        setLoading(false);
      })
      .catch((err) => {
        setOrders([]);
        setPagination({});
        setStats({});
        setLoading(false);

        console.error("Error fetching subscriber data:", err);
      });
  }, [domain, reFetch, page, filters, searchTerm]);

  useEffect(() => {
    setPage(1);
  }, [filters, searchTerm]);

  return (
    <Page
      // From `store`, not `orders[0]`: a store with zero orders — or any active filter/search
      // that returns no rows — used to show the generic fallback even though the response
      // carries the real name.
      title={store?.name ?? "Subscriber Details"}
      // A hash link, not a full page load: a reload throws away the token-bearing SPA state
      // and re-runs bootstrap for no reason. Keeps the hash router + GitHub Pages base path.
      back={{ label: "Subscribers", href: "#/subscribers" }}
      fullWidth
      actions={
        <SubscriberTabSelect
          selectedTab={selectedTab}
          onSelect={setSelectedTab}
        />
      }
    >
      <SText>
        Store domain:{" "}
        <SLink href={`https://${domain}`} target="_blank">
          {domain}
        </SLink>
      </SText>

      {selectedTab === "widget-settings" ? (
        <WidgetSettings domain={domain} />
      ) : selectedTab === "app-subscription" ? (
        <AppSubscription domain={domain} />
      ) : selectedTab === "product" ? (
        <Product domain={domain} />
      ) : selectedTab !== "order" ? (
        <SSection>
          <div className="p-6 text-center">
            <SText color="subdued" fontSize="large" fontWeight="semibold">
              Coming Soon
            </SText>
          </div>
        </SSection>
      ) : (
        <>
          <div className="grid gird-cols-2 md:grid-cols-6 lg:grid-cols-11 xl:grid-cols-7 gap-4 ">
            <div className="col-span-1 md:col-span-6 lg:col-span-7 xl:col-span-5">
              <SubscriberDetailsCart
                stats={stats}
                moneyFormat={
                  orders[0]?.Store.currencyCode ?? store?.currencyCode ?? ""
                }
              />
            </div>
            <div className="col-span-1 md:col-span-6 lg:col-span-4 xl:col-span-2">
              <AppControlCard
                packageProtection={packageProtection}
                setReFetch={setReFetch}
                store={store}
              />
            </div>
          </div>
          <SubscriberOrderList
            orders={orders}
            pagination={pagination}
            loading={loading}
            setPage={setPage}
            page={page}
            setFilters={setFilters}
            setQueryValue={setQueryValue}
            queryValue={queryValue}
          />
        </>
      )}
    </Page>
  );
};

export default Subscriber;
