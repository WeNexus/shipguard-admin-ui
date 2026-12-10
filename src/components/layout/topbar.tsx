import { Button, Icon, Popover } from "@shopify/polaris";
import { ExitIcon, MenuIcon, PersonIcon } from "@shopify/polaris-icons";
import { useState } from "react";
import type { Ref } from "react";
import { useNavigate } from "react-router";
import { clearAuth, getEmail } from "../../lib/auth-storage";
import { TopBarTitle } from "./topbar-content";
import type { INavItem } from "./type";

interface TopBarProps {
  onMenuButtonClick: () => void;
  open: boolean;
  activeNavItem?: INavItem;
  headingRef: Ref<HTMLDivElement>;
  actionsRef: Ref<HTMLDivElement>;
}
const TopBar = ({
  onMenuButtonClick,
  open,
  activeNavItem,
  headingRef,
  actionsRef,
}: TopBarProps) => {
  const navigate = useNavigate();
  const [accountOpen, setAccountOpen] = useState(false);
  const email = getEmail();
  // Initials from the signed-in email, replacing hardcoded name/initials.
  const initials = (email ?? "?").slice(0, 2).toUpperCase();

  const handleLogout = () => {
    clearAuth();
    navigate("/login");
  };

  return (
    <header className="bg-white shadow-sm">
      <div className="flex h-16 items-center justify-between gap-2 px-4 md:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
          {open ? null : (
            <button
              type="button"
              className="shrink-0 text-gray-500 hover:text-gray-600 md:hidden"
              aria-label="Open navigation"
              onClick={onMenuButtonClick}
            >
              <Icon source={MenuIcon} />
            </button>
          )}
          {activeNavItem && (
            <TopBarTitle as="span">{activeNavItem.name}</TopBarTitle>
          )}
          <div ref={headingRef} className="min-w-0 flex-1 empty:hidden" />
        </div>

        <div className="flex shrink-0 items-center gap-2 md:gap-3">
          <div ref={actionsRef} className="empty:hidden" />
          <Popover
            activator={
              <button
                type="button"
                className="flex size-10 cursor-pointer items-center justify-center rounded-full text-teal-800 hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                aria-label="Account"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((open) => !open)}
              >
                <span
                  className="flex size-8 items-center justify-center rounded-full bg-teal-50"
                  aria-hidden="true"
                >
                  <Icon source={PersonIcon} tone="inherit" />
                </span>
              </button>
            }
            active={accountOpen}
            onClose={() => setAccountOpen(false)}
            preferredAlignment="right"
            preferredPosition="below"
            autofocusTarget="first-node"
          >
            <div className="w-60 max-w-[calc(100vw-2rem)]">
              <div className="flex items-center gap-3 px-3 py-3">
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800"
                  aria-hidden="true"
                >
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 [overflow-wrap:anywhere]">
                    {email ?? "Signed in"}
                  </p>
                  <p className="text-xs text-gray-500">Admin</p>
                </div>
              </div>
              <div className="border-t border-gray-200 p-2">
                <Button
                  variant="tertiary"
                  icon={ExitIcon}
                  fullWidth
                  textAlign="left"
                  onClick={handleLogout}
                >
                  Log out
                </Button>
              </div>
            </div>
          </Popover>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
