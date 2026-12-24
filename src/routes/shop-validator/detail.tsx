import {
  Badge,
  Banner,
  BlockStack,
  Button,
  Card,
  DescriptionList,
  InlineGrid,
  InlineStack,
  Page,
  SkeletonBodyText,
  Text,
} from "@shopify/polaris";
import { ArrowLeftIcon } from "@shopify/polaris-icons";
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import TopBarContent, {
  TopBarTitle,
} from "../../components/layout/topbar-content";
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

function Detail({ storeId }: { storeId: string }) {
  const navigate = useNavigate();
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
    <>
      <TopBarContent
        heading={
          <InlineStack gap="200" blockAlign="center" wrap={false}>
            <Button
              icon={ArrowLeftIcon}
              variant="tertiary"
              accessibilityLabel="Back to the store list"
              onClick={() => navigate(`/shop-validator${listSearch}`)}
            />
            <TopBarTitle>{shop?.name ?? shop?.domain ?? "Store"}</TopBarTitle>
          </InlineStack>
        }
      />
      <Page>
        <BlockStack gap="400">
          {loadError && <Banner tone="critical">{loadError}</Banner>}
          {warnings && (
            <Banner
              tone={warnings.length ? "warning" : "success"}
              title={
                warnings.length
                  ? "Status saved, but some cleanup failed"
                  : "Status saved"
              }
              onDismiss={() => setWarnings(null)}
            >
              {warnings.length > 0 &&
                warnings.map((warning) => <p key={warning}>{warning}</p>)}
            </Banner>
          )}

          {!shop && !loadError && (
            <Card>
              <SkeletonBodyText lines={8} />
            </Card>
          )}

          {shop && (
            <>
              {shop.suspicious && (
                <Banner tone="warning" title="This status may be wrong">
                  The DB says {STATUS[shop.appStatus].label.toLowerCase()}, but
                  the store has no working session. Ask Shopify below to be
                  sure.
                </Banner>
              )}

              <InlineGrid columns={{ xs: 1, md: 2 }} gap="400">
                <Card>
                  <BlockStack gap="200">
                    <InlineStack align="space-between" blockAlign="center">
                      <Text as="h2" variant="headingMd">
                        Store
                      </Text>
                      <Button onClick={() => setEditing(true)}>
                        Change status
                      </Button>
                    </InlineStack>
                    <DescriptionList
                      gap="tight"
                      items={[
                        {
                          term: "DB status",
                          description: (
                            <Badge tone={STATUS[shop.appStatus].tone}>
                              {STATUS[shop.appStatus].label}
                            </Badge>
                          ),
                        },
                        { term: "Domain", description: shop.domain },
                        {
                          term: "Shopify store ID",
                          description: shop.shopifyStoreId,
                        },
                        { term: "Email", description: shop.email ?? "—" },
                        { term: "Country", description: shop.country ?? "—" },
                        {
                          term: "Shopify plan",
                          description: `${shop.plan ?? "—"}${shop.development ? " (development store)" : ""}`,
                        },
                        {
                          term: "Installed",
                          description: formatDateTime(shop.installedAt),
                        },
                        {
                          term: "Uninstalled",
                          description: formatDateTime(shop.uninstalledAt),
                        },
                        {
                          term: "Last updated",
                          description: formatDateTime(shop.updatedAt),
                        },
                        ...(shop.suspendReason
                          ? [
                              {
                                term: "Suspension reason",
                                description: shop.suspendReason,
                              },
                            ]
                          : []),
                      ]}
                    />
                  </BlockStack>
                </Card>

                <Card>
                  <BlockStack gap="200">
                    <Text as="h2" variant="headingMd">
                      Stored session
                    </Text>
                    <DescriptionList
                      gap="tight"
                      items={[
                        {
                          term: "Session",
                          description: (
                            <Badge tone={SESSION[shop.session].tone}>
                              {SESSION[shop.session].label}
                            </Badge>
                          ),
                        },
                        ...(info
                          ? [
                              {
                                term: "Access token expires",
                                description: info.accessTokenExpiresAt
                                  ? formatDateTime(info.accessTokenExpiresAt)
                                  : "Never (old token type)",
                              },
                              {
                                term: "Refresh token expires",
                                description: info.hasRefreshToken
                                  ? formatDateTime(info.refreshTokenExpiresAt)
                                  : "No refresh token",
                              },
                              {
                                term: "Scopes",
                                description: (
                                  <span className="break-words">
                                    {info.scope?.split(",").join(", ") || "—"}
                                  </span>
                                ),
                              },
                            ]
                          : []),
                      ]}
                    />
                    {info?.hasRefreshToken && (
                      <Text as="p" tone="subdued" variant="bodySm">
                        An expired access token is normal: it is renewed on the
                        next use.
                      </Text>
                    )}
                  </BlockStack>
                </Card>
              </InlineGrid>

              <Card>
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">
                    Live checks
                  </Text>
                  <InlineStack gap="200">
                    <Button
                      onClick={() => void checkSession()}
                      loading={busy === "session"}
                      disabled={busy !== null}
                    >
                      Validate session
                    </Button>
                    <Button
                      onClick={() => void checkInstallation()}
                      loading={busy === "installation"}
                      disabled={busy !== null}
                    >
                      Check install with Partner API
                    </Button>
                  </InlineStack>
                  {checkError && <Banner tone="critical">{checkError}</Banner>}
                  {session && (
                    <Banner
                      tone={SESSION_RESULT[session.result].tone}
                      title={`Session: ${SESSION_RESULT[session.result].title}`}
                    >
                      {session.detail && <p>{session.detail}</p>}
                      <p>Checked {formatDateTime(session.checkedAt)}</p>
                    </Banner>
                  )}
                  {installation && (
                    <Banner
                      tone={INSTALL_RESULT[installation.result].tone}
                      title={`Partner API: ${INSTALL_RESULT[installation.result].title}`}
                      action={
                        installation.result === "UNINSTALLED" &&
                        shop.appStatus !== "UNINSTALLED"
                          ? {
                              content: "Change status",
                              onAction: () => setEditing(true),
                            }
                          : undefined
                      }
                    >
                      {installation.occurredAt && (
                        <p>Since {formatDateTime(installation.occurredAt)}</p>
                      )}
                      {installation.detail && <p>{installation.detail}</p>}
                      <p>Checked {formatDateTime(installation.checkedAt)}</p>
                    </Banner>
                  )}
                  {installation?.payload && (
                    <PartnerPayload payload={installation.payload} />
                  )}
                </BlockStack>
              </Card>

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
        </BlockStack>
      </Page>
    </>
  );
}
