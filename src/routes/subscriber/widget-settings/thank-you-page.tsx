import { useState } from "react";
import {
  SBadge,
  SBanner,
  SButton,
  SDivider,
  Select,
  SLink,
  SParagraph,
  SPressButton,
  SStack,
  SText,
  STooltip,
  TextField,
} from "../../../components/ui";
import SettingCard from "./shared/setting-card";
import TwoColumnLayout from "./shared/two-column-layout";
import InsurancePricing from "./shared/insurance-pricing";
import FulfillmentRule from "./shared/fulfillment-rule";
import ProductExclusions from "./shared/product-exclusions";
import IconPicker from "./shared/icon-picker";
import PolicyFields from "./shared/policy-fields";
import CollapsibleSection from "./shared/collapsible-section";
import type {
  ThankYouButtonStyle,
  ThankYouPageSettings,
  ThankYouTextStyle,
  WidgetSettingsData,
} from "./types";
import { currencySymbol } from "./copy";

const UNPAID_FLOW_DOCS =
  "https://help.shipguard.app/portal/en/kb/articles/unpaid-package-protection-flow";

const TEXT_STYLE_OPTIONS = [
  { label: "Default", value: "generic" },
  { label: "Strong (bold)", value: "strong" },
  { label: "Small", value: "small" },
  { label: "Emphasis (italic)", value: "emphasis" },
];
const EMPHASIS_OPTIONS = [
  { label: "Default", value: "base" },
  { label: "Subdued", value: "subdued" },
];
const TONE_OPTIONS = [
  { label: "Automatic", value: "auto" },
  { label: "Neutral", value: "neutral" },
  { label: "Info", value: "info" },
  { label: "Success", value: "success" },
  { label: "Warning", value: "warning" },
  { label: "Critical", value: "critical" },
];
const BUTTON_TONE_OPTIONS = [
  { label: "Automatic", value: "auto" },
  { label: "Neutral", value: "neutral" },
  { label: "Critical", value: "critical" },
];
const BUTTON_STYLE_OPTIONS = [
  { label: "Primary (filled)", value: "primary" },
  { label: "Secondary (outlined)", value: "secondary" },
];
const ICON_SIZE_OPTIONS = [
  { label: "Small", value: "small" },
  { label: "Default", value: "base" },
  { label: "Large", value: "large" },
];
const TONE_HELP = "Tones carry meaning as well as colour.";

const TextStyleFields = ({ style }: { style: ThankYouTextStyle }) => (
  <>
    <SDivider />
    <div className="grid grid-cols-2 gap-3">
      <Select
        label="Text style"
        helpText="Size and weight are one setting — checkout treats them as a single style."
        options={TEXT_STYLE_OPTIONS}
        value={style.type}
        disabled
      />
      <Select
        label="Emphasis"
        options={EMPHASIS_OPTIONS}
        value={style.color}
        disabled
      />
      <Select
        label="Tone"
        helpText={TONE_HELP}
        options={TONE_OPTIONS}
        value={style.tone}
        disabled
      />
    </div>
  </>
);

const ButtonStyleFields = ({ style }: { style: ThankYouButtonStyle }) => (
  <>
    <SDivider />
    <div className="grid grid-cols-2 gap-3">
      <Select
        label="Button style"
        helpText="Checkout styles buttons from your brand settings, so colours are not set here."
        options={BUTTON_STYLE_OPTIONS}
        value={style.variant}
        disabled
      />
      <Select
        label="Tone"
        helpText={TONE_HELP}
        options={BUTTON_TONE_OPTIONS}
        value={style.tone}
        disabled
      />
    </div>
  </>
);

type ContentSection =
  "title" | "description" | "confirmation" | "button" | "policy";

