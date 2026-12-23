import { useId, useState } from "react";
import {
  SBadge,
  SChip,
  SDivider,
  Select,
  SHeading,
  SIcon,
  SParagraph,
  SStack,
  SText,
  TextField,
} from "../../../components/ui";
import SettingCard from "./shared/setting-card";
import TwoColumnLayout from "./shared/two-column-layout";
import InsurancePricing from "./shared/insurance-pricing";
import FulfillmentRule from "./shared/fulfillment-rule";
import ProductExclusions from "./shared/product-exclusions";
import ClassicContent from "./shared/classic-content";
import IconPicker from "./shared/icon-picker";
import ColorField from "./shared/color-field";
import CollapsibleSection from "./shared/collapsible-section";
import {
  ReadOnlyCheckbox,
  ReadOnlyChoiceList,
} from "./shared/read-only-choices";
import type { ButtonStyle, WidgetSettingsData } from "./types";
import { currencySymbol } from "./copy";

const FONT_WEIGHT_OPTIONS = [
  { label: "Normal", value: "normal" },
  { label: "Bold", value: "bold" },
  { label: "Light", value: "lighter" },
];

const TEMPLATES = [
  {
    value: "template-2",
    label: "Standard widgets",
    tag: "Button",
    image:
      "https://res.cloudinary.com/derskbgjq/image/upload/q_auto/f_auto/v1775553525/Screenshot_from_2026-04-07_15-17-57-removebg-preview_n389fz.png",
  },
  {
    value: "template-1",
    label: "Classic widgets",
    tag: "Toggle",
    image:
      "https://res.cloudinary.com/derskbgjq/image/upload/q_auto/f_auto/v1775543614/Screenshot_from_2026-04-07_12-07-09_py6lj6.png",
  },
] as const;

const FontFields = ({
  fontSize,
  fontWeight,
}: {
  fontSize: string;
  fontWeight: string;
}) => (
  <div className="grid grid-cols-2 gap-3">
    <TextField
      label="Font Size"
      type="number"
      suffix="px"
      value={fontSize}
      autoComplete="off"
      readOnly
    />
    <Select
      label="Font Weight"
      options={FONT_WEIGHT_OPTIONS}
      value={fontWeight}
      disabled
    />
  </div>
);

// Polaris web components have no slider, so this is a native one drawn like a disabled field.
const RadiusSlider = ({ value, max }: { value: number; max: number }) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-1 font-pui text-[13px] leading-5 tracking-[-0.13px] text-pui-text-disabled">
      <label htmlFor={id} className="font-medium">
        Button Radius
      </label>
      <div className="flex items-center gap-3">
        <span>0px</span>
        <input
          id={id}
          type="range"
          min={0}
          max={max}
          value={value}
          title={String(value)}
          disabled
          readOnly
          className="h-1 min-w-0 flex-1 cursor-not-allowed appearance-none rounded-full bg-pui-border [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-pui-text-disabled [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-pui-text-disabled"
        />
        <span>{max === 100 ? 40 : max}px</span>
      </div>
    </div>
  );
};

const ButtonColors = ({ button }: { button: ButtonStyle }) => (
  <>
    <div className="grid grid-cols-2 gap-3">
      <ColorField label="Button Color" value={button.buttonColor ?? ""} />
      <ColorField label="Border Color" value={button.borderColor ?? ""} />
    </div>
    <RadiusSlider value={button.borderRadius ?? 0} max={24} />
  </>
);

const TemplateSelector = ({ value }: { value: string }) => (
  <SettingCard
    icon="apps"
    title="Choose a widget template"
    subtitle="Select how protection appears at checkout"
  >
    <div className="grid grid-cols-2 gap-3">
      {TEMPLATES.map((template) => {
        const selected = template.value === value;
        return (
          <div
            key={template.value}
            className={`relative overflow-hidden rounded-pui-control border-2 ${
              selected ? "border-pui-text" : "border-pui-border-subdued"
            }`}
          >
            {selected && (
              // `s-icon` is always dark, so the pair is drawn light and inverted.
              <div className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-pui-surface invert">
                <SIcon type="check" size="small" />
              </div>
            )}
            <div className="flex h-28 items-center justify-center bg-pui-surface-subdued p-2">
              <img
                src={template.image}
                alt={template.label}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between border-t border-pui-border-subdued p-2">
              <SText fontWeight="medium">{template.label}</SText>
              <SBadge>{template.tag}</SBadge>
            </div>
          </div>
        );
      })}
    </div>
  </SettingCard>
);

