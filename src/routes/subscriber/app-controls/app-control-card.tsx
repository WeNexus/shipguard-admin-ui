import type { IPackagePackageProtection } from "../type";
import { ClassicLook } from "./control-switch";
import CustomWidgetSelector from "./custom-widget-selector";
import HideProduct from "./hide-product";
import Subscription from "./subscription";
import Suspend from "./suspend";
import Uninstall from "./uninstall";
import { NOT_LOADED, WidgetToggle } from "./widget-toggles";

/**
 * The familiar blue App Control card, for flipping a switch without leaving the Orders tab. Same
 * controls as the Controls tab, drawn in the classic look (see ClassicLook).
 */
const AppControlCard = ({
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
  const onSaved = () => setReFetch((prev: boolean) => !prev);

  // Nothing to control when the store itself did not load.
  if (!loading && !store?.id) return null;

  const settings = loading ? NOT_LOADED : packageProtection;
  const hasWidget = loading || !!settings?.storeId;
  const shared = { settings, loading, onSaved };
  const column = "flex min-w-0 flex-col gap-2";

  return (
    <ClassicLook.Provider value={true}>
      <section
        aria-label="App Control"
        className="rounded-pui-section bg-[#b6d6ff] p-4 shadow-pui-section"
      >
        <h2 className="mb-3 text-lg font-semibold text-pui-text">
          App Control
        </h2>

        {/* Sized by the space next to the sidebar, not the window, with the same steps as the
            Controls tab. At two columns the subscription goes full width underneath. */}
        <div className="@container">
          <div className="grid gap-y-2 @min-[48rem]:grid-cols-2 @min-[72rem]:grid-cols-3">
            <div className={`${column} @min-[48rem]:pr-6`}>
              {hasWidget ? (
                <>
                  <WidgetToggle setting="enabled" {...shared} />
                  <WidgetToggle setting="cartWidgetPreselected" {...shared} />
                  <WidgetToggle setting="checkoutEnable" {...shared} />
                  <WidgetToggle
                    setting="checkoutWidgetPreselected"
                    {...shared}
                  />
                  <WidgetToggle setting="storeFrontLog" {...shared} />
                </>
              ) : (
                <p className="text-sm text-pui-text">
                  This store has no widget settings yet.
                </p>
              )}
            </div>
            <div
              className={`${column} border-black/15 @min-[48rem]:border-l @min-[48rem]:pl-6 @min-[72rem]:pr-6`}
            >
              {hasWidget && (
                <>
                  <HideProduct
                    packageProtection={settings}
                    loading={loading}
                    onSaved={onSaved}
                  />
                  <CustomWidgetSelector
                    packageProtection={settings}
                    loading={loading}
                    onSaved={onSaved}
                  />
                </>
              )}
              <Suspend
                store={store}
                loading={loading}
                setReFetch={setReFetch}
              />
              <Uninstall store={store} loading={loading} onSaved={onSaved} />
            </div>
            <div className="mt-2 min-w-0 border-black/15 @min-[48rem]:col-span-2 @min-[72rem]:col-span-1 @min-[72rem]:mt-0 @min-[72rem]:border-l @min-[72rem]:pl-6">
              <div className="rounded-pui-control bg-pui-surface p-4">
                <h3 className="mb-2 text-base font-semibold text-pui-text">
                  Subscription
                </h3>
                <Subscription domain={domain} setReFetch={setReFetch} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </ClassicLook.Provider>
  );
};

export default AppControlCard;
