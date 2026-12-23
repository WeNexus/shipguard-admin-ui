import type { Ref } from "react";
import { useNavigate } from "react-router";
import { clearAuth, getEmail } from "../../lib/auth-storage";
import { SBadge, SButton, SClickable, SIcon, SPopover } from "../ui";
import { TopBarHeading } from "./topbar-content";
import type { INavItem } from "./type";

interface TopBarProps {
  onMenuButtonClick: () => void;
  /** Set on sidebar pages, whose title is their sidebar name. */
  navItem?: INavItem;
  headingRef: Ref<HTMLDivElement>;
  actionsRef: Ref<HTMLDivElement>;
}
const TopBar = ({
  onMenuButtonClick,
  navItem,
  headingRef,
  actionsRef,
}: TopBarProps) => {
  const navigate = useNavigate();
  const email = getEmail();
  // Initials from the signed-in email, replacing hardcoded name/initials.
  const initials = (email ?? "?").slice(0, 2).toUpperCase();

  const handleLogout = () => {
    clearAuth();
    navigate("/login");
  };

  return (
    <header className="border-b border-brand-border bg-white">
      <div className="flex h-14 items-center justify-between gap-2 px-4 md:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
          <button
            type="button"
            className="-ml-1.5 flex size-8 shrink-0 items-center justify-center rounded-lg hover:bg-brand-canvas focus-visible:outline-2 focus-visible:outline-brand md:hidden"
            aria-label="Open navigation"
            onClick={onMenuButtonClick}
          >
            <SIcon type="menu" />
          </button>
          {navItem && (
            <TopBarHeading
              title={navItem.name}
              badge={navItem.badge && <SBadge>{navItem.badge}</SBadge>}
            />
          )}
          <div ref={headingRef} className="min-w-0 flex-1 empty:hidden" />
        </div>

        <div className="flex shrink-0 items-center gap-2 md:gap-3">
          <div ref={actionsRef} className="empty:hidden" />
          <SClickable
            commandFor="account-popover"
            accessibilityLabel="Account"
            borderRadius="large-200"
            inlineSize="32px"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
              {initials}
            </span>
          </SClickable>
          <SPopover id="account-popover">
            <div className="w-60 max-w-[calc(100vw-2rem)]">
              <div className="flex items-center gap-3 px-3 py-3">
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white"
                  aria-hidden="true"
                >
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold [overflow-wrap:anywhere] text-pui-text">
                    {email ?? "Signed in"}
                  </p>
                  <p className="text-xs text-pui-text-subdued">Admin</p>
                </div>
              </div>
              <div className="border-t border-pui-border-subdued p-2">
                <SButton
                  variant="tertiary"
                  icon="exit"
                  inlineSize="fill"
                  onClick={handleLogout}
                >
                  Log out
                </SButton>
              </div>
            </div>
          </SPopover>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
