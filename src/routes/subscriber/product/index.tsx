import { useEffect, useState, type ReactNode } from "react";
import {
  Collapsible,
  SBadge,
  SBanner,
  SButton,
  SDivider,
  SHeading,
  SLink,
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
  SThumbnail,
  SkeletonText,
} from "../../../components/ui";
import { apiFetch } from "../../../lib/api-client";
import { formatDate } from "../app-subscription/copy";
import { CHECK_COPY, PRICE_TYPE_LABEL, SYNC_STATUS } from "./copy";
import type {
  StoreProduct,
  StoreProductDetail,
  StoreProductResync,
} from "./types";

/**
 * Product tab — the ShipGuard protection product as Shopify, the storefront and our records each
 * see it, for "protection isn't being added to the cart". Read live; "Re-sync product" queues the
 * same repair job the merchant's own saves trigger.
 */
const Product = ({ domain }: { domain?: string }) => {
  const [data, setData] = useState<StoreProduct | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!domain) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    apiFetch<StoreProduct>("admin/subscribers/product", {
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
          <SkeletonText lines={8} />
        </div>
      </SSection>
    );
  }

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

  return (
    <SStack gap="base">
      <ChecksBanner data={data} loading={loading} onRecheck={recheck} />
      <Resync domain={domain!} data={data} onQueued={recheck} />
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        <div className="min-w-0">
          {data.product ? (
            <ProductCard product={data.product} expected={data.expected} />
          ) : (
            <NoProductCard data={data} />
          )}
        </div>
        <SStack gap="base">
          <StatsCard data={data} />
          <SettingsCard data={data} />
          <LastSyncCard data={data} />
        </SStack>
      </div>
      {data.product && (
        <VariantsCard
          product={data.product}
          currency={data.config.currencyCode}
          expectedSku={data.expected.sku}
        />
      )}
      <TechnicalDetails data={data} />
    </SStack>
  );
};

const ChecksBanner = ({
  data,
  loading,
  onRecheck,
}: {
  data: StoreProduct;
  loading: boolean;
  onRecheck: () => void;
}) => {
  const checkedAt = (
    <SText color="subdued">
      Checked with Shopify at {new Date(data.checkedAt).toLocaleTimeString()}
    </SText>
  );
  const checkAgain = (
    <SButton slot="secondary-actions" loading={loading} onClick={onRecheck}>
      Check again
    </SButton>
  );

  if (data.checks.length === 0) {
    return (
      <SBanner tone="success" heading="Protection product looks healthy">
        <SStack gap="small-200">
          <SParagraph>
            The product exists, is active on the Online Store, and matches what
            the storefront was given. If protection still isn't added, the cause
            is likely in the theme (see Widget Settings).
          </SParagraph>
          {checkedAt}
        </SStack>
        {checkAgain}
      </SBanner>
    );
  }

  const worst = data.checks[0].severity;
  return (
    <SBanner
      tone={worst}
      heading={`${data.checks.length} thing${data.checks.length === 1 ? "" : "s"} to look at`}
    >
      <SStack gap="small">
        {data.checks.map((check) => {
          const copy = CHECK_COPY[check.code];
          return (
            <SStack gap="small-300" key={check.code}>
              <SStack direction="inline" gap="small-200" alignItems="center">
                <SBadge tone={check.severity}>{check.severity}</SBadge>
                <SText fontWeight="semibold">{copy?.title ?? check.code}</SText>
              </SStack>
              {copy && (
                <>
                  <SParagraph>{copy.body}</SParagraph>
                  <SParagraph color="subdued">
                    What to do: {copy.action}
                  </SParagraph>
                </>
              )}
            </SStack>
          );
        })}
        {checkedAt}
      </SStack>
      {checkAgain}
    </SBanner>
  );
};

/**
 * Two-step on purpose: a re-sync deletes and recreates every variant, so carts holding the old
 * protection line lose it. Worth one extra click to confirm.
 */
