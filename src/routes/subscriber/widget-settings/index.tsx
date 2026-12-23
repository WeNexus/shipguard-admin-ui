import { useEffect, useState, type ReactNode } from "react";
import {
  SBanner,
  SButton,
  SDivider,
  SkeletonText,
  SParagraph,
  SSection,
  SStack,
  Tabs,
} from "../../../components/ui";
import { apiFetch } from "../../../lib/api-client";
import CartPage from "./cart-page";
import CheckoutPage from "./checkout-page";
import ThankYouPage from "./thank-you-page";
import {
  DEFAULTS_PREVIEW,
  NOT_SET_UP,
  UNINSTALLED,
  type StatusCopy,
  type WidgetPage,
} from "./copy";
import StoreStatusCard from "./shared/store-status-card";
import type { WidgetSettingsData } from "./types";

/**
 * Widget Settings tab — read-only view of the merchant's cart, checkout and thank-you widgets, so
 * support can see what the merchant's customers see without asking for screenshots.
 */
const WidgetSettings = ({ domain }: { domain?: string }) => {
  const [data, setData] = useState<WidgetSettingsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState(0);
  const [showDefaults, setShowDefaults] = useState(false);

  useEffect(() => {
    if (!domain) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    apiFetch<WidgetSettingsData>("admin/subscribers/widget-settings", {
      query: { shop: domain },
      signal: controller.signal,
    })
      .then(setData)
      .catch((err) => {
        if (err?.name !== "AbortError")
          setError(err?.message ?? "Request failed");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [domain, reloadKey]);

  if (loading && !data) {
    return (
      <SSection>
        <div aria-busy="true">
          <SkeletonText lines={6} />
        </div>
      </SSection>
    );
  }

  if (error || !data) {
    return (
      <SBanner tone="critical" heading="Couldn't load this page">
        {error}
        <SButton
          slot="secondary-actions"
          variant="secondary"
          onClick={() => setReloadKey((k) => k + 1)}
        >
          Try again
        </SButton>
      </SBanner>
    );
  }

  // Checkout Page is Shopify Plus only in the storefront app, so hide it the same way here.
  const tabs: { id: WidgetPage; content: string }[] = [
    { id: "cart", content: "Cart Page" },
    ...(data.isShopifyPlus
      ? [{ id: "checkout" as const, content: "Checkout Page" }]
      : []),
    { id: "thankYou", content: "Thank You Page" },
  ];
  const page = tabs[selected]?.id ?? "cart";

  return (
    <SStack gap="base">
      {data.uninstalled && <StatusBanner copy={UNINSTALLED} />}

      {!data.setUp && (
        <StatusBanner copy={NOT_SET_UP}>
          <SButton
            slot="secondary-actions"
            variant="secondary"
            onClick={() => setShowDefaults((v) => !v)}
          >
            {showDefaults ? "Hide starting settings" : "Show starting settings"}
          </SButton>
        </StatusBanner>
      )}

      {(data.setUp || showDefaults) && (
        <>
          <Tabs
            tabs={tabs}
            selected={selected}
            onSelect={setSelected}
            accessibilityLabel="Widget pages"
          />
          {!data.setUp && <SBanner tone="info">{DEFAULTS_PREVIEW}</SBanner>}
          <StoreStatusCard data={data} page={page} />
          {/* Set the status apart from the settings, so it reads as the answer, not one more card. */}
          <div className="py-2">
            <SDivider />
          </div>
          {page === "cart" && <CartPage data={data} />}
          {page === "checkout" && <CheckoutPage data={data} />}
          {page === "thankYou" && <ThankYouPage data={data} />}
        </>
      )}
    </SStack>
  );
};

const StatusBanner = ({
  copy,
  children,
}: {
  copy: StatusCopy;
  children?: ReactNode;
}) => (
  <SBanner tone={copy.tone} heading={copy.title}>
    <SStack gap="small-200">
      <SParagraph>{copy.body}</SParagraph>
      {copy.action && (
        <SParagraph fontWeight="semibold">What to do: {copy.action}</SParagraph>
      )}
    </SStack>
    {/* Direct child of the banner: the button in it names the banner's action slot. */}
    {children}
  </SBanner>
);

export default WidgetSettings;
