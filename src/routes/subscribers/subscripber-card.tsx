import { SIcon, SSection, SText, type IconType } from "../../components/ui";
import type { IStats } from "./type";

const SubscribersCart = ({ stats }: { stats: IStats }) => {
  const dashboardCartItems: {
    title: string;
    value: number | string;
    icon: IconType;
  }[] = [
    { title: "Total Installed", value: stats?.totalStore ?? 0, icon: "order" },
    { title: "Active", value: stats?.totalActive ?? 0, icon: "status-active" },
    { title: "Inactive", value: stats?.totalInactive ?? 0, icon: "x-circle" },
    { title: "Trial", value: stats?.trial ?? 0, icon: "blog" },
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

export default SubscribersCart;
