import { useMemo, useState } from "react";
import type { INavItem, TopBarSlots } from "./type";
import { Navigate, Outlet, useLocation } from "react-router";
import {
  DeliveryIcon,
  HomeIcon,
  LightbulbIcon,
  OrderIcon,
  PackageIcon,
  StarIcon,
} from "@shopify/polaris-icons";
import Sidebar from "./sidebar";
import TopBar from "./topbar";
import useAuth from "../../hooks/use-auth";

// Layout route: the matched child page renders into <Outlet />.
const Layout = () => {
  const isLoggedIn = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [heading, setHeading] = useState<TopBarSlots["heading"]>(null);
  const [actions, setActions] = useState<TopBarSlots["actions"]>(null);
  const location = useLocation();

  const navItems: INavItem[] = useMemo(() => {
    return [
      { name: "Dashboard", url: "/", icon: HomeIcon },
      { name: "Subscribers", url: "/subscribers", icon: PackageIcon },
      { name: "Orders", url: "/orders", icon: OrderIcon },
      { name: "All Orders", url: "/all-orders", icon: OrderIcon },
      {
        name: "Order Tracking (beta)",
        url: "/order-tracking",
        icon: DeliveryIcon,
      },
      { name: "Integrations", url: "/integrations", icon: OrderIcon },
      {
        name: "Activity Log",
        url: "/activity-logs",
        icon: OrderIcon,
      },
      {
        name: "Review Stats",
        url: "/review",
        icon: StarIcon,
      },
      {
        name: "Feature Requests",
        url: "/feature-requests",
        icon: LightbulbIcon,
      },
    ].map((item) => {
      const isClaimsRoute = /^\/subscribers\/[^/]+$/.test(location.pathname);
      return {
        ...item,
        active:
          item.url === location.pathname ||
          (item.name === "Subscribers" && isClaimsRoute),
      };
    });
  }, [location.pathname]);
  const activeNavItem = navItems.find((item) => item.active);

  // Redirect only after every hook has run, so hook order is stable across renders.
  if (!isLoggedIn) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black bg-opacity-50 transition-opacity md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        navItems={navItems}
      />

      {/* Main content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar
          onMenuButtonClick={() => setSidebarOpen(true)}
          open={sidebarOpen}
          activeNavItem={activeNavItem}
          headingRef={setHeading}
          actionsRef={setActions}
        />
        <main className="flex-1 overflow-y-auto">
          <Outlet context={{ heading, actions } satisfies TopBarSlots} />
        </main>
      </div>
    </div>
  );
};

export default Layout;
