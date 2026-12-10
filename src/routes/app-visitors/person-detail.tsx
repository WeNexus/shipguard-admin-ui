import {
  Badge,
  Banner,
  BlockStack,
  Card,
  Page,
  Select,
  SkeletonBodyText,
  Text,
} from "@shopify/polaris";
import { Link, useParams, useSearchParams } from "react-router";
import ActivityTimeline from "./activity-timeline";
import {
  LabeledValue,
  RelativeTime,
  RoleBadge,
  StatusBadge,
  TeamBadge,
} from "./badges";
import {
  formatDateTime,
  storeHistoryPath,
  useBackToList,
  visitorName,
} from "./helpers";
import type { PersonDetail } from "./type";
import { useVisitorRequest } from "./use-visitor-request";

export default function PersonDetailPage() {
  const { appUserId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const back = useBackToList();
  const [response, retry] = useVisitorRequest<PersonDetail>(
    `admin/app-visitors/people/${encodeURIComponent(appUserId)}`,
  );
  const person = response?.data;
  const name = person ? visitorName(person) : "Visitor";
  const store = params.get("store") ?? undefined;
  const activeStore = person?.stores.find(({ shop }) => shop === store);
  const scope = activeStore ?? person;

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <Page
      title={name}
      subtitle={
        person?.email && name !== person.email ? person.email : undefined
      }
      titleMetadata={person ? <TeamBadge email={person.email} /> : undefined}
      backAction={{ content: "Back", onAction: back }}
    >
      {response?.error && (
        <Banner
          tone="critical"
          title="Couldn’t load visitor"
          action={{ content: "Retry", onAction: retry }}
        >
          {response.error}
        </Banner>
      )}
      {!response && (
        <Card>
          <SkeletonBodyText lines={6} />
        </Card>
      )}
      {person && scope && (
        <BlockStack gap="400">
          <Card>
            <dl className="visitor-summary">
              {activeStore && (
                <LabeledValue label="Store">
                  <Link
                    className="visitor-entity"
                    to={storeHistoryPath(activeStore.shop)}
                  >
                    {activeStore.storeName || activeStore.shop}
                  </Link>
                </LabeledValue>
              )}
              {person.email && person.emailVerified != null && (
                <LabeledValue label="Email status">
                  <Badge tone={person.emailVerified ? undefined : "attention"}>
                    {person.emailVerified ? "Verified" : "Unverified"}
                  </Badge>
                </LabeledValue>
              )}
              {person.locale && (
                <LabeledValue label="Language">{person.locale}</LabeledValue>
              )}
              <LabeledValue label="Visits">
                {scope.visitCount.toLocaleString()}
              </LabeledValue>
              <LabeledValue label="Last seen">
                {formatDateTime(scope.lastSeenAt)}
              </LabeledValue>
              <LabeledValue label="First seen">
                {formatDateTime(scope.firstSeenAt)}
              </LabeledValue>
            </dl>
          </Card>
          <ActivityTimeline
            scope={{ kind: "person", appUserId, store, stores: person.stores }}
            filter={params.get("show") ?? "all"}
            onFilter={(id) => setParam("show", id === "all" ? null : id)}
            scopeControl={
              person.stores.length > 1 || (store && !activeStore) ? (
                <Select
                  label="History for"
                  labelInline
                  options={[
                    { label: "All stores", value: "" },
                    ...person.stores.map((item) => ({
                      label: item.storeName || item.shop,
                      value: item.shop,
                    })),
                    ...(store && !activeStore
                      ? [{ label: store, value: store }]
                      : []),
                  ]}
                  value={store ?? ""}
                  onChange={(value) => setParam("store", value || null)}
                />
              ) : undefined
            }
          />
          <Card>
            <BlockStack gap="300">
              <Text as="h2" variant="headingMd">
                Stores ({person.stores.length})
              </Text>
              <ul className="visitor-roster">
                {person.stores.map((item) => (
                  <li key={item.appUserId}>
                    <div>
                      <Link
                        className="visitor-entity"
                        to={storeHistoryPath(item.shop)}
                      >
                        {item.storeName || item.shop}
                      </Link>
                      {item.storeName && (
                        <span className="visitor-secondary">{item.shop}</span>
                      )}
                      <span className="visitor-meta">
                        <RoleBadge flags={item} />
                        <StatusBadge status={item.appStatus} />
                      </span>
                    </div>
                    <div className="visitor-store-activity">
                      <span>
                        {item.visitCount}{" "}
                        {item.visitCount === 1 ? "visit" : "visits"}
                      </span>
                      <span>
                        Last seen <RelativeTime iso={item.lastSeenAt} />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </BlockStack>
          </Card>
        </BlockStack>
      )}
    </Page>
  );
}
