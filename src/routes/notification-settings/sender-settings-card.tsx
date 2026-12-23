import GoogleLogo from "../../assets/Logo-google-icon-PNG.png";
import {
  ChoiceList,
  SAvatar,
  SBadge,
  SBanner,
  SBox,
  SDivider,
  Select,
  SGrid,
  SHeading,
  SParagraph,
  SSection,
  SStack,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  SText,
  Tabs,
  TextField,
} from "../../components/ui";
import type { StoreSenderDetail } from "./type";

/**
 * Read-only mirror of the merchant's Notification Settings card
 * (ShipGuard_2.0_Frontend/src/routes/settingsNew/sub-routes/notificationSettings). Same tabs, same
 * branches, same labels — so support sees what the merchant sees and can talk them through it. Every
 * input is disabled; only the branch the store is actually on renders, as in the merchant app.
 *
 * Rebuilt rather than imported: the merchant components are bound to App Bridge and its form state.
 * If the merchant layout changes, change this too.
 */

type Smtp = NonNullable<StoreSenderDetail["smtp"]>;

// Mirrors the merchant's hardcoded default sender label (SenderInfo.tsx).
const DEFAULT_SENDER_EMAIL = "no-reply@shipguard.app";

const PROTOCOL_OPTIONS = [
  { label: "SMTP", value: "smtp" },
  { label: "SMTPS", value: "smtps" },
];
const TLS_OPTIONS = ["TLSv1", "TLSv1.1", "TLSv1.2", "TLSv1.3"].map((v) => ({
  label: v,
  value: v,
}));
const PROVIDER_OPTIONS = [
  { label: "Google", value: "google" },
  { label: "Custom", value: "custom" },
];

/** A disabled field whose empty state says "Not set" instead of looking like a blank input. */
function ReadOnlyField({
  label,
  value,
  helpText,
}: {
  label: string;
  value: string | number | null;
  helpText?: string;
}) {
  return (
    <TextField
      label={label}
      value={value === null || value === "" ? "" : String(value)}
      placeholder="Not set"
      helpText={helpText}
      autoComplete="off"
      disabled
    />
  );
}

/**
 * The merchant screen's `saved || storeInfo.x` fallback (index.tsx), plus a note saying which one is
 * showing — the merchant can't tell, but support needs to.
 */
function SavedOrStoreDefault({
  label,
  saved,
  fallback,
}: {
  label: string;
  saved: string | null | undefined;
  fallback: string | null;
}) {
  const usingDefault = !saved && !!fallback;
  return (
    <ReadOnlyField
      label={label}
      value={saved || fallback}
      helpText={
        usingDefault ? "Store default — not saved by the merchant" : undefined
      }
    />
  );
}

/** Passwords never reach the browser — only whether one is saved. */
function SecretField({ label, saved }: { label: string; saved: boolean }) {
  return <ReadOnlyField label={label} value={saved ? "••••••••" : null} />;
}

/** Static look-alike of the merchant's SwitchButton; not clickable. */
function ReadOnlySwitch({ on, label }: { on: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden
        className="relative inline-block w-12 h-6 rounded-full"
        style={{ backgroundColor: on ? "#6bce6a" : "#ddd" }}
      >
        <span
          className={`absolute top-[2px] h-5 w-5 rounded-full bg-white shadow ${on ? "right-[2px]" : "left-[2px]"}`}
        />
      </span>
      <SText>
        {label}: {on ? "on" : "off"}
      </SText>
    </div>
  );
}

