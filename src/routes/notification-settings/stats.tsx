import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  Page,
  SBanner,
  SHeading,
  SIcon,
  SkeletonText,
  SParagraph,
  SSection,
  SStack,
} from "../../components/ui";
import { ApiError, apiFetch } from "../../lib/api-client";
import { TechnicalDetails } from "./support/support-message";
import type { SenderKind, SenderStats } from "./type";
import { SENDER_KIND_META } from "./type";

const KIND_ORDER: SenderKind[] = [
  "DEFAULT",
  "VERIFIED_DOMAIN",
  "CUSTOM_SMTP",
  "GMAIL",
  "VERIFIED_DOMAIN_UNAVAILABLE",
  "CUSTOM_NOT_ALLOWED",
  "CUSTOM_SMTP_INCOMPLETE",
  "GMAIL_DISCONNECTED",
  "CUSTOM_NO_CONFIG",
];

const TILES = [
  {
    state: "working",
    label: "Working",
    hint: "Nothing found that would stop their emails.",
    icon: "check-circle",
    tone: "success",
    look: "border-green-300 bg-green-50",
    tab: null,
  },
  {
    state: "not_working",
    label: "Not working",
    hint: "Some or all of their emails are not being sent.",
    icon: "x-circle",
    tone: "critical",
    look: "border-red-300 bg-red-50 hover:bg-red-100 cursor-pointer",
    tab: "not_working",
  },
  {
    state: "attention",
    label: "Needs attention",
    hint: "Emails probably go out, but worth a check.",
    icon: "alert-triangle",
    tone: "caution",
    look: "border-yellow-300 bg-yellow-50 hover:bg-yellow-100 cursor-pointer",
    tab: "attention",
  },
] as const;

/** "Email setup overview": three numbers that match the problem list's tabs, and link to them. */
export default function SenderStatsPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<SenderStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<SenderStats>("admin/notification-settings/stats")
      .then(setStats)
      .catch((err) =>
        setError(
          err instanceof ApiError
            ? err.message
            : "The overview could not be loaded.",
        ),
      );
  }, []);

  return (
    <Page
      title="Email setup overview"
      subtitle={
        stats
          ? `All ${stats.totalStores} installed stores`
          : "All installed stores"
      }
      back={{ label: "Notification settings", href: "#/notification-settings" }}
    >
      {error && <SBanner tone="critical">{error}</SBanner>}

      {!stats && !error && (
        <SSection>
          <div aria-busy="true">
            <SkeletonText lines={6} />
          </div>
        </SSection>
      )}

      {stats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {TILES.map((tile) => {
              const open = tile.tab
                ? () =>
                    navigate(`/notification-settings/problems?tab=${tile.tab}`)
                : undefined;
              return (
                <div
                  key={tile.state}
                  role={open ? "button" : undefined}
                  tabIndex={open ? 0 : undefined}
                  onClick={open}
                  onKeyDown={(e) =>
                    open && (e.key === "Enter" || e.key === " ") && open()
                  }
                  className={`rounded-pui-section border p-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-pui-focus ${tile.look}`}
                >
                  <div className="flex items-center gap-2">
                    <SIcon type={tile.icon} tone={tile.tone} />
                    <SHeading>{tile.label}</SHeading>
                  </div>
                  <div className="font-display text-5xl font-bold text-brand-ink mt-2 mb-1">
                    {stats.byState[tile.state]}
                  </div>
                  <SParagraph color="subdued" fontSize="small">
                    {tile.hint}
                    {open && " Click to see them."}
                  </SParagraph>
                </div>
              );
            })}
          </div>

          <SSection>
            <SStack gap="small-200">
              <SHeading>Where customer emails come from</SHeading>
              <SParagraph>
                <b>{stats.bySender.shipguard}</b> use ShipGuard's address ·{" "}
                <b>{stats.bySender.ownDomain}</b> use their own address via
                ShipGuard · <b>{stats.bySender.gmail}</b> use their Gmail ·{" "}
                <b>{stats.bySender.ownServer}</b> use their own email server
              </SParagraph>
              <TechnicalDetails label="Detailed breakdown (for engineers)">
                <SStack gap="small-400">
                  {KIND_ORDER.map((kind) => (
                    <div
                      key={kind}
                      className="flex justify-between font-pui text-[13px] leading-5 tracking-[-0.13px] text-pui-text"
                    >
                      <span>
                        {SENDER_KIND_META[kind].label}{" "}
                        <span className="font-mono text-xs text-pui-text-subdued">
                          {kind}
                        </span>
                      </span>
                      <b>{stats.byKind[kind]}</b>
                    </div>
                  ))}
                  <SParagraph fontSize="small" color="subdued">
                    {stats.dormantCustomConfig} default-sender store
                    {stats.dormantCustomConfig === 1 ? "" : "s"} still hold
                    unused custom SMTP settings.
                  </SParagraph>
                </SStack>
              </TechnicalDetails>
            </SStack>
          </SSection>
        </>
      )}
    </Page>
  );
}
