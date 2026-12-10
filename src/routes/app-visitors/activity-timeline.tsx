import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  DataTable,
  InlineStack,
  SkeletonBodyText,
  Tabs,
  Text,
} from "@shopify/polaris";
import { ArrowLeftIcon } from "@shopify/polaris-icons";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { Link } from "react-router";
import { ApiError, apiFetch } from "../../lib/api-client";
import { RoleBadge, TeamBadge } from "./badges";
import {
  diffPayloads,
  formatDateTime,
  personHistoryPath,
  storeHistoryPath,
  userAgentLabel,
  visitorName,
} from "./helpers";
import type {
  ActivitiesList,
  ActivityRow,
  ActivityType,
  Pagination,
  VisitorStoreRow,
  VisitRow,
  VisitsList,
} from "./type";
import { useVisitorRequest } from "./use-visitor-request";

type TimelineScope =
  | {
      kind: "person";
      appUserId: string;
      store?: string;
      stores: VisitorStoreRow[];
    }
  | { kind: "store"; domain: string };

const HISTORY_VIEWS: { id: string; content: string; types?: ActivityType[] }[] =
  [
    { id: "events", content: "All events" },
    { id: "changes", content: "Changes", types: ["CHANGE"] },
    { id: "errors", content: "Errors", types: ["API_ERROR", "JS_ERROR"] },
    { id: "pages", content: "Page views", types: ["PAGE_VIEW"] },
    { id: "clicks", content: "Clicks", types: ["CLICK"] },
  ];
const HISTORY_TABS = HISTORY_VIEWS.map(({ id, content }) => ({
  id: `history-${id}`,
  content,
}));

const TYPE_BADGE: Record<
  ActivityType,
  { label: string; tone?: "info" | "critical" }
> = {
  PAGE_VIEW: { label: "Page view" },
  CLICK: { label: "Click" },
  CHANGE: { label: "Change", tone: "info" },
  API_ERROR: { label: "API error", tone: "critical" },
  JS_ERROR: { label: "JS error", tone: "critical" },
};

const time = (iso: string) => new Date(iso).toLocaleTimeString();

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "This history could not be loaded.";
}

