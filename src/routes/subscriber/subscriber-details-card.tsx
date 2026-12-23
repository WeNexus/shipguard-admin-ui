import { useMemo } from "react";
import { SIcon, SText, type IconType } from "../../components/ui";
import { moneyFormater } from "../../utils/money-format";

const SubscriberDetailsCart = ({
  stats,
  moneyFormat,
}: {
  stats: any;
  moneyFormat: string;
}) => {
  // console.log("SubscriberDetailsCart stats", moneyFormat);

  const dashboardCartItems: {
    title: string;
    value: number | string;
    icon: IconType;
  }[] = useMemo(() => {
    const {
      totalOrder,
      protectedOrder,
      unprotectedOrder,
      securedRevenue,
      insuranceEarning,
    } = stats || {};
    const conversionRate = (protectedOrder / totalOrder) * 100 || 0;
    return [
      {
        title: "Total Orders",
        value: totalOrder ?? 0,
        icon: "order",
      },
      {
        title: "Protected Orders",
        value: protectedOrder,
        icon: "status-active",
      },
      {
        title: "Unprotected Orders",
        value: unprotectedOrder,
        icon: "x-circle",
      },
      {
        title: "Conversion Rate",
        value: `${conversionRate.toFixed(2)}%`,
        icon: "blog",
      },
      {
        title: "Secured Revenue",
        value: moneyFormater(securedRevenue, moneyFormat) ?? 0,
        icon: "blog",
      },
      {
        title: "Insurance Earning",
        value: moneyFormater(insuranceEarning, moneyFormat) ?? 0,
        icon: "blog",
      },
    ];
  }, [stats]);

  return (
    <div className="grid h-full grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
      {dashboardCartItems.map((e, i) => (
        // Not SSection: its host is `display: contents`, so it can't stretch to the row height.
        <div
          key={i}
          className="flex items-start justify-between gap-2 rounded-pui-section bg-pui-surface p-4 shadow-pui-section"
        >
          <div className="flex min-w-0 flex-col gap-2">
            <SText color="subdued" fontWeight="medium">
              {e.title}
            </SText>
            <span
              className={`font-display text-2xl font-bold break-words ${
                i === 1 ? "text-pui-success" : "text-brand-ink"
              }`}
            >
              {e.value}
            </span>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pui-control bg-pui-surface-subdued">
            <SIcon type={e.icon} />
          </span>
        </div>
      ))}
    </div>
  );
};

export default SubscriberDetailsCart;