const Resync = ({
  domain,
  data,
  onQueued,
}: {
  domain: string;
  data: StoreProduct;
  onQueued: () => void;
}) => {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    tone: "success" | "info" | "critical";
    text: string;
  } | null>(null);

  const suggested = data.checks.some((c) => CHECK_COPY[c.code]?.resyncFixes);
  const blocked = data.uninstalled || !data.config.setUp;

  const run = () => {
    setBusy(true);
    apiFetch<StoreProductResync>("admin/subscribers/product/resync", {
      method: "POST",
      query: { shop: domain },
    })
      .then((res) => {
        setResult(
          res.alreadyQueued
            ? {
                tone: "info",
                text: "A sync was already queued — no new one started. Check again in a minute.",
              }
            : {
                tone: "success",
                text: "Re-sync queued. It usually finishes within a minute — then click “Check again”.",
              },
        );
        onQueued();
      })
      .catch((err) =>
        setResult({
          tone: "critical",
          text: err?.message ?? "Re-sync failed to start",
        }),
      )
      .finally(() => {
        setBusy(false);
        setConfirming(false);
      });
  };

  return (
    <SSection>
      <SStack gap="small">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SStack gap="small-300">
            <SHeading>Re-sync product</SHeading>
            <SParagraph color="subdued">
              Rebuilds the protection product in Shopify from the merchant's
              saved settings: recreates price options, fixes SKU, status, tags
              and image, removes duplicates. It does not fix a changed handle or
              a missing Online Store channel.
            </SParagraph>
          </SStack>
          {!confirming && (
            <SButton
              variant={suggested ? "primary" : "secondary"}
              disabled={blocked}
              onClick={() => {
                setResult(null);
                setConfirming(true);
              }}
            >
              Re-sync product
            </SButton>
          )}
        </div>
        {confirming && (
          <SBanner
            tone="warning"
            heading="Re-sync this store's protection product?"
          >
            <SStack gap="small-200">
              <SParagraph>
                Every price option is recreated with a new id. Shoppers who
                already have protection in their cart may need to add it again.
              </SParagraph>
              <SStack direction="inline" gap="small-200">
                <SButton variant="primary" loading={busy} onClick={run}>
                  Yes, re-sync
                </SButton>
                <SButton disabled={busy} onClick={() => setConfirming(false)}>
                  Cancel
                </SButton>
              </SStack>
            </SStack>
          </SBanner>
        )}
        {result && (
          <SBanner
            tone={result.tone}
            dismissible
            onDismiss={() => setResult(null)}
          >
            <SParagraph>{result.text}</SParagraph>
          </SBanner>
        )}
      </SStack>
    </SSection>
  );
};

const ProductCard = ({
  product,
  expected,
}: {
  product: StoreProductDetail;
  expected: StoreProduct["expected"];
}) => {
  const handleOk = product.handle === expected.handle;
  return (
    <SSection>
      <SStack gap="small">
        <div className="flex items-center gap-3">
          {product.imageUrl && (
            <SThumbnail src={product.imageUrl} alt="" size="small" />
          )}
          <SStack gap="small-300">
            <SStack direction="inline" gap="small-200" alignItems="center">
              <SHeading>{product.title}</SHeading>
              <SBadge
                tone={product.status === "ACTIVE" ? "success" : "critical"}
              >
                {product.status}
              </SBadge>
            </SStack>
            <SStack direction="inline" gap="small">
              <SLink href={product.adminUrl} target="_blank">
                Open in Shopify admin
              </SLink>
              {product.onlineStoreUrl && (
                <SLink href={product.onlineStoreUrl} target="_blank">
                  View on store
                </SLink>
              )}
            </SStack>
          </SStack>
        </div>
        <SDivider />
        <Row label="Handle">
          <div className="flex flex-wrap items-center gap-x-2">
            {product.handle}
            {handleOk ? (
              <SBadge tone="success">correct</SBadge>
            ) : (
              <SBadge tone="critical">{`expected ${expected.handle}`}</SBadge>
            )}
          </div>
        </Row>
        <Row label="Online Store">
          {product.onlineStorePublished ? (
            <SBadge tone="success">Published</SBadge>
          ) : (
            <SBadge tone="critical">Not published</SBadge>
          )}
        </Row>
        <Row label="Sales channels">
          {product.channels.length === 0
            ? "—"
            : product.channels
                .map((c) => `${c.name}${c.published ? "" : " (off)"}`)
                .join(", ")}
        </Row>
        <Row label="Hidden from search">
          {product.seoHidden ? "Yes (normal)" : "No"}
        </Row>
        <Row label="Product type">{product.productType || "—"}</Row>
        <Row label="Vendor">{product.vendor || "—"}</Row>
        <Row label="Tags">{product.tags.join(", ") || "—"}</Row>
        <Row label="Price options">{product.variantsCount}</Row>
        <Row label="Published">{formatDate(product.publishedAt)}</Row>
        <Row label="Created">{formatDate(product.createdAt)}</Row>
        <Row label="Last updated">{formatDate(product.updatedAt)}</Row>
      </SStack>
    </SSection>
  );
};

