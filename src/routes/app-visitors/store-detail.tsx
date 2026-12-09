import {
  Banner,
  BlockStack,
  Card,
  InlineStack,
  Layout,
  Link,
  Page,
  SkeletonBodyText,
  Text,
} from "@shopify/polaris";
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { ApiError, apiFetch } from "../../lib/api-client";
import ActivityTimeline from "./activity-timeline";
import {
  LabeledValue,
  RelativeTime,
  RoleBadge,
  StatusBadge,
  TeamBadge,
} from "./badges";
import { formatDateTime, fullName, useBackToList } from "./helpers";
import type { StoreDetail } from "./type";

/** Everyone who opened the app on one store, and that store's whole history. */
export default function StoreDetailPage() {
  const { domain = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const back = useBackToList();
  const [store, setStore] = useState<StoreDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filter = params.get("show") ?? "all";

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<StoreDetail>(
      `admin/app-visitors/stores/${encodeURIComponent(domain)}`,
      {
        signal: controller.signal,
      },
    )
      .then(setStore)
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(
            err instanceof ApiError ? err.message : "Failed to load store.",
          );
        }
      });
    return () => controller.abort();
  }, [domain]);

  return (
    <Page
      title={store?.name ?? domain}
      subtitle={store?.name ? domain : undefined}
      backAction={{ content: "App visitors", onAction: back }}
      secondaryActions={[
        {
          content: "Open store page",
          onAction: () => navigate(`/subscribers/${domain}`),
        },
      ]}
    >
      {error && <Banner tone="critical">{error}</Banner>}
      {!store && !error && (
        <Card>
          <SkeletonBodyText lines={6} />
        </Card>
      )}

      {store && (
        <Layout>
          <Layout.Section>
            <Card>
              <InlineStack gap="600" wrap>
                <LabeledValue label="Status">
                  <StatusBadge status={store.appStatus} />
                </LabeledValue>
                <LabeledValue label="Installed">
                  <Text as="span">{formatDateTime(store.installedAt)}</Text>
                </LabeledValue>
                <LabeledValue label="People">
                  <Text as="span">{store.people.length}</Text>
                </LabeledValue>
              </InlineStack>
            </Card>
          </Layout.Section>

          <Layout.Section>
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  People who opened the app
                </Text>
                {store.people.length === 0 && (
                  <Text as="p" tone="subdued">
                    Nobody yet.
                  </Text>
                )}
                {store.people.map((p) => (
                  <InlineStack key={p.appUserId} gap="300" blockAlign="center">
                    <Link
                      onClick={() =>
                        navigate(
                          `/app-visitors/person/${p.appUserId}?store=${encodeURIComponent(store.domain)}`,
                        )
                      }
                    >
                      {fullName(p)}
                    </Link>
                    <TeamBadge email={p.email} />
                    <Text as="span" variant="bodySm" tone="subdued">
                      {p.email ?? "—"}
                    </Text>
                    <RoleBadge flags={p} />
                    <Text as="span" variant="bodySm" tone="subdued">
                      {p.visitCount} visit{p.visitCount === 1 ? "" : "s"} · last
                    </Text>
                    <RelativeTime iso={p.lastSeenAt} />
                  </InlineStack>
                ))}
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section>
            <ActivityTimeline
              scope={{ kind: "store", domain: store.domain }}
              filter={filter}
              onFilter={(id) =>
                setParams(
                  (prev) => {
                    const next = new URLSearchParams(prev);
                    if (id === "all") next.delete("show");
                    else next.set("show", id);
                    return next;
                  },
                  { replace: true },
                )
              }
            />
          </Layout.Section>
        </Layout>
      )}
    </Page>
  );
}