const ThankYouContent = ({ settings }: { settings: ThankYouPageSettings }) => {
  const [open, setOpen] = useState<ContentSection | null>(null);
  const section = (id: ContentSection) => ({
    open: open === id,
    onToggle: () => setOpen((current) => (current === id ? null : id)),
  });
  const { styles } = settings;

  return (
    <SettingCard
      icon="content"
      title="Content"
      subtitle="Configure what customers see on the widget"
    >
      <SParagraph fontSize="small" color="subdued">
        Shopify renders this widget in your store's own checkout branding, so
        styling is chosen from set options rather than exact colours and sizes.
        Text size and weight are one setting because checkout treats them as
        one, and button colours come from your brand settings.
      </SParagraph>
      <SStack gap="base">
        <CollapsibleSection
          id="ty-title"
          icon="text"
          title="Add-on title (Name of the insurance)"
          {...section("title")}
        >
          <SStack gap="base">
            <TextField
              label="Add-on title (Name of the insurance)"
              value={settings.title}
              maxLength={25}
              autoComplete="off"
              readOnly
            />
            <TextStyleFields style={styles.title} />
          </SStack>
        </CollapsibleSection>

        <CollapsibleSection
          id="ty-description"
          icon="note"
          title="Description"
          {...section("description")}
        >
          <SStack gap="base">
            <TextField
              label="Description"
              value={settings.description}
              multiline={2}
              maxLength={170}
              autoComplete="off"
              readOnly
            />
            <TextStyleFields style={styles.description} />
          </SStack>
        </CollapsibleSection>

        <CollapsibleSection
          id="ty-confirmation"
          icon="check-circle"
          title="Confirmation Message"
          {...section("confirmation")}
        >
          <SStack gap="base">
            <TextField
              label="Confirmation Message"
              value={settings.confirmationMessage}
              multiline={2}
              maxLength={170}
              autoComplete="off"
              readOnly
            />
            <TextStyleFields style={styles.confirmation} />
          </SStack>
        </CollapsibleSection>

        <CollapsibleSection
          id="ty-button"
          icon="button-press"
          title="Button"
          {...section("button")}
        >
          <SStack gap="base">
            <TextField
              label="Add to Cart (Button Text)"
              value={settings.addToCartText}
              maxLength={20}
              autoComplete="off"
              readOnly
            />
            <ButtonStyleFields style={styles.addToCart} />
            {settings.widgetStyle === "thank-you-style-1" && (
              <>
                <TextField
                  label="Dismiss (Button Text)"
                  value={settings.dismissText}
                  maxLength={20}
                  autoComplete="off"
                  readOnly
                />
                <ButtonStyleFields style={styles.dismiss} />
              </>
            )}
          </SStack>
        </CollapsibleSection>

        <CollapsibleSection
          id="ty-policy"
          icon="link"
          title="Policy Link Placement"
          {...section("policy")}
        >
          <SStack gap="base">
            <PolicyFields
              policyType={settings.policyType}
              policyText={settings.policyText}
              policyUrl={settings.policyUrl}
              titleHidden
              tooltipExtra={
                <>
                  <SDivider />
                  <div className="grid grid-cols-2 gap-3">
                    <Select
                      label="Icon size"
                      options={ICON_SIZE_OPTIONS}
                      value={styles.policy.size}
                      disabled
                    />
                    <Select
                      label="Icon emphasis"
                      options={EMPHASIS_OPTIONS}
                      value={styles.policy.color}
                      disabled
                    />
                    <Select
                      label="Tone"
                      helpText={TONE_HELP}
                      options={TONE_OPTIONS}
                      value={styles.policy.tone}
                      disabled
                    />
                  </div>
                </>
              }
              footerExtra={
                <>
                  <SDivider />
                  <div className="grid grid-cols-2 gap-3">
                    <Select
                      label="Tone"
                      helpText={TONE_HELP}
                      options={TONE_OPTIONS}
                      value={styles.policy.tone}
                      disabled
                    />
                  </div>
                </>
              }
            />
          </SStack>
        </CollapsibleSection>
      </SStack>
    </SettingCard>
  );
};

