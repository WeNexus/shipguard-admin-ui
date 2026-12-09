import {
  Badge,
  Banner,
  BlockStack,
  Card,
  InlineStack,
  Layout,
  Link,
  Page,
  Select,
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
import { fullName, useBackToList } from "./helpers";
import type { PersonDetail } from "./type";

/**
 * One person across every store they opened the app on. Opened with any one of their
 * `app_users` ids, so no email ever lands in a URL; `?store=` narrows the history to one store.
 */
export default function PersonDetailPage() {
  const { appUserId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const back = useBackToList();
  const [person, setPerson] = useState<PersonDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const store = params.get("store") ?? undefined;
  const filter = params.get("show") ?? "all";

  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<PersonDetail>(`admin/app-visitors/people/${appUserId}`, {
      signal: controller.signal,
    })
      .then(setPerson)
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(
            err instanceof ApiError ? err.message : "Failed to load visitor.",
          );
        }
      });
    return () => controller.abort();
  }, [appUserId]);

  return (
    <Page
      title={person ? fullName(person) : "Visitor"}
      subtitle={person?.email ?? undefined}
      titleMetadata={person ? <TeamBadge email={person.email} /> : undefined}
      backAction={{ content: "App visitors", onAction: back }}
    >
      {error && <Banner tone="critical">{error}</Banner>}
      {!person && !error && (
        <Card>
          <SkeletonBodyText lines={6} />
        </Card>
      )}

      {person && (
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="300">
                <InlineStack gap="600" wrap>
                  <LabeledValue label="Email">
                    <Text as="span">{person.email ?? "—"}</Text>
                    {person.emailVerified === true && (
                      <Badge tone="success">Verified</Badge>
                    )}
                    {person.emailVerified === false && (
                      <Badge tone="attention">Unverified</Badge>
                    )}
                  </LabeledValue>
                  <LabeledValue label="Language">
                    <Text as="span">{person.locale ?? "—"}</Text>
                  </LabeledValue>
                  <LabeledValue label="Visits">
                    <Text as="span">{person.visitCount}</Text>
                  </LabeledValue>
                  <LabeledValue label="Last seen">
                    <RelativeTime iso={person.lastSeenAt} />
                  </LabeledValue>
                  <LabeledValue label="First seen">
                    <RelativeTime iso={person.firstSeenAt} />
                  </LabeledValue>
                </InlineStack>
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section>
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Stores ({person.stores.length})
                </Text>
                {person.stores.map((s) => (
                  <InlineStack key={s.appUserId} gap="300" blockAlign="center">
                    <Link
                      onClick={() =>
                        navigate(
                          `/app-visitors/store/${encodeURIComponent(s.shop)}`,
                        )
                      }
                    >
                      <span className="font-mono text-xs">{s.shop}</span>
                    </Link>
                    {s.storeName && (
                      <Text as="span" tone="subdued" variant="bodySm">
                        {s.storeName}
                      </Text>
                    )}
                    <RoleBadge flags={s} />
                    <StatusBadge status={s.appStatus} />
                    <Text as="span" variant="bodySm" tone="subdued">
                      {s.visitCount} visit{s.visitCount === 1 ? "" : "s"} · last
                    </Text>
                    <RelativeTime iso={s.lastSeenAt} />
                  </InlineStack>
                ))}
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section>
            {person.stores.length > 1 && (
              <div className="mb-3 max-w-sm">
                <Select
                  label="History for"
                  labelInline
                  options={[
                    { label: "All stores", value: "" },
                    ...person.stores.map((s) => ({
                      label: s.shop,
                      value: s.shop,
                    })),
                  ]}
                  value={store ?? ""}
                  onChange={(value) => setParam("store", value || null)}
                />
              </div>
            )}
            <ActivityTimeline
              scope={{ kind: "person", appUserId, store }}
              filter={filter}
              onFilter={(id) => setParam("show", id === "all" ? null : id)}
            />
          </Layout.Section>
        </Layout>
      )}
    </Page>
  );
}