type StandardSection = "protected" | "regular" | "viewCart";

const StandardContent = ({ cart }: { cart: WidgetSettingsData["cart"] }) => {
  const [open, setOpen] = useState<StandardSection | null>(null);
  const toggle = (section: StandardSection) =>
    setOpen((current) => (current === section ? null : section));
  const { protectedCheckoutButton: protectedBtn } = cart;
  const regular = cart.regularCheckoutButton;
  const viewCart = cart.viewCartButton;

  return (
    <SettingCard
      icon="button-press"
      title="Content"
      subtitle="Customize Standard Widget Content"
    >
      <SStack gap="small">
        <CollapsibleSection
          id="standard-protected-checkout"
          icon="shield-check-mark"
          title="Protected Checkout Button"
          open={open === "protected"}
          onToggle={() => toggle("protected")}
        >
          <SStack gap="base">
            <TextField
              label="Button Text"
              value={protectedBtn.buttonText}
              maxLength={60}
              helpText="Use the {{price}} variable to show real Shipping Protection price"
              autoComplete="off"
              readOnly
            />
            <TextField
              label="Upsell Description (Optional)"
              value={protectedBtn.description}
              maxLength={70}
              autoComplete="off"
              readOnly
            />
            <SDivider />
            <FontFields
              fontSize={protectedBtn.fontSize}
              fontWeight={protectedBtn.fontWeight}
            />
            <FontFields
              fontSize={protectedBtn.descriptionFontSize}
              fontWeight={protectedBtn.descriptionFontWeight}
            />
            <div className="grid grid-cols-2 gap-3">
              <ColorField label="Text Color" value={protectedBtn.textColor} />
              <ColorField
                label="Background Color"
                value={protectedBtn.backgroundColor}
              />
            </div>
            <RadiusSlider value={protectedBtn.borderRadius} max={100} />
          </SStack>
        </CollapsibleSection>

        <CollapsibleSection
          id="standard-regular-checkout"
          icon="lock"
          title="Regular Checkout Button"
          open={open === "regular"}
          onToggle={() => toggle("regular")}
        >
          <SStack gap="base">
            <FontFields
              fontSize={regular.fontSize}
              fontWeight={regular.fontWeight}
            />
            <ColorField label="Text Color" value={regular.textColor} />
            <ButtonColors button={regular} />
          </SStack>
        </CollapsibleSection>

        <CollapsibleSection
          id="standard-view-cart"
          icon="cart"
          title="View Cart"
          open={open === "viewCart"}
          onToggle={() => toggle("viewCart")}
          action={
            <SIcon type={viewCart.show ? "view" : "hide"} color="subdued" />
          }
        >
          <SStack gap="base">
            <FontFields
              fontSize={viewCart.fontSize}
              fontWeight={viewCart.fontWeight}
            />
            <Select
              label="Button Type"
              options={[
                { label: "Outline", value: "outline" },
                { label: "Button", value: "button" },
              ]}
              value={viewCart.buttonType}
              disabled
            />
            <ColorField label="Text Color" value={viewCart.textColor} />
            {viewCart.buttonType === "button" && (
              <ButtonColors button={viewCart} />
            )}
          </SStack>
        </CollapsibleSection>
      </SStack>
    </SettingCard>
  );
};

const ClassicStyle = ({
  style,
}: {
  style: WidgetSettingsData["cart"]["classicStyle"];
}) => (
  <SettingCard
    icon="button"
    title="Customize Style"
    subtitle="Control the visual appearance of your widget"
  >
    <SStack gap="base">
      <Select
        label="Choose a Widget Style"
        options={[
          { label: "Default", value: "default" },
          { label: "Style-2", value: "style-2" },
          { label: "Style-3", value: "style-3" },
          { label: "Style-4", value: "style-4" },
        ]}
        value={style.widgetStyle}
        disabled
      />
      <ColorField
        label="Widget Background Color"
        value={style.backgroundColor}
      />
      <div className="grid grid-cols-2 gap-3">
        <ColorField label="Widget Border Color" value={style.borderColor} />
        <TextField
          label="Border Width"
          type="number"
          suffix="px"
          value={style.borderWidth}
          autoComplete="off"
          readOnly
        />
      </div>
      <IconPicker selected={style.icon} />
      <ColorField label="Insurance switch color" value={style.switchColor} />
    </SStack>
  </SettingCard>
);

