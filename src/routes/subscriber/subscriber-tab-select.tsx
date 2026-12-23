import { SButton, SMenu } from "../../components/ui";

export const SUBSCRIBER_TABS = [
  { id: "order", label: "Order" },
  { id: "app-subscription", label: "App-Subscription" },
  { id: "widget-settings", label: "Widget Settings" },
  { id: "product", label: "Product" },
  { id: "diagnosis", label: "Diagnosis" },
] as const;

export type SubscriberTabId = (typeof SUBSCRIBER_TABS)[number]["id"];

const MENU_ID = "subscriber-tab-menu";

/** Top bar button + menu that picks the section of a subscriber's page. */
const SubscriberTabSelect = ({
  selectedTab,
  onSelect,
}: {
  selectedTab: SubscriberTabId;
  onSelect: (tab: SubscriberTabId) => void;
}) => {
  return (
    <>
      <SButton icon="chevron-down" commandFor={MENU_ID}>
        {SUBSCRIBER_TABS.find((tab) => tab.id === selectedTab)?.label}
      </SButton>
      <SMenu id={MENU_ID} accessibilityLabel="Subscriber section">
        {SUBSCRIBER_TABS.map((tab) => (
          <SButton
            key={tab.id}
            icon={selectedTab === tab.id ? "check" : undefined}
            onClick={() => onSelect(tab.id)}
          >
            {tab.label}
          </SButton>
        ))}
      </SMenu>
    </>
  );
};

export default SubscriberTabSelect;
