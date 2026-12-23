import { useEffect, useState } from "react";
import type { TopBarSlots } from "./type";
import { Navigate, Outlet, useLocation } from "react-router";
import { findNavItem } from "./nav-items";
import Sidebar from "./sidebar";
import TopBar from "./topbar";
import useAuth from "../../hooks/use-auth";

// Layout route: the matched child page renders into <Outlet />.
const Layout = () => {
  const isLoggedIn = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [heading, setHeading] = useState<TopBarSlots["heading"]>(null);
  const [actions, setActions] = useState<TopBarSlots["actions"]>(null);
  const { pathname } = useLocation();
  const navItem = findNavItem(pathname);

  useEffect(() => {
    if (!sidebarOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [sidebarOpen]);

  // Redirect only after every hook has run, so hook order is stable across renders.
  if (!isLoggedIn) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="brand-frame flex h-screen">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        activeUrl={navItem.url}
      />

      {/* Main content: a rounded panel lying on the frame. */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-brand-canvas md:my-2 md:rounded-l-2xl">
        <TopBar
          onMenuButtonClick={() => setSidebarOpen(true)}
          // Sidebar pages are titled here; deeper pages send their own title (see Page).
          navItem={navItem.url === pathname ? navItem : undefined}
          headingRef={setHeading}
          actionsRef={setActions}
        />
        {/* `relative` keeps the absolutely positioned hidden labels inside s-* components in this
            scroll area; without it they give the whole page a second scrollbar. */}
        <main className="relative flex-1 overflow-y-auto">
          <Outlet context={{ heading, actions } satisfies TopBarSlots} />
        </main>
      </div>
    </div>
  );
};

export default Layout;
