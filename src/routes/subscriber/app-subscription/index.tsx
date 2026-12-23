import { useEffect, useState, type ReactNode } from "react";
import {
  Collapsible,
  SBadge,
  SBanner,
  SButton,
  SParagraph,
  SProgress,
  SSection,
  SStack,
  SText,
  SkeletonText,
} from "../../../components/ui";
import { apiFetch } from "../../../lib/api-client";
import { describeVerdict, formatDate, HISTORY_STATUS, usd } from "./copy";
import type { StoreBilling, StoreBillingSubscription } from "./types";

/**
 * App Subscription tab — tells support, in plain words, whether this merchant can use the app and
 * what to do if not. Everything comes live from Shopify; "Check again" asks Shopify again.
 */
const AppSubscription = ({ domain }: { domain?: string }) => {
  const [data, setData] = useState<StoreBilling | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!domain) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    apiFetch<StoreBilling>("admin/subscribers/billing", {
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

  const recheck = () => setReloadKey((k) => k + 1);

  if (loading && !data) {
    return (
      <SSection>
        <div aria-busy="true">
          <SkeletonText lines={6} />
        </div>
      </SSection>
    );
  }

  // The request itself failed — distinct from "Shopify didn't answer", which arrives as a verdict.
  if (error || !data) {
    return (
      <SBanner tone="critical" heading="Couldn't load this page">
        <SParagraph>{error}</SParagraph>
        <SButton slot="secondary-actions" onClick={recheck}>
          Try again
        </SButton>
      </SBanner>
    );
  }

  // Unreachable has no plan to show either way, so let the right column take the full width
  // rather than leave an empty half.
  const main = data.subscription ? (
    <PlanCard subscription={data.subscription} />
  ) : data.verdict === "SHOPIFY_UNREACHABLE" ? null : (
    <NoSubscriptionCard />
  );

  return (
    <SStack gap="base">
      <VerdictBanner data={data} loading={loading} onRecheck={recheck} />
      <div
        className={`grid grid-cols-1 items-start gap-4 ${main ? "md:grid-cols-2" : ""}`}
      >
        {main && <div className="min-w-0">{main}</div>}
        <SStack gap="base">
          <HistoryCard data={data} />
          <TechnicalDetails data={data} />
        </SStack>
      </div>
    </SStack>
  );
};

const VerdictBanner = ({
  data,
  loading,
  onRecheck,
}: {
  data: StoreBilling;
  loading: boolean;
  onRecheck: () => void;
}) => {
  const copy = describeVerdict(data);
  return (
    <SBanner tone={copy.tone} heading={copy.title}>
      <SStack gap="small-200">
        <SParagraph>{copy.body}</SParagraph>
        {copy.action && (
          <SParagraph fontWeight="semibold">
            What to do: {copy.action}
          </SParagraph>
        )}
        <SText color="subdued">
          Checked with Shopify at{" "}
          {new Date(data.checkedAt).toLocaleTimeString()}
        </SText>
      </SStack>
      <SButton slot="secondary-actions" loading={loading} onClick={onRecheck}>
        Check again
      </SButton>
    </SBanner>
  );
};

/** Things that are true of an active plan but read like bugs to anyone who doesn't know billing. */
const PlanWarnings = ({
  subscription,
}: {
  subscription: StoreBillingSubscription;
}) => {
  const inTrial =
    subscription.trialEndsAt &&
    new Date(subscription.trialEndsAt).getTime() > Date.now();

  return (
    <>
      {subscription.test && (
        <SBanner tone="warning" heading="This is a test charge">
          <SParagraph>
            Shopify is not billing the merchant real money for this
            subscription. Normal for development stores; on a live store it
            needs a developer to look.
          </SParagraph>
        </SBanner>
      )}
      {subscription.restrictsCheckoutWidget && (
        <SBanner tone="info" heading="Standard plan limits">
          <SParagraph>
            The checkout widget and location-based settings are turned off on
            the Standard plan. If the merchant says these don't work, this is
            why — they need Plus or Pay As You Go.
          </SParagraph>
        </SBanner>
      )}
      {inTrial && (
        <SBanner tone="info" heading="In free trial">
          <SParagraph>
            Free trial until {formatDate(subscription.trialEndsAt)}. The first
            bill comes after that.
          </SParagraph>
        </SBanner>
      )}
    </>
  );
};

const PlanCard = ({
  subscription,
}: {
  subscription: StoreBillingSubscription;
}) => {
  const discounted = subscription.monthlyPrice < subscription.listPrice;
  const cap = subscription.usageCap;

  return (
    <SStack gap="base">
      <PlanWarnings subscription={subscription} />
      <SSection heading={`${subscription.planName} plan`}>
        <SBadge slot="accessory" tone="success">
          Active
        </SBadge>
        <SStack gap="small">
          <Row label="Monthly price">
            {usd(subscription.monthlyPrice)}
            {discounted && (
              <>
                {" "}
                <SText color="subdued">
                  (discounted from {usd(subscription.listPrice)})
                </SText>
              </>
            )}
          </Row>
          <Row label="Per-order fee">
            {subscription.hasUsageCharge ? "Yes" : "No"}
          </Row>
          {subscription.hasUsageCharge && (
            <Row label="Per-order fees this cycle">
              <SStack gap="small-300">
                <span>
                  {usd(subscription.usageUsed)}
                  {cap !== null && ` of ${usd(cap)} limit`}
                </span>
                {cap !== null && cap > 0 && (
                  <SProgress
                    accessibilityLabel="Per-order fees this cycle"
                    max={cap}
                    value={Math.min(cap, subscription.usageUsed)}
                    tone={subscription.usageUsed >= cap ? "critical" : "auto"}
                  />
                )}
                {cap !== null && subscription.usageUsed >= cap && (
                  <SText tone="critical">
                    Limit reached — Shopify won't allow more per-order fees
                    until the next cycle.
                  </SText>
                )}
              </SStack>
            </Row>
          )}
          <Row label="Next bill">
            {formatDate(subscription.currentPeriodEnd)}
          </Row>
          <Row label="Subscribed since">
            {formatDate(subscription.createdAt)}
          </Row>
        </SStack>
      </SSection>
    </SStack>
  );
};

/** Said out loud, not left as an empty card — "nothing here" is the finding. */
const NoSubscriptionCard = () => {
  return (
    <SSection heading="No active subscription">
      <SBadge slot="accessory" tone="critical">
        None
      </SBadge>
      <SParagraph color="subdued">
        Shopify has no active subscription for this store right now. See the
        message above for what that means for this merchant.
      </SParagraph>
    </SSection>
  );
};

const HistoryCard = ({ data }: { data: StoreBilling }) => {
  if (data.verdict === "UNINSTALLED" || data.verdict === "SHOPIFY_UNREACHABLE")
    return null;

  return (
    <SSection heading="Recent subscriptions">
      <SStack gap="small">
        {data.history.length === 0 ? (
          <SParagraph color="subdued">
            Shopify has no record of this store ever subscribing.
          </SParagraph>
        ) : (
          data.history.map((entry) => {
            const status = HISTORY_STATUS[entry.status] ?? {
              label: entry.status,
              tone: undefined,
            };
            return (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-x-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <SText fontWeight="semibold">{entry.name}</SText>
                  <SBadge tone={status.tone}>{status.label}</SBadge>
                  {entry.test && <SBadge tone="warning">Test</SBadge>}
                </div>
                <SText color="subdued">
                  Started {formatDate(entry.createdAt)}
                </SText>
              </div>
            );
          })
        )}
      </SStack>
    </SSection>
  );
};

/** For escalating to a developer — support never needs to read this. */
const TechnicalDetails = ({ data }: { data: StoreBilling }) => {
  // When Shopify didn't answer, the error text is the only thing a developer will ask for.
  const [open, setOpen] = useState(data.verdict === "SHOPIFY_UNREACHABLE");
  return (
    <SSection>
      <div>
        <SButton
          variant="tertiary"
          icon={open ? "chevron-up" : "chevron-down"}
          onClick={() => setOpen((o) => !o)}
        >
          Technical details (for developers)
        </SButton>
        <Collapsible id="billing-technical-details" open={open}>
          <div className="flex flex-col gap-2 pt-3">
            <Row label="Verdict">{data.verdict}</Row>
            <Row label="Pricing group">{data.pricingGroup}</Row>
            <Row label="App status">{data.store.appStatus}</Row>
            <Row label="Installed">{formatDate(data.store.installedAt)}</Row>
            {data.store.uninstalledAt && (
              <Row label="Uninstalled">
                {formatDate(data.store.uninstalledAt)}
              </Row>
            )}
            {data.subscription && (
              <>
                <Row label="Subscription ID">{data.subscription.id}</Row>
                <Row label="Shopify status">{data.subscription.status}</Row>
                <Row label="Interval">{data.subscription.interval ?? "—"}</Row>
              </>
            )}
            {data.shopifyError && (
              <Row label="Shopify error">{data.shopifyError}</Row>
            )}
            <Row label="Checked at">
              {new Date(data.checkedAt).toLocaleString()}
            </Row>
          </div>
        </Collapsible>
      </div>
    </SSection>
  );
};

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-start gap-4 font-pui text-[13px] leading-5 tracking-[-0.13px] text-pui-text">
    <div className="w-[140px] shrink-0">
      <SText color="subdued">{label}</SText>
    </div>
    <div className="break-words min-w-0">{children}</div>
  </div>
);

export default AppSubscription;
