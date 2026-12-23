import SettingCard from "./setting-card";
import { ReadOnlyChoiceList } from "./read-only-choices";

// The storefront app stores the label itself as the value.
const FULFILLMENT_OPTIONS = [
  "Mark as fulfilled immediately after purchase",
  "Mark as fulfilled when first item(s) are fulfilled",
  "Mark as fulfilled when other items fulfilled",
];

const FulfillmentRule = ({ value }: { value: string }) => (
  <SettingCard
    icon="order-fulfilled"
    title="Fulfillment Rule"
    subtitle="Select when the shipping protection item should be marked as fulfilled"
  >
    <ReadOnlyChoiceList
      label="Fulfillment rule"
      labelHidden
      choices={FULFILLMENT_OPTIONS.map((label) => ({ label, value: label }))}
      selected={value}
    />
  </SettingCard>
);

export default FulfillmentRule;
