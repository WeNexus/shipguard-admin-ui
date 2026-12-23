import { useState } from "react";
import { Link } from "react-router";
import { SIcon, type IconType } from "../ui";
import { NAV_GROUPS } from "./nav-items";

const ShipGuardLogo =
  "https://shipguard.nyc3.cdn.digitaloceanspaces.com/ShipGuard-Widget-Assets/app-logo/Inhouse-Shipping-Protection.png";

const COLLAPSED_KEY = "sidebarCollapsed";

// `localStorage` throws when the browser blocks storage; the sidebar then just starts open.
function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "true";
  } catch {
    return false;
  }
}

function saveCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(COLLAPSED_KEY, String(collapsed));
  } catch {
    /* the choice only lasts until reload */
  }
}

// `s-icon` is always dark and has no white tone, so it is inverted for the dark sidebar.
const SidebarIcon = ({ type }: { type: IconType }) => (
  <span className="flex shrink-0 invert">
    <SIcon type={type} />
  </span>
);

const focusRing =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-glow";

const SidebarButton = ({
  icon,
  label,
  expanded,
  onClick,
}: {
  icon: IconType;
  label: string;
  expanded?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    aria-expanded={expanded}
    title={label}
    className={`flex size-8 shrink-0 items-center justify-center rounded-lg opacity-70 hover:bg-white/10 hover:opacity-100 ${focusRing}`}
  >
    <SidebarIcon type={icon} />
  </button>
);

const Brand = ({ collapsed }: { collapsed?: boolean }) => (
  <div className="flex min-w-0 items-center gap-2.5">
    <img src={ShipGuardLogo} alt="" className="size-7 shrink-0 rounded-md" />
    <span
      className={
        collapsed
          ? "sr-only"
          : "font-display text-base font-bold tracking-tight text-white"
      }
    >
      ShipGuard
    </span>
  </div>
);

const Navigation = ({
  activeUrl,
  collapsed,
  onNavigate,
}: {
  activeUrl: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) => (
  <nav aria-label="Main" className="px-2.5 pb-4">
    {NAV_GROUPS.map((group) => (
      <div key={group.label ?? "main"} className="mt-4 first:mt-0">
        {group.label &&
          (collapsed ? (
            <div className="mx-2 mb-4 border-t border-white/10" />
          ) : (
            <p className="mb-1.5 px-2.5 text-[11px] leading-4 font-semibold tracking-wider text-brand-nav-subdued uppercase">
              {group.label}
            </p>
          ))}
        <ul className="flex flex-col gap-0.5">
          {group.items.map((item) => {
            const active = item.url === activeUrl;
            return (
              <li key={item.url}>
                <Link
                  to={item.url}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? item.name : undefined}
                  className={`group flex h-9 items-center gap-2.5 rounded-xl px-2.5 text-sm transition-colors ${focusRing} ${
                    collapsed ? "justify-center" : ""
                  } ${
                    active
                      ? "brand-nav-active font-semibold text-white"
                      : "font-medium text-brand-nav hover:bg-white/8 hover:text-white"
                  }`}
                >
                  <span
                    className={
                      active ? "" : "opacity-70 group-hover:opacity-100"
                    }
                  >
                    <SidebarIcon type={item.icon} />
                  </span>
                  <span className={collapsed ? "sr-only" : "truncate"}>
                    {item.name}
                  </span>
                  {item.badge && !collapsed && (
                    <span className="ml-auto rounded-full bg-brand-glow/15 px-2 py-0.5 text-[11px] leading-4 font-semibold text-brand-glow">
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    ))}
  </nav>
);

const PartnerPromo = ({ name, tone }: { name: string; tone: string }) => (
  <div className="flex items-center gap-2.5">
    <img src={ShipGuardLogo} alt="" className="size-5 rounded" />
    <span className="text-sm font-medium text-white">{name}</span>
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] leading-4 font-semibold ${tone}`}
    >
      NEW!
    </span>
  </div>
);

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  activeUrl: string;
}

const Sidebar = ({ isOpen, setIsOpen, activeUrl }: SidebarProps) => {
  const [collapsed, setCollapsed] = useState(readCollapsed);

  const toggleCollapsed = () => {
    saveCollapsed(!collapsed);
    setCollapsed(!collapsed);
  };

  return (
    <>
      {/* Phone drawer. `inert` keeps its links out of the tab order while it is off screen. */}
      <div
        inert={!isOpen}
        className={`brand-frame fixed inset-y-0 left-0 z-30 w-64 overflow-y-auto transition-transform duration-300 ease-in-out md:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between pr-3 pl-5">
          <Brand />
          <SidebarButton
            icon="x"
            label="Close navigation"
            onClick={() => setIsOpen(false)}
          />
        </div>
        <Navigation activeUrl={activeUrl} onNavigate={() => setIsOpen(false)} />
        <div className="mx-5 flex flex-col gap-2 border-t border-white/10 py-4">
          <PartnerPromo name="Navidium" tone="bg-red-600 text-white" />
          <PartnerPromo name="dynamatic" tone="bg-yellow-400 text-black" />
        </div>
      </div>

      {/* Desktop: transparent, the frame behind it carries the colour. */}
      <div
        className={`hidden shrink-0 flex-col overflow-y-auto transition-[width] duration-200 motion-reduce:transition-none md:flex ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <div
          className={
            collapsed
              ? "flex flex-col items-center gap-2 pt-5 pb-4"
              : "flex h-18 shrink-0 items-center justify-between pr-3 pl-5"
          }
        >
          <Brand collapsed={collapsed} />
          <SidebarButton
            icon="layout-sidebar-left"
            label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            expanded={!collapsed}
            onClick={toggleCollapsed}
          />
        </div>
        <Navigation activeUrl={activeUrl} collapsed={collapsed} />
      </div>
    </>
  );
};

export default Sidebar;
