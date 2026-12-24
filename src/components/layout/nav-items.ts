import type { INavGroup, INavItem } from "./type";

const DASHBOARD: INavItem = { name: "Dashboard", url: "/", icon: "home" };

export const NAV_GROUPS: INavGroup[] = [
  { items: [DASHBOARD] },
  {
    label: "Merchants",
    items: [
      { name: "Subscribers", url: "/subscribers", icon: "package" },
      { name: "Orders", url: "/orders", icon: "order" },
      { name: "All Orders", url: "/all-orders", icon: "order" },
      {
        name: "Order Tracking",
        url: "/order-tracking",
        icon: "delivery",
        badge: "Beta",
      },
      { name: "Integrations", url: "/integrations", icon: "apps" },
    ],
  },
  {
    label: "Insights",
    items: [
      { name: "Activity Log", url: "/activity-logs", icon: "clock" },
      { name: "Review Stats", url: "/review", icon: "star" },
      {
        name: "Feature Requests",
        url: "/feature-requests",
        icon: "lightbulb",
      },
    ],
  },
];

/**
 * The sidebar item a page belongs to: its own, or its parent's (`/subscribers/:domain`). The
 * support tools have no item and are opened from the dashboard, so they fall back to it.
 */
export function findNavItem(pathname: string): INavItem {
  return (
    NAV_GROUPS.flatMap((group) => group.items).find(
      ({ url }) => pathname === url || pathname.startsWith(`${url}/`),
    ) ?? DASHBOARD
  );
}
