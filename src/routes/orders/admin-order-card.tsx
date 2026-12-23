import { SIcon, SSection, SText, type IconType } from "../../components/ui";

const AdminOrderCard = ({ stats }: { stats: any }) => {
  const { totalOrder, protectedOrder, unprotectedOrder, claimed } = stats || {};

  const dashboardCartItems: {
    title: string;
    value: number | string;
    icon: IconType;
  }[] = [
    // TODO: get all order filter [channel= online store and sku= wenexus-shipping-protection] to get actual order
    { title: "Total Order", value: totalOrder ?? 0, icon: "order" },
    {
      title: "Protected Order",
      value: protectedOrder ?? 0,
      icon: "status-active",
    },
    {
      title: "Unprotected Order",
      value: unprotectedOrder ?? 0,
      icon: "x-circle",
    },
    { title: "Claimed", value: claimed ?? 0, icon: "blog" },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {dashboardCartItems.map((e) => (
        <SSection key={e.title}>
          <div className="flex items-start justify-between gap-2">
            <SText color="subdued">{e.title}</SText>
            <SIcon type={e.icon} color="subdued" />
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-brand-ink">
            {e.value}
          </div>
        </SSection>
      ))}
    </div>
  );
};

export default AdminOrderCard;
