import { useEffect, useState } from "react";
import { SBadge, SBanner, SDivider, SStack } from "../../../components/ui";
import { apiFetch } from "../../../lib/api-client";
import type { IPackagePackageProtection } from "../type";
import SettingCard from "../widget-settings/shared/setting-card";
import type { WidgetSettingsData } from "../widget-settings/types";
import CustomWidgetSelector from "./custom-widget-selector";
import HideProduct from "./hide-product";
import Subscription from "./subscription";
import Suspend from "./suspend";
import Uninstall from "./uninstall";
import { NOT_LOADED, WidgetToggle } from "./widget-toggles";

/** `null` until known. A failed lookup stays `null`: it only drives a hint, so it is not an error. */
function useIsShopifyPlus(domain?: string): boolean | null {
  const [isPlus, setIsPlus] = useState<boolean | null>(null);

  useEffect(() => {
    if (!domain) return;
    const controller = new AbortController();
    apiFetch<WidgetSettingsData>("admin/subscribers/widget-settings", {
      query: { shop: domain },
      signal: controller.signal,
    })
      .then((data) => setIsPlus(data.isShopifyPlus))
      .catch(() => {});
    return () => controller.abort();
  }, [domain]);

  return isPlus;
}

const column = "flex min-w-0 flex-col gap-4";

/**
 * Controls tab — everything an admin can change on a store, grouped by what it affects.
 *
 * There is no loading skeleton: the real controls are drawn at once, disabled, so the page does not
 * jump when the data arrives (see Pending).
 */
const AppControls = ({
  domain,
  loading,
  packageProtection,
  store,
  setReFetch,
}: {
  domain?: string;
  loading: boolean;
  packageProtection: IPackagePackageProtection | null;
  store: any;
  setReFetch: any;
}) => {
  const isPlus = useIsShopifyPlus(domain);
  const onSaved = () => setReFetch((prev: boolean) => !prev);

  if (!loading && !store?.id) {
    return (
      <SBanner tone="critical" heading="Couldn't load this store">
        Refresh the page to try again.
      </SBanner>
    );
  }

  const settings = loading ? NOT_LOADED : packageProtection;
  const hasWidget = loading || !!settings?.storeId;
  // What every self-saving switch needs.
  const shared = { settings, loading, onSaved };

  return (
    <SStack gap="base">
      {!hasWidget && (
        <SBanner tone="info" heading="Widget not set up yet">
          This store has no widget settings, so there are no widget switches to
          show.
        </SBanner>
      )}

      {/* Sized by the space next to the sidebar, not the window. Three columns when they fit, so a
          switch never ends up a long way from its label. */}
      <div className="@container">
        <div className="grid items-start gap-4 @min-[48rem]:grid-cols-2 @min-[72rem]:grid-cols-3">
          {hasWidget && (
            <>
              <div className={column}>
                <SettingCard
                  icon="cart"
                  title="Cart widget"
                  subtitle="Protection offer on the cart page"
                >
                  <WidgetToggle setting="enabled" {...shared} />
                  <WidgetToggle setting="cartWidgetPreselected" {...shared} />
                  <SDivider />
                  <CustomWidgetSelector
                    packageProtection={settings}
                    loading={loading}
                    onSaved={onSaved}
                  />
                </SettingCard>
              </div>

              <div className={column}>
                <SettingCard
                  icon="credit-card"
                  title="Checkout widget"
                  // Swapped in place, not added as a line: this answer arrives after the page.
                  subtitle={
                    isPlus === false
                      ? "No effect: this store isn't on Plus"
                      : "Protection offer at checkout"
                  }
                  action={<SBadge>Shopify Plus only</SBadge>}
                >
                  <WidgetToggle setting="checkoutEnable" {...shared} />
                  <WidgetToggle
                    setting="checkoutWidgetPreselected"
                    {...shared}
                  />
                </SettingCard>

                <SettingCard
                  icon="store"
                  title="Storefront"
                  subtitle="Fixes and debugging on the merchant's store"
                >
                  <HideProduct
                    packageProtection={settings}
                    loading={loading}
                    onSaved={onSaved}
                  />
                  <SDivider />
                  <WidgetToggle setting="storeFrontLog" {...shared} />
                </SettingCard>
              </div>
            </>
          )}

          {/* In the two-column layout these two sit side by side under the widget cards. */}
          <div className="grid min-w-0 items-start gap-4 @min-[48rem]:col-span-2 @min-[48rem]:grid-cols-2 @min-[72rem]:col-span-1 @min-[72rem]:grid-cols-1">
            <SettingCard
              icon="money"
              title="Plan"
              subtitle="What this store can subscribe to"
            >
              <Subscription domain={domain} setReFetch={setReFetch} />
            </SettingCard>

            <SettingCard
              icon="alert-triangle"
              title="Danger zone"
              subtitle="These cut off the merchant's access to the app"
            >
              <Suspend
                store={store}
                loading={loading}
                setReFetch={setReFetch}
              />
              <SDivider />
              <Uninstall store={store} loading={loading} onSaved={onSaved} />
            </SettingCard>
          </div>
        </div>
      </div>
    </SStack>
  );
};

export default AppControls;
