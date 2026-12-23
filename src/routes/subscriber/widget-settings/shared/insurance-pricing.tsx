import type { ReactNode } from "react";
import {
  SDivider,
  SHeading,
  SLink,
  SParagraph,
  SStack,
  TextField,
} from "../../../../components/ui";
import SettingCard from "./setting-card";
import InfoCallout from "./info-callout";
import type { PricingSettings } from "../types";

const PRICING_DOCS =
  "https://help.shipguard.app/portal/en/kb/articles/shipping-protection-pricing";

const PriceTypeTile = ({
  title,
  description,
  selected,
}: {
  title: string;
  description: string;
  selected: boolean;
}) => (
  <div
    className={`rounded-pui-control border-2 p-3 ${
      selected
        ? "border-pui-text bg-pui-surface-subdued"
        : "border-pui-border-subdued"
    }`}
  >
    <SParagraph fontWeight="medium">{title}</SParagraph>
    <SParagraph fontSize="small" color="subdued">
      {description}
    </SParagraph>
  </div>
);

const InsurancePricing = ({
  pricing,
  currency,
}: {
  pricing: PricingSettings;
  currency: string;
}) => {
  const isPercentage = pricing.insurancePriceType === "PERCENTAGE";
  const isFixed =
    pricing.insurancePriceType === "FIXED_PRICE" ||
    pricing.insurancePriceType === "FIXED_MULTIPLE";

  let fixedBody: ReactNode = null;
  if (pricing.insurancePriceType === "FIXED_PRICE") {
    fixedBody = (
      <TextField
        label="Fixed price"
        prefix={currency}
        value={pricing.price}
        autoComplete="off"
        readOnly
      />
    );
  } else if (pricing.insurancePriceType === "FIXED_MULTIPLE") {
    fixedBody = (
      <SStack gap="small-200">
        {pricing.fixedMultiplePlan.map((tier, i) => (
          <div key={i} className="grid grid-cols-3 gap-2">
            <TextField
              label="Protection Fees"
              prefix={currency}
              value={tier.protectionFees}
              autoComplete="off"
              readOnly
            />
            <TextField
              label="Cart Min Price"
              prefix={currency}
              value={tier.cartMinPrice}
              autoComplete="off"
              readOnly
            />
            <TextField
              label="Cart Max Price"
              prefix={currency}
              value={tier.cartMaxPrice}
              autoComplete="off"
              readOnly
            />
          </div>
        ))}
      </SStack>
    );
  }

  return (
    <SettingCard
      icon="shield-check-mark"
      title="ShipGuard — Insurance Pricing"
      subtitle="Choose how protection orders are calculated"
    >
      <div className="grid grid-cols-2 gap-3">
        <PriceTypeTile
          title="Percentage"
          description="% of cart value"
          selected={isPercentage}
        />
        <PriceTypeTile
          title="Fixed"
          description="Flat fee per order"
          selected={isFixed}
        />
      </div>
      <SDivider />

      {pricing.insurancePriceType === "NOT_SELECTED" && (
        <SParagraph tone="caution">
          No price chosen yet. The widget can't charge for protection until the
          merchant picks Percentage or Fixed and saves.
        </SParagraph>
      )}

      {isPercentage && (
        <SStack gap="small">
          <TextField
            label="Percentage"
            suffix="%"
            value={pricing.percentage}
            autoComplete="off"
            readOnly
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Minimum Fee"
              helpText="The Initial Cost of Protection."
              prefix={currency}
              value={pricing.minimumFee}
              autoComplete="off"
              readOnly
            />
            <TextField
              label="Maximum Fee"
              helpText="The Maximum Cost of Protection."
              prefix={currency}
              value={pricing.maximumFee}
              autoComplete="off"
              readOnly
            />
          </div>
          <InfoCallout
            title="How variants are generated"
            body="100 options created between min and max using (Max − Min) ÷ 99. Example: $0.75 → $74.99 gives $0.75, $1.50, $2.25 ... $74.99"
          />
        </SStack>
      )}

      {isFixed && (
        <SStack gap="small">
          <SHeading>
            {pricing.insurancePriceType === "FIXED_PRICE"
              ? "1 Single Plan Added"
              : `${pricing.fixedMultiplePlan.length} Multiple Plan Added`}
          </SHeading>
          {fixedBody}
          <InfoCallout
            title="Cart value tiers"
            body="Charge a single flat rate per order regardless of cart size, or apply tiered pricing based on cart value thresholds you define."
          />
        </SStack>
      )}

      <SParagraph>
        👉 See our{" "}
        {isPercentage ? (
          <SLink href={`${PRICING_DOCS}#1__Percentage_Pricing`} target="_blank">
            How Percentage Pricing Works
          </SLink>
        ) : (
          <SLink href={`${PRICING_DOCS}#2__Single_Fixed_Plan`} target="_blank">
            How Fixed Pricing Works
          </SLink>
        )}{" "}
        for more details.
      </SParagraph>
    </SettingCard>
  );
};

export default InsurancePricing;
