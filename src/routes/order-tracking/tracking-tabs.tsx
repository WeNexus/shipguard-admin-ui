import { useSearchParams } from "react-router";
import { Tabs } from "../../components/ui";

const TABS = [
  { id: "parcels", content: "Parcels" },
  { id: "stores", content: "Stores" },
  { id: "tracking-on", content: "Tracking on" },
] as const;

export default function TrackingTabs({
  selected,
}: {
  selected: (typeof TABS)[number]["id"];
}) {
  const [, setParams] = useSearchParams();
  return (
    <Tabs
      accessibilityLabel="Order tracking"
      tabs={[...TABS]}
      selected={TABS.findIndex((t) => t.id === selected)}
      // Each tab has its own filters, so none carry over.
      onSelect={(index) =>
        setParams(index === 0 ? {} : { tab: TABS[index].id })
      }
    />
  );
}