/** "Nothing here" is the finding — say so, and show what the SKU search did turn up. */
const NoProductCard = ({ data }: { data: StoreProduct }) => (
  <SSection heading="No protection product found">
    <SBadge slot="accessory" tone="critical">
      Missing
    </SBadge>
    <SStack gap="small-200">
      <SParagraph color="subdued">
        {data.lookups === null
          ? "Shopify couldn't be asked, so the product wasn't checked."
          : data.lookups.matches.length > 0
            ? "Nothing uses the expected handle, but these products carry the protection SKU:"
            : `No product has the handle “${data.expected.handle}” or the SKU “${data.expected.sku}”.`}
      </SParagraph>
      {data.lookups?.matches.map((m) => (
        <SParagraph key={m.id}>
          {m.title} — handle “{m.handle}” ({m.status})
        </SParagraph>
      ))}
    </SStack>
  </SSection>
);

const StatsCard = ({ data }: { data: StoreProduct }) => {
  const { stats, config } = data;
  const rate =
    stats.ordersLast30Days > 0
      ? Math.round(
          (stats.protectedOrdersLast30Days / stats.ordersLast30Days) * 100,
        )
      : null;
  return (
    <SSection heading="Last 30 days">
      <SStack gap="small">
        <Row label="Orders">{stats.ordersLast30Days}</Row>
        <Row label="With protection">
          {stats.protectedOrdersLast30Days}
          {rate !== null && ` (${rate}%)`}
        </Row>
        <Row label="Last protected order">
          {stats.lastProtectedOrder
            ? `${stats.lastProtectedOrder.name} on ${formatDate(stats.lastProtectedOrder.date)} — ${stats.lastProtectedOrder.fee} ${config.currencyCode}`
            : "Never"}
        </Row>
      </SStack>
    </SSection>
  );
};

const SettingsCard = ({ data }: { data: StoreProduct }) => {
  const c = data.config;
  const onOff = (on: boolean) => (
    <SBadge tone={on ? "success" : undefined}>{on ? "On" : "Off"}</SBadge>
  );
  return (
    <SSection heading="Merchant settings">
      <SStack gap="small">
        <Row label="Cart widget">{onOff(c.cartWidgetPublished)}</Row>
        <Row label="Checkout widget">{onOff(c.checkoutWidgetPublished)}</Row>
        <Row label="Thank-you widget">{onOff(c.thankYouWidgetPublished)}</Row>
        <Row label="Pricing">
          {PRICE_TYPE_LABEL[c.insurancePriceType] ?? c.insurancePriceType}
        </Row>
        {c.insurancePriceType === "FIXED_PRICE" && (
          <Row label="Price">{`${c.price} ${c.currencyCode}`}</Row>
        )}
        {c.insurancePriceType === "PERCENTAGE" && (
          <Row label="Rate">
            {`${c.percentage}% (min ${c.minimumFee}, max ${c.maximumFee} ${c.currencyCode})`}
          </Row>
        )}
        {c.insurancePriceType === "FIXED_MULTIPLE" && (
          <Row label="Tiers">
            <div className="flex flex-col gap-0.5">
              {c.fixedMultiplePlan.map((t, i) => (
                <span key={i}>
                  {`${t.cartMinPrice}–${t.cartMaxPrice} → ${t.protectionFees} ${c.currencyCode}`}
                </span>
              ))}
            </div>
          </Row>
        )}
      </SStack>
    </SSection>
  );
};

const LastSyncCard = ({ data }: { data: StoreProduct }) => {
  const sync = data.lastSync;
  const status = sync
    ? (SYNC_STATUS[sync.status] ?? { label: sync.status })
    : null;
  return (
    <SSection heading="Last sync">
      <SStack gap="small">
        {!sync || !status ? (
          <SParagraph color="subdued">
            No sync has run for this store yet.
          </SParagraph>
        ) : (
          <>
            <Row label="Result">
              <SBadge tone={status.tone}>{status.label}</SBadge>
            </Row>
            <Row label="Started">
              {new Date(sync.createdAt).toLocaleString()}
            </Row>
            <Row label="Finished">
              {sync.completedAt
                ? new Date(sync.completedAt).toLocaleString()
                : "—"}
            </Row>
            <Row label="Attempts">{`${sync.attempts} of ${sync.maxAttempts}`}</Row>
            {sync.lastError && <Row label="Error">{sync.lastError}</Row>}
          </>
        )}
      </SStack>
    </SSection>
  );
};