/** The merchant's "Connection Settings" box (smtpSettings.custom.tsx), read-only. */
export function SmtpConnectionFields({ smtp }: { smtp: Smtp }) {
  return (
    <div className="border border-pui-border p-4 rounded-pui-control my-4">
      <SStack gap="small">
        <SHeading>Connection Settings</SHeading>
        <Select
          label="SMTP Protocol"
          options={PROTOCOL_OPTIONS}
          value={smtp.protocol || "smtp"}
          disabled
        />
        <div className="sm:flex gap-2">
          <div className="w-full">
            <ReadOnlyField label="SMTP Host" value={smtp.host} />
          </div>
          <div className="w-full">
            <ReadOnlyField label="SMTP Port" value={smtp.port} />
          </div>
        </div>
        <div className="sm:flex gap-2">
          <div className="w-full">
            <ReadOnlyField label="Username" value={smtp.username} />
          </div>
          <div className="w-full">
            <SecretField label="Password" saved={smtp.hasPassword} />
          </div>
        </div>
        <ReadOnlyField label="Timeout (ms)" value={smtp.timeout} />
        <ReadOnlySwitch on={!!smtp.tlsVersion} label="Enable TLS" />
        {smtp.tlsVersion && (
          <Select
            label="TLS Version"
            options={TLS_OPTIONS}
            value={smtp.tlsVersion}
            disabled
          />
        )}
        <ReadOnlySwitch on={smtp.useProxy} label="Enable Proxy" />
        {smtp.useProxy && (
          <>
            <div className="sm:flex gap-2">
              <div className="w-full">
                <ReadOnlyField label="Proxy Host" value={smtp.proxyHost} />
              </div>
              <div className="w-full">
                <ReadOnlyField label="Proxy Port" value={smtp.proxyPort} />
              </div>
            </div>
            <div className="sm:flex gap-2">
              <div className="w-full">
                <ReadOnlyField label="Proxy User" value={smtp.proxyUsername} />
              </div>
              <div className="w-full">
                <SecretField
                  label="Proxy Password"
                  saved={smtp.hasProxyPassword}
                />
              </div>
            </div>
          </>
        )}
      </SStack>
    </div>
  );
}

function GoogleAccount({ google }: { google: StoreSenderDetail["google"] }) {
  const connected = google.lookup === "ok";
  return (
    <SSection>
      <div className="flex items-center gap-4">
        {connected && (
          <SAvatar src={google.user?.picture || GoogleLogo} alt="Google" />
        )}
        <SStack gap="small-400">
          <SText fontWeight="semibold">
            {google.user?.email || "Google Account Integration"}
          </SText>
          <SParagraph color="subdued">
            {connected
              ? "The Google account is connected."
              : "No working Google account — Gmail sends are skipped."}
          </SParagraph>
        </SStack>
      </div>
    </SSection>
  );
}

function CustomSender({ detail }: { detail: StoreSenderDetail }) {
  const smtp = detail.smtp;
  // resolveSender treats anything but 'google' as custom SMTP, so a null provider shows as Custom.
  const provider = smtp?.provider === "google" ? "google" : "custom";

  return (
    <SBox border="base" borderRadius="base" padding="base">
      <SStack gap="base">
        <Select
          label="SMTP Provider"
          options={PROVIDER_OPTIONS}
          value={provider}
          disabled
        />
        {provider === "google" ? (
          <GoogleAccount google={detail.google} />
        ) : smtp ? (
          <>
            <ReadOnlyField label="Mail From" value={smtp.from} />
            <SmtpConnectionFields smtp={smtp} />
          </>
        ) : (
          <SParagraph tone="critical">No SMTP settings saved.</SParagraph>
        )}
      </SStack>
    </SBox>
  );
}

function DefaultSender({ detail }: { detail: StoreSenderDetail }) {
  return (
    <SGrid
      gridTemplateColumns="repeat(auto-fit, minmax(200px, 1fr))"
      gap="base"
    >
      <SavedOrStoreDefault
        label="Sender name"
        saved={detail.notification?.senderName}
        fallback={detail.storeInfo.name}
      />
      <ReadOnlyField label="Sender email" value={DEFAULT_SENDER_EMAIL} />
      <SavedOrStoreDefault
        label="Reply-to"
        saved={detail.notification?.replyTo}
        fallback={detail.storeInfo.email}
      />
    </SGrid>
  );
}

/**
 * The merchant's sender emails and domains (Tracking & Portal → Notification), read-only. Disabled
 * senders are listed too: support is often asked "why isn't my address used?".
 */
