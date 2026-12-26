import { SText } from "../../components/ui";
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

  const items: { title: string; value: number | string; note?: string }[] = [
    { title: "Total Orders", value: totalOrder },
    {
      title: "Protected Orders",
      value: protectedOrder,
      note: `${unprotectedOrder} unprotected`,
    },
    { title: "Conversion Rate", value: `${conversionRate.toFixed(2)}%` },
    {
      title: "Secured Revenue",
      value: moneyFormater(securedRevenue, moneyFormat),
    },
    {
      title: "Insurance Earning",
      value: moneyFormater(insuranceEarning, moneyFormat),
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-pui-section bg-pui-surface p-4 shadow-pui-section md:grid-cols-3 xl:grid-cols-5">
      {items.map((item) => (
        <div key={item.title} className="min-w-0">
          <dt>
            <SText color="subdued" fontWeight="medium">
              {item.title}
            </SText>
          </dt>
          <dd className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="font-display text-xl font-bold break-words text-brand-ink">
              {item.value}
            </span>
            {item.note && (
              <SText color="subdued" fontSize="small">
                {item.note}
              </SText>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
};

export default SubscriberDetailsCart;