const ConditionalRules = ({
  rules,
  currency,
}: {
  rules: WidgetSettingsData["cart"]["conditionalRules"];
  currency: string;
}) => (
  <SettingCard
    icon="plus-circle"
    title={
      <span className="inline-flex items-center gap-2">
        <span>Conditional Rules</span>
        <SBadge tone="success">New</SBadge>
      </span>
    }
    subtitle="Requires shipping protection to be enabled before checkout."
    action={
      <SBadge tone={rules.isEnabled ? "success" : undefined}>
        {rules.isEnabled ? "Enabled" : "Disabled"}
      </SBadge>
    }
  >
    <SParagraph color="subdued">
      Define rules that require customers to enable shipping protection before
      they can checkout. If the condition is met and protection is off the
      checkout button is disabled.
    </SParagraph>
    {rules.isEnabled && (
      <SStack gap="base">
        <SHeading>When:</SHeading>
        <div className="grid grid-cols-3 gap-3">
          <Select
            label="Condition"
            options={[{ label: "Cart value", value: "cart_value" }]}
            value="cart_value"
            disabled
          />
          <Select
            label="Operator"
            options={[{ label: "is greater than", value: "gt" }]}
            value="gt"
            disabled
          />
          <TextField
            label="Value"
            type="number"
            prefix={currency}
            value={rules.thresholdValue}
            autoComplete="off"
            readOnly
          />
        </div>
        <SDivider />
        <TextField
          label="Warning Message"
          value={rules.warningMessage}
          multiline={3}
          helpText="Use {{price}} to display the customer's total cart value in your message."
          autoComplete="off"
          readOnly
        />
      </SStack>
    )}
  </SettingCard>
);

const CartPage = ({ data }: { data: WidgetSettingsData }) => {
  const { cart } = data;
  const currency = currencySymbol(data.currencyCode);
  const isClassic = cart.widgetTemplate === "template-1";

  return (
    <TwoColumnLayout>
      <SStack gap="base">
        <InsurancePricing pricing={data.pricing} currency={currency} />
        <TemplateSelector value={cart.widgetTemplate} />
        {isClassic ? (
          <>
            <ClassicStyle style={cart.classicStyle} />
            <ClassicContent content={cart.classicContent} />
          </>
        ) : (
          <StandardContent cart={cart} />
        )}
      </SStack>
      <SStack gap="base">
        <FulfillmentRule value={data.fulfillmentRule} />
        <ProductExclusions products={data.excludedProducts} />
        {isClassic && (
          <ConditionalRules rules={cart.conditionalRules} currency={currency} />
        )}

        <SettingCard
          icon="chart-popular"
          title="Protection Upsell"
          subtitle="Setup reminder popup that upsell protection"
        >
          <ReadOnlyCheckbox
            label="Show reminder popup if package protection isn’t selected"
            checked={cart.upsellPopup}
          />
          <SParagraph color="subdued">
            Enable the Protection Upsell popup to remind customers to add
            package protection before completing the checkout.
          </SParagraph>
          <SParagraph color="subdued">
            This helps reduce post-purchase claim and ensure customers are aware
            of the coverage benefits.
          </SParagraph>
        </SettingCard>

        <SettingCard
          icon="location"
          title="Geo Location Target"
          subtitle="Block a specific country from using the widget"
        >
          <SParagraph fontSize="small" color="subdued">
            Show the Shipping Protection widget to all countries by default, or
            choose specific countries where it should appear.
          </SParagraph>
          <ReadOnlyChoiceList
            label="Countries"
            labelHidden
            choices={[
              { label: "All World", value: "all" },
              { label: "Specific Countries", value: "specific" },
            ]}
            selected={cart.geoLocation.length ? "specific" : "all"}
          />
          {cart.geoLocation.length > 0 && (
            <SStack gap="small-200">
              <SText fontWeight="medium">Countries</SText>
              <div className="flex flex-wrap gap-2">
                {cart.geoLocation.map((country) => (
                  <SChip key={country.value}>{country.label}</SChip>
                ))}
              </div>
            </SStack>
          )}
        </SettingCard>

        <SettingCard icon="code" title="CSS" subtitle="Add additional CSS">
          <pre className="overflow-x-auto rounded-pui-control bg-pui-inverse p-3 text-[13px] leading-5 text-pui-surface">
            {cart.css || "/* add your css style */"}
          </pre>
        </SettingCard>
      </SStack>
    </TwoColumnLayout>
  );
};

export default CartPage;
