import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useLocation, useParams } from "react-router";
import {
  Page,
  SBadge,
  SBanner,
  SButton,
  SHeading,
  SParagraph,
  SSection,
  SText,
  SkeletonText,
} from "../../components/ui";
import { apiFetch } from "../../lib/api-client";
import {
  errorText,
  formatDateTime,
  INSTALL_RESULT,
  SESSION,
  SESSION_RESULT,
  STATUS,
} from "./labels";
import PartnerPayload from "./partner-payload";
import StatusModal from "./status-modal";
import type {
  InstallationCheckResult,
  SessionCheckResult,
  ShopDetail,
} from "./type";

/** Remounted per store, so one store's check results can never show under another. */
export default function ShopValidatorDetail() {
  const { storeId = "" } = useParams();
  return <Detail key={storeId} storeId={storeId} />;
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[10rem_minmax(0,1fr)] gap-3 py-1.5">
      <dt>
        <SText color="subdued">{term}</SText>
      </dt>
      <dd className="[overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

function Detail({ storeId }: { storeId: string }) {
  const location = useLocation();
  const listSearch =
    (location.state as { listSearch?: string } | null)?.listSearch ?? "";

  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [session, setSession] = useState<SessionCheckResult | null>(null);
  const [installation, setInstallation] =
    useState<InstallationCheckResult | null>(null);
  const [busy, setBusy] = useState<"session" | "installation" | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [warnings, setWarnings] = useState<string[] | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const data = await apiFetch<ShopDetail>(
          `admin/shop-validator/${storeId}`,
          { signal },
        );
        if (signal?.aborted) return;
        setShop(data);
        setLoadError(null);
      } catch (e: unknown) {
        if (!signal?.aborted) setLoadError(errorText(e));
      }
    },
    [storeId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const checkSession = async () => {
    setBusy("session");
    setCheckError(null);
    setSession(null);
    try {
      setSession(
        await apiFetch<SessionCheckResult>(
          `admin/shop-validator/${storeId}/validate-session`,
          { method: "POST" },
        ),
      );
      // The check may have renewed the token, which moves the expiry dates.
      await load();
    } catch (e: unknown) {
      setCheckError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const checkInstallation = async () => {
    setBusy("installation");
    setCheckError(null);
    setInstallation(null);
    try {
      setInstallation(
        await apiFetch<InstallationCheckResult>(
          `admin/shop-validator/${storeId}/check-installation`,
          { method: "POST" },
        ),
      );
    } catch (e: unknown) {
      setCheckError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const info = shop?.sessionInfo;

  return (
    <Page
      title={shop?.name ?? shop?.domain ?? "Store"}
      back={{
        label: "Shop validator",
        href: `/shop-validator${listSearch}`,
      }}
    >
      {loadError && <SBanner tone="critical">{loadError}</SBanner>}
      {warnings && (
        <SBanner
          tone={warnings.length ? "warning" : "success"}
          heading={
            warnings.length
              ? "Status saved, but some cleanup failed"
              : "Status saved"
          }
          dismissible
          onDismiss={() => setWarnings(null)}
        >
          {warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </SBanner>
      )}

      {!shop && !loadError && (
        <SSection>
          <SkeletonText lines={8} />
        </SSection>
      )}

      {shop && (
        <>
          {shop.suspicious && (
            <SBanner tone="warning" heading="This status may be wrong">
              The DB says {STATUS[shop.appStatus].label.toLowerCase()}, but the
              store has no working session. Ask Shopify below to be sure.
            </SBanner>
          )}

          <div className="grid items-start gap-4 md:grid-cols-2">
            <SSection>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <SHeading>Store</SHeading>
                  <SButton onClick={() => setEditing(true)}>
                    Change status
                  </SButton>
                </div>
                <dl className="divide-y divide-pui-border-subdued">
                  <Fact term="DB status">
                    <SBadge tone={STATUS[shop.appStatus].tone}>
                      {STATUS[shop.appStatus].label}
                    </SBadge>
                  </Fact>
                  <Fact term="Domain">{shop.domain}</Fact>
                  <Fact term="Shopify store ID">{shop.shopifyStoreId}</Fact>
                  <Fact term="Email">{shop.email ?? "—"}</Fact>
                  <Fact term="Country">{shop.country ?? "—"}</Fact>
                  <Fact term="Shopify plan">
                    {`${shop.plan ?? "—"}${shop.development ? " (development store)" : ""}`}
                  </Fact>
                  <Fact term="Installed">
                    {formatDateTime(shop.installedAt)}
                  </Fact>
                  <Fact term="Uninstalled">
                    {formatDateTime(shop.uninstalledAt)}
                  </Fact>
                  <Fact term="Last updated">
                    {formatDateTime(shop.updatedAt)}
                  </Fact>
                  {shop.suspendReason && (
                    <Fact term="Suspension reason">{shop.suspendReason}</Fact>
                  )}
                </dl>
              </div>
            </SSection>

            <SSection>
              <div className="flex flex-col gap-2">
                <div className="flex min-h-7 items-center">
                  <SHeading>Stored session</SHeading>
                </div>
                <dl className="divide-y divide-pui-border-subdued">
                  <Fact term="Session">
                    <SBadge tone={SESSION[shop.session].tone}>
                      {SESSION[shop.session].label}
                    </SBadge>
                  </Fact>
                  {info && (
                    <>
                      <Fact term="Access token expires">
                        {info.accessTokenExpiresAt
                          ? formatDateTime(info.accessTokenExpiresAt)
                          : "Never (old token type)"}
                      </Fact>
                      <Fact term="Refresh token expires">
                        {info.hasRefreshToken
                          ? formatDateTime(info.refreshTokenExpiresAt)
                          : "No refresh token"}
                      </Fact>
                      <Fact term="Scopes">
                        {info.scope?.split(",").join(", ") || "—"}
                      </Fact>
                    </>
                  )}
                </dl>
                {info?.hasRefreshToken && (
                  <SParagraph color="subdued">
                    An expired access token is normal: it is renewed on the next
                    use.
                  </SParagraph>
                )}
              </div>
            </SSection>
          </div>

          <SSection>
            <div className="flex flex-col gap-4">
              <SHeading>Live checks</SHeading>
              <div className="flex flex-wrap gap-2">
                <SButton
                  onClick={() => void checkSession()}
                  loading={busy === "session"}
                  disabled={busy !== null}
                >
                  Validate session
                </SButton>
                <SButton
                  onClick={() => void checkInstallation()}
                  loading={busy === "installation"}
                  disabled={busy !== null}
                >
                  Check install with Partner API
                </SButton>
              </div>
              {checkError && <SBanner tone="critical">{checkError}</SBanner>}
              {session && (
                <SBanner
                  tone={SESSION_RESULT[session.result].tone}
                  heading={`Session: ${SESSION_RESULT[session.result].title}`}
                >
                  {session.detail && <p>{session.detail}</p>}
                  <p>Checked {formatDateTime(session.checkedAt)}</p>
                </SBanner>
              )}
              {installation && (
                <SBanner
                  tone={INSTALL_RESULT[installation.result].tone}
                  heading={`Partner API: ${INSTALL_RESULT[installation.result].title}`}
                >
                  {installation.occurredAt && (
                    <p>Since {formatDateTime(installation.occurredAt)}</p>
                  )}
                  {installation.detail && <p>{installation.detail}</p>}
                  <p>Checked {formatDateTime(installation.checkedAt)}</p>
                  {installation.result === "UNINSTALLED" &&
                    shop.appStatus !== "UNINSTALLED" && (
                      <SButton
                        slot="secondary-actions"
                        onClick={() => setEditing(true)}
                      >
                        Change status
                      </SButton>
                    )}
                </SBanner>
              )}
              {installation?.payload && (
                <PartnerPayload payload={installation.payload} />
              )}
            </div>
          </SSection>

          {editing && (
            <StatusModal
              shop={shop}
              installation={installation}
              onClose={() => setEditing(false)}
              onSaved={(result) => {
                setShop(result.store);
                setWarnings(result.warnings);
                setSession(null); // the session it described may be gone now
                setEditing(false);
              }}
            />
          )}
        </>
      )}
    </Page>
  );
}