function ChangeDiff({ activity }: { activity: ActivityRow }) {
  if (activity.before === null) {
    return (
      <div className="visitor-event-diff">
        <Text as="p" variant="bodySm" tone="subdued">
          First recorded save. Payload sent
        </Text>
        <pre className="whitespace-pre-wrap">
          {JSON.stringify(activity.payload, null, 2)}
        </pre>
      </div>
    );
  }

  const changes = diffPayloads(activity.before, activity.payload);
  return (
    <div className="visitor-event-diff">
      {changes.length === 0 ? (
        <Text as="p" variant="bodySm" tone="subdued">
          No field changes detected since the previous recorded save.
        </Text>
      ) : (
        <ul>
          {changes.map((change) => (
            <li key={change.field}>
              <code>{change.field}</code>{" "}
              <span>{change.before ?? "Absent"}</span>
              <span aria-label="changed to"> → </span>
              <strong>{change.after ?? "Absent"}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EventLine({
  activity,
  continuationRef,
}: {
  activity: ActivityRow;
  continuationRef?: Ref<HTMLLIElement>;
}) {
  const badge = TYPE_BADGE[activity.type];
  return (
    <li
      className="visitor-event"
      ref={continuationRef}
      tabIndex={continuationRef ? -1 : undefined}
    >
      <BlockStack gap="100">
        <InlineStack gap="200" blockAlign="center">
          <Badge tone={badge.tone}>{badge.label}</Badge>
          <Text as="span" variant="bodySm" tone="subdued">
            <time dateTime={activity.occurredAt}>
              {time(activity.occurredAt)}
            </time>
          </Text>
        </InlineStack>
        <Text as="p" breakWord fontWeight="medium">
          {activity.label}
          {activity.status && activity.type !== "CHANGE"
            ? ` (${activity.status})`
            : ""}
        </Text>
        {activity.route &&
          activity.type !== "PAGE_VIEW" &&
          activity.route !== activity.label && (
            <Text as="p" variant="bodySm" tone="subdued" breakWord>
              {activity.route}
            </Text>
          )}
        {activity.type === "CHANGE" && <ChangeDiff activity={activity} />}
      </BlockStack>
    </li>
  );
}

function VisitActivities({
  visitId,
  types,
}: {
  visitId: string;
  types?: ActivityType[];
}) {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [loaded, setLoaded] = useState<{
    events: ActivityRow[];
    pagination: Pagination;
    continuation?: string;
  } | null>(null);
  const continuationRef = useRef<HTMLLIElement>(null);
  const loadControlRef = useRef<HTMLSpanElement>(null);
  const [settled, setSettled] = useState<{
    page: number;
    retry: number;
    error?: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<ActivitiesList>("admin/app-visitors/activities", {
      query: { visitId, type: types?.join(","), dir: "asc", limit: 100, page },
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        setLoaded((previous) => {
          const events = page === 1 ? [] : (previous?.events ?? []);
          const seen = new Set(events.map((event) => event.id));
          const next = data.activities.filter((event) => !seen.has(event.id));
          return {
            events: [...events, ...next],
            pagination: data.pagination,
            continuation: page > 1 ? next[0]?.id : undefined,
          };
        });
        setSettled({ page, retry });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setSettled({ page, retry, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [page, retry, types, visitId]);

  const continuation = loaded?.continuation;
  useEffect(() => {
    if (
      continuation &&
      (document.activeElement === document.body ||
        loadControlRef.current?.contains(document.activeElement))
    ) {
      continuationRef.current?.focus();
    }
  }, [continuation]);

  const events = loaded?.events ?? [];
  const pagination = loaded?.pagination;
  const loading = settled?.page !== page || settled.retry !== retry;
  const error = loading ? undefined : settled.error;
  if (!pagination && loading) return <SkeletonBodyText lines={3} />;

  return (
    <BlockStack gap="300">
      {events.length > 0 && (
        <ul className="visitor-event-list">
          {events.map((event) => (
            <EventLine
              key={event.id}
              activity={event}
              continuationRef={
                event.id === continuation ? continuationRef : undefined
              }
            />
          ))}
        </ul>
      )}
      {pagination && !events.length && (
        <Text as="p" tone="subdued">
          {types
            ? "No events in this visit match this filter."
            : "No events recorded in this visit."}
        </Text>
      )}
      {error ? (
        <Banner
          tone="critical"
          action={{
            content: "Retry",
            onAction: () => setRetry((value) => value + 1),
          }}
        >
          <p>{error}</p>
        </Banner>
      ) : pagination?.hasNextPage ? (
        <InlineStack gap="200" blockAlign="center">
          <span ref={loadControlRef}>
            <Button
              loading={loading}
              onClick={() => setPage(pagination.page + 1)}
            >
              Load more events
            </Button>
          </span>
          <Text as="span" variant="bodySm" tone="subdued">
            {events.length} of {pagination.totalCount} events
          </Text>
        </InlineStack>
      ) : null}
    </BlockStack>
  );
}

function VisitDetails({ visit }: { visit: VisitRow }) {
  const [selected, setSelected] = useState(0);
  const view = HISTORY_VIEWS[selected];

  return (
    <BlockStack gap="300">
      <Text as="p" tone="subdued">
        {visitorName(visit)} ·{" "}
        <time dateTime={visit.startedAt}>
          {formatDateTime(visit.startedAt)}
        </time>
      </Text>
      <Tabs
        tabs={HISTORY_TABS}
        selected={selected}
        canCreateNewView={false}
        onSelect={setSelected}
      >
        <Box paddingBlockStart="300">
          <VisitActivities
            key={view.id}
            visitId={visit.id}
            types={view.types}
          />
        </Box>
      </Tabs>
    </BlockStack>
  );
}

export default function ActivityTimeline({
  scope,
  scopeControl,
}: {
  scope: TimelineScope;
  scopeControl?: ReactNode;
}) {
  const [page, setPage] = useState(1);
  const [visit, setVisit] = useState<VisitRow | null>(null);
  const lastVisitId = useRef<string>(null);
  const historyId = useId();
  const backButtonId = `${historyId}-back`;
  const path =
    scope.kind === "person"
      ? `admin/app-visitors/people/${encodeURIComponent(scope.appUserId)}/visits`
      : `admin/app-visitors/stores/${encodeURIComponent(scope.domain)}/visits`;
  const [response, retry] = useVisitorRequest<VisitsList>(path, {
    page,
    limit: 25,
    store: scope.kind === "person" ? scope.store : undefined,
  });
  const data = response?.data;

  useEffect(() => {
    if (visit) {
      lastVisitId.current = visit.id;
      document.getElementById(backButtonId)?.focus();
    } else if (lastVisitId.current) {
      document
        .getElementById(`${historyId}-visit-${lastVisitId.current}`)
        ?.focus();
      lastVisitId.current = null;
    }
  }, [backButtonId, historyId, visit]);

  return (
    <Card>
      <BlockStack gap="300">
        <InlineStack align="space-between" blockAlign="baseline" gap="200">
          <Text as="h2" variant="headingMd">
            {visit ? "Visit details" : "Visits"}
          </Text>
          <Text as="span" variant="bodySm" tone="subdued">
            Times in {Intl.DateTimeFormat().resolvedOptions().timeZone}
          </Text>
        </InlineStack>
        {visit ? (
          <>
            <InlineStack>
              <Button
                id={backButtonId}
                icon={ArrowLeftIcon}
                variant="plain"
                onClick={() => setVisit(null)}
              >
                Back to visits
              </Button>
            </InlineStack>
            <VisitDetails visit={visit} />
          </>
        ) : (
          <>
            {scopeControl && <InlineStack>{scopeControl}</InlineStack>}
            {response?.error && (
              <Banner
                tone="critical"
                action={{ content: "Retry", onAction: retry }}
              >
                {response.error}
              </Banner>
            )}
            {!response && <SkeletonBodyText lines={6} />}
            {data && !data.visits.length && (
              <Text as="p" tone="subdued">
                No visits recorded.
              </Text>
            )}
            {data && data.visits.length > 0 && (
              <DataTable
                columnContentTypes={[
                  "text",
                  "text",
                  "text",
                  "text",
                  "numeric",
                  "text",
                ]}
                headings={[
                  "Time",
                  "User",
                  "Role",
                  "Device",
                  "Number of loads",
                  "Details",
                ]}
                verticalAlign="middle"
                rows={data.visits.map((item) => {
                  const visitor = visitorName(item);
                  const startedAt = formatDateTime(item.startedAt);
                  return [
                    <time dateTime={item.startedAt}>{startedAt}</time>,
                    <BlockStack gap="100">
                      <InlineStack gap="200" blockAlign="center">
                        {scope.kind === "store" ? (
                          <Link
                            className="visitor-entity"
                            to={personHistoryPath(item.appUserId, item.shop)}
                          >
                            {visitor}
                          </Link>
                        ) : (
                          <span>{visitor}</span>
                        )}
                        <TeamBadge email={item.email} />
                      </InlineStack>
                      {scope.kind === "person" && !scope.store && (
                        <Link
                          className="visitor-entity visitor-secondary"
                          to={storeHistoryPath(item.shop)}
                        >
                          {scope.stores.find(
                            (store) => store.shop === item.shop,
                          )?.storeName || item.shop}
                        </Link>
                      )}
                    </BlockStack>,
                    <RoleBadge flags={item} />,
                    userAgentLabel(item.userAgent),
                    item.loadCount,
                    <Button
                      id={`${historyId}-visit-${item.id}`}
                      size="slim"
                      accessibilityLabel={`Details for ${visitor} at ${startedAt}`}
                      onClick={() => setVisit(item)}
                    >
                      Details
                    </Button>,
                  ];
                })}
                pagination={
                  data.pagination.totalPages > 1
                    ? {
                        label: `Page ${data.pagination.page} of ${data.pagination.totalPages}`,
                        hasPrevious: data.pagination.hasPrevPage,
                        hasNext: data.pagination.hasNextPage,
                        onPrevious: () => setPage(data.pagination.page - 1),
                        onNext: () => setPage(data.pagination.page + 1),
                      }
                    : undefined
                }
              />
            )}
          </>
        )}
      </BlockStack>
    </Card>
  );
}
