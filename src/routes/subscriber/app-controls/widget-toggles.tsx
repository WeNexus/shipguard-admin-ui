import type { ComponentProps } from "react";
import type { IPackagePackageProtection } from "../type";
import { SettingToggle } from "./control-row";

/** Everything off and empty: what the disabled controls show until the store arrives. */
export const NOT_LOADED: IPackagePackageProtection = {
  storeId: "",
  enabled: false,
  cartWidgetPreselected: false,
  checkoutEnable: false,
  checkoutWidgetPreselected: false,
  storeFrontLog: false,
  productHideSwitch: false,
  productHideSelector: null,
  defaultSetting: true,
  cssSelector: null,
  position: null,
};

type ToggleText = Pick<
  ComponentProps<typeof SettingToggle>,
  "label" | "classicLabel" | "description" | "action" | "field"
>;

/** The plain on/off settings, shared by the Controls tab and the App Control card. */
const TOGGLES = {
  enabled: {
    label: "Show on cart",
    classicLabel: "Cart Widget Enable",
    description: "Customers can add protection from the cart.",
    action: "widgetEnable",
    field: "enabledSwitch",
  },
  cartWidgetPreselected: {
    label: "Auto protection",
    classicLabel: "Cart Auto Protection",
    description: "Protection starts selected. Customers can remove it.",
    action: "autoProtection",
    field: "cartWidgetPreselected",
  },
  checkoutEnable: {
    label: "Show at checkout",
    classicLabel: "Checkout Widget Enable",
    description: "Customers can add protection during checkout.",
    action: "checkoutEnable",
    field: "checkoutEnable",
  },
  checkoutWidgetPreselected: {
    label: "Auto protection",
    classicLabel: "Checkout Auto Protection",
    description: "Protection starts selected. Customers can remove it.",
    action: "checkoutWidgetPreselected",
    field: "checkoutWidgetPreselected",
  },
  storeFrontLog: {
    label: "Storefront log",
    classicLabel: "Store Front Log",
    description:
      "Sends widget logs to our server. The new widget doesn't send any yet.",
    action: "storeFrontLog",
    field: "storeFrontLog",
  },
} satisfies Partial<Record<keyof IPackagePackageProtection, ToggleText>>;

export function WidgetToggle({
  setting,
  settings,
  loading,
  onSaved,
}: {
  setting: keyof typeof TOGGLES;
  settings: IPackagePackageProtection;
  loading: boolean;
  onSaved: () => void;
}) {
  return (
    <SettingToggle
      {...TOGGLES[setting]}
      storeId={settings.storeId}
      value={!!settings[setting]}
      loading={loading}
      onSaved={onSaved}
    />
  );
}
