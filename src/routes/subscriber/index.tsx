import { Page, SBadge, SIcon } from "../../components/ui";
import SubscriberOrderList from "../orders/subscriber-order-list";
import { STATUS } from "../shop-validator/labels";
import SubscriberDetailsCart from "./subscriber-details-card";
import AppControls from "./app-controls";
import AppControlCard from "./app-controls/app-control-card";
import WidgetSettings from "./widget-settings";
import AppSubscription from "./app-subscription";
import Product from "./product";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { apiFetch } from "../../lib/api-client";
import type { IPackagePackageProtection, ProtectionOrderList } from "./type";
import useDebounce from "../../hooks/debounce";

/**
 * The id is the `?tab=` value, so a section can be linked to and survives a refresh. The first one
 * opens when there is no `?tab=`.
 */
const TABS = [
  { id: "orders", content: "Orders" },
  { id: "widget-settings", content: "Widget settings" },
  { id: "billing", content: "Billing" },
  { id: "product", content: "Product" },
  { id: "controls", content: "Controls" },
];

/**
 * Underlined row, the same look as the merchant app's Requests tabs. Not the pill `Tabs`: sections
 * have pill tabs of their own, and two pill rows would read as one level.
 */
const StoreTabs = ({ selectedTab }: { selectedTab: string }) => (
  <nav
    aria-label="Store sections"
    className="flex flex-wrap gap-1 border-b border-pui-border"
  >
    {TABS.map((tab, index) => (
      <Link
        key={tab.id}
        to={{ search: index === 0 ? "" : `?tab=${tab.id}` }}
        replace
        aria-current={tab.id === selectedTab ? "page" : undefined}
        className={`-mb-px inline-flex items-center border-b-[3px] px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-pui-focus ${
          tab.id === selectedTab
            ? "border-pui-text text-pui-text"
            : "border-transparent text-pui-text-subdued hover:text-pui-text"
        }`}
      >
        {tab.content}
      </Link>
    ))}
  </nav>
);

const Subscriber = () => {
  const [params] = useSearchParams();
  const selectedTab = (TABS.find((t) => t.id === params.get("tab")) ?? TABS[0])
    .id;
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

  const status = STATUS[store?.appStatus as keyof typeof STATUS];

  return (
    <Page
      // From `store`, not `orders[0]`: a store with zero orders — or any active filter/search
      // that returns no rows — used to show the generic fallback even though the response
      // carries the real name.
      title={store?.name ?? "Subscriber Details"}
      back={{ label: "Subscribers", href: "/subscribers" }}
      fullWidth
      badge={status && <SBadge tone={status.tone}>{status.label}</SBadge>}
      actions={
        <a
          href={`https://${domain}`}
          target="_blank"
          rel="noopener noreferrer"
          title={domain}
          aria-label={`Visit ${domain} (opens in a new tab)`}
          className="block max-w-32 truncate rounded-sm text-xs text-pui-text-subdued underline decoration-pui-border underline-offset-2 hover:text-pui-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pui-focus sm:max-w-72"
        >
          {/* On a phone the domain would push the store name out of the top bar. */}
          <span className="sm:hidden" aria-hidden="true">
            <SIcon type="external" />
          </span>
          <span className="hidden sm:inline">{domain}</span>
        </a>
      }
    >
      <StoreTabs selectedTab={selectedTab} />

      {selectedTab === "controls" ? (
        <AppControls
          domain={domain}
          loading={loading}
          packageProtection={packageProtection}
          store={store}
          setReFetch={setReFetch}
        />
      ) : selectedTab === "widget-settings" ? (
        <WidgetSettings domain={domain} />
      ) : selectedTab === "billing" ? (
        <AppSubscription domain={domain} />
      ) : selectedTab === "product" ? (
        <Product domain={domain} />
      ) : (
        <>
          <AppControlCard
            domain={domain}
            loading={loading}
            packageProtection={packageProtection}
            store={store}
            setReFetch={setReFetch}
          />
          <SubscriberDetailsCart
            stats={stats}
            moneyFormat={
              orders[0]?.Store.currencyCode ?? store?.currencyCode ?? ""
            }
          />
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