export function SenderEmailsCard({ detail }: { detail: StoreSenderDetail }) {
  return (
    <SSection>
      <SStack gap="small">
        <SHeading>Sender emails</SHeading>
        {detail.senders.length === 0 ? (
          <SParagraph color="subdued">No sender emails added.</SParagraph>
        ) : (
          <STable>
            <STableHeaderRow>
              <STableHeader listSlot="primary">Email</STableHeader>
              <STableHeader>Sender name</STableHeader>
              <STableHeader>Reply-to</STableHeader>
              <STableHeader>Enabled</STableHeader>
              <STableHeader>Domain</STableHeader>
            </STableHeaderRow>
            <STableBody>
              {detail.senders.map((s) => (
                <STableRow key={s.email}>
                  <STableCell>
                    <span className="wrap-anywhere">{s.email}</span>
                  </STableCell>
                  <STableCell>{s.senderName}</STableCell>
                  <STableCell>
                    <span className="wrap-anywhere">
                      {s.replyTo ?? "Same as email"}
                    </span>
                  </STableCell>
                  <STableCell>{s.enabled ? "Yes" : "No"}</STableCell>
                  <STableCell>
                    <SBadge tone={s.domainVerified ? "success" : "critical"}>
                      {s.domainVerified ? "Verified" : "Not verified"}
                    </SBadge>
                  </STableCell>
                </STableRow>
              ))}
            </STableBody>
          </STable>
        )}
        {detail.domains.length > 0 && (
          <STable>
            <STableHeaderRow>
              <STableHeader listSlot="primary">Domain</STableHeader>
              <STableHeader>Status</STableHeader>
              <STableHeader>Last checked</STableHeader>
              <STableHeader>Last error</STableHeader>
            </STableHeaderRow>
            <STableBody>
              {detail.domains.map((d) => (
                <STableRow key={d.domain}>
                  <STableCell>
                    <span className="wrap-anywhere">{d.domain}</span>
                  </STableCell>
                  <STableCell>
                    {`${d.status}${d.dkimVerified ? " · DKIM ✓" : ""}${d.returnPathVerified ? " · Return-Path ✓" : ""}`}
                  </STableCell>
                  <STableCell>
                    {d.lastCheckedAt
                      ? new Date(d.lastCheckedAt).toLocaleString()
                      : "Never"}
                  </STableCell>
                  <STableCell>
                    <span className="wrap-anywhere">{d.lastError ?? "—"}</span>
                  </STableCell>
                </STableRow>
              ))}
            </STableBody>
          </STable>
        )}
      </SStack>
    </SSection>
  );
}

const TABS = [{ content: "Notify customer" }, { content: "Notify merchant" }];

/**
 * The tab is owned by the caller: the email templates card below is filtered by the same tab,
 * exactly as in the merchant app.
 */
export default function SenderSettingsCard({
  detail,
  selectedTab,
  onSelectTab,
}: {
  detail: StoreSenderDetail;
  selectedTab: number;
  onSelectTab: (tab: number) => void;
}) {
  // A store that never saved the screen has no row; the merchant app shows DEFAULT for it.
  const senderFrom = detail.notification?.senderFrom ?? "DEFAULT";
  // Same gates as the merchant's senderInfo.tsx: own SMTP/Gmail is offered to grandfathered
  // stores only, and enabled sender emails replace the default address.
  const legacyAllowed = detail.notification?.legacySmtpAllowed === true;
  const senderEmailsActive = detail.senders.some((s) => s.enabled);
  const choices = [
    {
      label: (
        <>
          Use default email{" "}
          <span className="text-pui-link">({DEFAULT_SENDER_EMAIL})</span>
        </>
      ),
      value: "DEFAULT",
    },
    ...(legacyAllowed
      ? [{ label: "Use custom domain email (SMTP setup)", value: "CUSTOM" }]
      : []),
  ];

  return (
    <SSection>
      <Tabs tabs={TABS} selected={selectedTab} onSelect={onSelectTab} />
      <div className="-mx-4 my-4">
        <SDivider />
      </div>

      {selectedTab === 0 ? (
        <SStack gap="small">
          <SHeading>Sender info</SHeading>
          {senderFrom === "DEFAULT" && senderEmailsActive && (
            <SBanner tone="info">
              Emails are sent from your own sender emails. Manage them in
              Tracking &amp; Portal → Notification.
            </SBanner>
          )}
          {senderFrom === "CUSTOM" && !legacyAllowed && (
            <SBanner tone="warning">
              Your own SMTP / Gmail sender is no longer available for this
              store, so emails are not being sent. Choose the default email and
              save.
            </SBanner>
          )}
          {/* Only the unselected choices are disabled: Polaris hides the dot on a disabled radio, and
              support has to see which one is on. The selected one has nothing to switch to. */}
          <ChoiceList
            label="Sender info"
            labelHidden
            choices={choices.map((choice) => ({
              ...choice,
              disabled: choice.value !== senderFrom,
            }))}
            selected={[senderFrom]}
          />
          {senderFrom === "DEFAULT" ? (
            <DefaultSender detail={detail} />
          ) : legacyAllowed ? (
            <CustomSender detail={detail} />
          ) : null}
        </SStack>
      ) : (
        <SStack gap="small">
          <SHeading>Recipient info</SHeading>
          <div className="sm:w-1/3">
            <SavedOrStoreDefault
              label="Recipient email address"
              saved={detail.notification?.merchantEmail}
              fallback={detail.storeInfo.email}
            />
          </div>
        </SStack>
      )}
    </SSection>
  );
}
