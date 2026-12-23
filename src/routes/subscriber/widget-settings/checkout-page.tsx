import { Select, SStack } from "../../../components/ui";
import SettingCard from "./shared/setting-card";
import { ReadOnlyChoiceList } from "./shared/read-only-choices";
import TwoColumnLayout from "./shared/two-column-layout";
import InsurancePricing from "./shared/insurance-pricing";
import FulfillmentRule from "./shared/fulfillment-rule";
import ProductExclusions from "./shared/product-exclusions";
import ClassicContent from "./shared/classic-content";
import IconPicker from "./shared/icon-picker";
import type { WidgetSettingsData } from "./types";
import { currencySymbol } from "./copy";

const CheckoutPage = ({ data }: { data: WidgetSettingsData }) => {
  const { checkout } = data;

  return (
    <TwoColumnLayout>
      <SStack gap="base">
        <InsurancePricing
          pricing={data.pricing}
          currency={currencySymbol(data.currencyCode)}
        />

        <SettingCard
          icon="icons"
          title="Customized insurance style"
          subtitle="Set up your checkout widget"
        >
          <SStack gap="base">
            <Select
              label="Choose a Widget Style"
              options={[
                { label: "Style-1", value: "style-1" },
                { label: "Style-2", value: "style-2" },
              ]}
              value={checkout.widgetStyle}
              disabled
            />
            <ReadOnlyChoiceList
              label="Select Action Type"
              choices={[
                { label: "Toggle", value: "toggle" },
                { label: "Checkbox", value: "checkbox" },
              ]}
              selected={checkout.actionType}
            />
            <IconPicker selected={checkout.icon} />
          </SStack>
        </SettingCard>
      </SStack>

      <SStack gap="base">
        <ClassicContent content={checkout.content} />
        <FulfillmentRule value={data.fulfillmentRule} />
        <ProductExclusions products={data.excludedProducts} />
      </SStack>
    </TwoColumnLayout>
  );
};

export default CheckoutPage;