const VariantsCard = ({
  product,
  currency,
  expectedSku,
}: {
  product: StoreProductDetail;
  currency: string;
  expectedSku: string;
}) => {
  const yesNo = (v: boolean | null) => (v === null ? "—" : v ? "Yes" : "No");
  return (
    <SSection
      padding="none"
      heading={`Price options (${product.variants.length})`}
    >
      <STable>
        <STableHeaderRow>
          <STableHeader listSlot="primary">Title</STableHeader>
          <STableHeader>Price</STableHeader>
          <STableHeader>SKU</STableHeader>
          <STableHeader>Can buy</STableHeader>
          <STableHeader>Inventory</STableHeader>
          <STableHeader>Needs shipping</STableHeader>
          <STableHeader>Taxable</STableHeader>
          <STableHeader>Storefront knows it</STableHeader>
          <STableHeader>Variant ID</STableHeader>
        </STableHeaderRow>
        <STableBody>
          {product.variants.map((v) => (
            <STableRow key={v.numericId}>
              <STableCell>{v.title}</STableCell>
              <STableCell>{`${v.price} ${currency}`}</STableCell>
              <STableCell>
                {v.sku === expectedSku ? (
                  v.sku
                ) : (
                  <SText tone="critical">{v.sku || "(none)"}</SText>
                )}
              </STableCell>
              <STableCell>
                {v.availableForSale ? "Yes" : <SText tone="critical">No</SText>}
              </STableCell>
              <STableCell>
                {v.tracked
                  ? `Tracked, ${v.inventoryPolicy === "DENY" ? "stop at 0" : "continue"}`
                  : "Not tracked"}
              </STableCell>
              <STableCell>{yesNo(v.requiresShipping)}</STableCell>
              <STableCell>{yesNo(v.taxable)}</STableCell>
              <STableCell>
                {v.inStorefrontMetafield ? (
                  "Yes"
                ) : (
                  <SText tone="caution">No</SText>
                )}
              </STableCell>
              <STableCell>{v.numericId}</STableCell>
            </STableRow>
          ))}
        </STableBody>
      </STable>
    </SSection>
  );
};

/** For escalating to a developer — support never needs to read this. */
const TechnicalDetails = ({ data }: { data: StoreProduct }) => {
  const [open, setOpen] = useState(data.shopifyError !== null);
  const sf = data.storefrontMetafields;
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
        <Collapsible id="product-technical-details" open={open}>
          <div className="flex flex-col gap-2 pt-3">
            <Row label="Checks">
              {data.checks.map((c) => c.code).join(", ") || "none"}
            </Row>
            <Row label="Saved product id">
              {data.config.savedProductId ?? "—"}
            </Row>
            <Row label="Saved id found">
              {data.lookups?.savedIdFound === null || !data.lookups
                ? "—"
                : data.lookups.savedIdFound
                  ? "Yes"
                  : "No"}
            </Row>
            <Row label="Found by handle">{data.lookups?.byHandleId ?? "—"}</Row>
            <Row label="SKU/handle matches">
              {data.lookups?.matches.map((m) => m.id).join(", ") || "—"}
            </Row>
            <Row label="Expected">
              {`handle ${data.expected.handle}, SKU ${data.expected.sku}, type ${data.expected.productType}`}
            </Row>
            <Row label="Storefront variant ids">
              {sf?.variantIds?.join(", ") || "—"}
            </Row>
            <Row label="Storefront data updated">
              {sf?.variantsUpdatedAt
                ? new Date(sf.variantsUpdatedAt).toLocaleString()
                : "—"}
            </Row>
            <Row label="Storefront switches">
              {sf
                ? `cart ${String(sf.cartEnabled)}, checkout ${String(sf.checkoutEnabled)}`
                : "—"}
            </Row>
            {data.lastSync && (
              <Row label="Last sync job">{data.lastSync.jobId}</Row>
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

export default Product;
