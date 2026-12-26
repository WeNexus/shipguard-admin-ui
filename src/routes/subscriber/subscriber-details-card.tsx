import { SText, STooltip } from "../../components/ui";
import { moneyFormater } from "../../utils/money-format";

/** The store's totals in one compact strip, so the order table starts near the top. */
const SubscriberDetailsCart = ({
  stats,
  moneyFormat,
}: {
  stats: any;
  moneyFormat: string;
}) => {
  const {
    totalOrder = 0,
    protectedOrder = 0,
    unprotectedOrder = 0,
    securedRevenue,
    insuranceEarning,
  } = stats || {};
  const conversionRate = (protectedOrder / totalOrder) * 100 || 0;

  const items: {
    title: string;
    value: number | string;
    color?: string;
    /** Shown on hover. `id` links the title to its tooltip. */
    tip?: { id: string; text: string };
  }[] = [
    { title: "Total Orders", value: totalOrder },
    { title: "Protected Orders", value: protectedOrder, color: "text-brand" },
    {
      title: "Unprotected Orders",
      value: unprotectedOrder,
      color: "text-pui-text-critical",
    },
    { title: "Conversion Rate", value: `${conversionRate.toFixed(2)}%` },
    {
      title: "Secured Revenue",
      value: moneyFormater(securedRevenue, moneyFormat),
      tip: {
        id: "tip-secured-revenue",
        text: "Full price customers paid, counting only orders with protection. Orders without protection are not included.",
      },
    },
    {
      title: "Insurance Earning",
      value: moneyFormater(insuranceEarning, moneyFormat),
      tip: {
        id: "tip-insurance-earning",
        text: "Only the protection fees customers paid. Already included in Secured Revenue, so don't add the two together.",
      },
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-pui-section bg-pui-surface p-4 shadow-pui-section md:grid-cols-3 xl:grid-cols-6">
      {items.map((item) => (
        <div key={item.title} className="min-w-0">
          <dt>
            <span
              className={
                item.tip &&
                "cursor-help border-b border-dotted border-pui-border-control"
              }
            >
              <SText
                color="subdued"
                fontWeight="medium"
                interestFor={item.tip?.id}
              >
                {item.title}
              </SText>
            </span>
            {item.tip && <STooltip id={item.tip.id}>{item.tip.text}</STooltip>}
          </dt>
          <dd
            className={`mt-1 font-display text-xl font-bold break-words ${item.color ?? "text-brand-ink"}`}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
};

export default SubscriberDetailsCart;