const UnpaidOrderFlow = ({ settings }: { settings: ThankYouPageSettings }) => {
  const name = settings.title || "Package Protection";
  const removeAfter = settings.unpaidOrderFlow === "REMOVE_AFTER";
  const total = settings.removeProtectionAfterMinutes;
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const minutes = total % 60;

  return (
    <SettingCard
      icon="clock"
      title={
        <span className="inline-flex items-center gap-1">
          <span>Unpaid {name} flow</span>
          <SButton
            variant="tertiary"
            icon="info"
            accessibilityLabel="Click to learn more"
            interestFor="unpaid-flow-tip"
            href={UNPAID_FLOW_DOCS}
            target="_blank"
          />
          <STooltip id="unpaid-flow-tip">Click to learn more</STooltip>
        </span>
      }
      subtitle={`What happens to unpaid ${name} left for a long time`}
    >
      <div className="grid grid-cols-2 gap-1">
        {(
          [
            ["LEAVE_IT", "Leave it"],
            ["REMOVE_AFTER", "Remove protection"],
          ] as const
        ).map(([value, label]) => {
          const selected = settings.unpaidOrderFlow === value;
          return (
            // Both disabled: a press button flips its own look on click, even with no handler.
            <SPressButton
              key={value}
              inlineSize="fill"
              pressed={selected}
              icon={selected ? "check" : undefined}
              disabled
            >
              {label}
            </SPressButton>
          );
        })}
      </div>

      {removeAfter && (
        <SStack gap="small-200">
          <div className="flex items-center gap-2">
            <SText fontWeight="medium">Remove After:</SText>
            <SBadge tone="warning">Beta</SBadge>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["Days:", days],
                ["Hours:", hours],
                ["Minutes:", minutes],
              ] as const
            ).map(([prefix, value]) => (
              <TextField
                key={prefix}
                label={prefix}
                labelHidden
                prefix={prefix}
                type="number"
                value={String(value)}
                autoComplete="off"
                readOnly
              />
            ))}
          </div>
        </SStack>
      )}

      <SParagraph color="subdued">
        {removeAfter ? (
          <>
            ShipGuard automatically removes the unpaid protection product,
            allowing merchants to focus on fulfillment and delivery without
            having to clean up unpaid orders.{" "}
            <SLink href={UNPAID_FLOW_DOCS} target="_blank">
              Learn More
            </SLink>
          </>
        ) : (
          "The order stays partially paid—the merchant decides whether to follow up or leave it as is. Best suited for stores that operate with Cash on Delivery."
        )}
      </SParagraph>

      {removeAfter && (
        <SBanner tone="warning">
          Not recommended for stores that offer Cash on Delivery (COD).
        </SBanner>
      )}
    </SettingCard>
  );
};

const ThankYouPage = ({ data }: { data: WidgetSettingsData }) => {
  const { thankYou } = data;

  return (
    <TwoColumnLayout>
      <SStack gap="base">
        <InsurancePricing
          pricing={data.pricing}
          currency={currencySymbol(data.currencyCode)}
        />

        <SettingCard
          icon="button"
          title="Customize Style"
          subtitle="Control the visual appearance of your widget"
        >
          <SStack gap="base">
            <Select
              label="Choose a Widget Style"
              options={[
                { label: "Style - 1", value: "thank-you-style-1" },
                { label: "Style - 2", value: "thank-you-style-2" },
              ]}
              value={thankYou.widgetStyle}
              disabled
            />
            <Select
              label="Widget Background"
              helpText="Checkout draws the widget in your store's brand colours, so these are set as levels rather than exact colours."
              options={[
                { label: "Default", value: "base" },
                { label: "Subdued", value: "subdued" },
                { label: "Transparent", value: "transparent" },
              ]}
              value={thankYou.backgroundColor}
              disabled
            />
            <Select
              label="Border Width"
              helpText="Border colour comes from your store's checkout branding and can't be set here."
              options={[
                { label: "None", value: "none" },
                { label: "Default", value: "base" },
                { label: "Thick", value: "large" },
              ]}
              value={thankYou.borderWidth}
              disabled
            />
            <SDivider />
            <IconPicker selected={thankYou.icon} />
          </SStack>
        </SettingCard>

        <ThankYouContent settings={thankYou} />
      </SStack>

      <SStack gap="base">
        <FulfillmentRule value={data.fulfillmentRule} />
        <UnpaidOrderFlow settings={thankYou} />
        <ProductExclusions products={data.excludedProducts} />
      </SStack>
    </TwoColumnLayout>
  );
};

export default ThankYouPage;
