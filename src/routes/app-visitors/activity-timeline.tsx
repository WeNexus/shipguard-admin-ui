import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  Divider,
  InlineStack,
  Pagination as PaginationControl,
  SkeletonBodyText,
  Tabs,
  Text,
} from "@shopify/polaris";
import { ChevronDownIcon, ChevronRightIcon } from "@shopify/polaris-icons";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { Link } from "react-router";
import { ApiError, apiFetch } from "../../lib/api-client";
import { RoleBadge, TeamBadge } from "./badges";
import {
  dayKey,
  diffPayloads,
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
  StorePersonRow,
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
  | { kind: "store"; domain: string; people: StorePersonRow[] };

const HISTORY_VIEWS: { id: string; content: string; types?: ActivityType[] }[] =
  [
    { id: "all", content: "Visits" },
    { id: "changes", content: "Changes", types: ["CHANGE"] },
    { id: "errors", content: "Errors", types: ["API_ERROR", "JS_ERROR"] },
    { id: "events", content: "All events" },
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

interface EventContext {
  label: string;
  to?: string;
}

function EventLine({
  activity,
  context,
  continuationRef,
}: {
  activity: ActivityRow;
  context?: EventContext;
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
          {context &&
            (context.to ? (
              <Link className="visitor-entity" to={context.to}>
                {context.label}
              </Link>
            ) : (
              <Text as="span" variant="bodySm" tone="subdued">
                {context.label}
              </Text>
            ))}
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

function VisitActivities({ visitId }: { visitId: string }) {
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
      query: { visitId, dir: "asc", limit: 100, page },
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
  }, [page, retry, visitId]);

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
          No events recorded in this visit.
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

function VisitItem({
  visit,
  scope,
}: {
  visit: VisitRow;
  scope: TimelineScope;
}) {
  const [open, setOpen] = useState(false);
  const contents = useId();
  const visitor = visitorName(visit);
  const storeName =
    scope.kind === "person"
      ? scope.stores.find((store) => store.shop === visit.shop)?.storeName ||
        visit.shop
      : null;

  return (
    <BlockStack gap="200">
      <InlineStack gap="200" blockAlign="center">
        <Button
          variant="plain"
          icon={open ? ChevronDownIcon : ChevronRightIcon}
          ariaExpanded={open}
          ariaControls={open ? contents : undefined}
          accessibilityLabel={`${open ? "Hide" : "Show"} events for ${storeName || visitor} at ${time(visit.startedAt)}`}
          onClick={() => setOpen(!open)}
        >
          {time(visit.startedAt)}
        </Button>
        {scope.kind === "store" ? (
          <>
            <Link
              className="visitor-entity"
              to={personHistoryPath(visit.appUserId, visit.shop)}
            >
              {visitor}
            </Link>
            <TeamBadge email={visit.email} />
          </>
        ) : (
          <Link className="visitor-entity" to={storeHistoryPath(visit.shop)}>
            {storeName}
          </Link>
        )}
        <RoleBadge flags={visit} />
        <Text as="span" variant="bodySm" tone="subdued">
          {userAgentLabel(visit.userAgent)} · {visit.loadCount}{" "}
          {visit.loadCount === 1 ? "load" : "loads"} · until{" "}
          <time dateTime={visit.lastSeenAt}>{time(visit.lastSeenAt)}</time>
        </Text>
      </InlineStack>
      {open && (
        <div id={contents}>
          <Box paddingInlineStart="400" paddingBlockEnd="300">
            <VisitActivities visitId={visit.id} />
          </Box>
        </div>
      )}
    </BlockStack>
  );
}

function groupByDay<T>(items: T[], at: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = dayKey(at(item));
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return [...groups.entries()];
}

function HistoryPager({
  pagination,
  onPage,
}: {
  pagination: Pagination;
  onPage: (page: number) => void;
}) {
  if (pagination.totalPages <= 1) return null;
  return (
    <InlineStack align="end">
      <PaginationControl
        label={`Page ${pagination.page} of ${pagination.totalPages}`}
        hasPrevious={pagination.hasPrevPage}
        hasNext={pagination.hasNextPage}
        onPrevious={() => onPage(pagination.page - 1)}
        onNext={() => onPage(pagination.page + 1)}
      />
    </InlineStack>
  );
}

function VisitsView({ scope }: { scope: TimelineScope }) {
  const [page, setPage] = useState(1);
  const path =
    scope.kind === "person"
      ? `admin/app-visitors/people/${encodeURIComponent(scope.appUserId)}/visits`
      : `admin/app-visitors/stores/${encodeURIComponent(scope.domain)}/visits`;
  const [response, retry] = useVisitorRequest<VisitsList>(path, {
    page,
    limit: 25,
    store: scope.kind === "person" ? scope.store : undefined,
  });

  if (response?.error) {
    return (
      <Banner tone="critical" action={{ content: "Retry", onAction: retry }}>
        {response.error}
      </Banner>
    );
  }
  const data = response?.data;
  if (!data) return <SkeletonBodyText lines={6} />;
  if (!data.visits.length)
    return (
      <Text as="p" tone="subdued">
        No visits recorded.
      </Text>
    );

  return (
    <BlockStack gap="400">
      {groupByDay(data.visits, (visit) => visit.startedAt).map(
        ([day, visits]) => (
          <BlockStack key={day} gap="200">
            <Text as="h3" variant="headingSm">
              {day}
            </Text>
            {visits.map((visit) => (
              <VisitItem key={visit.id} visit={visit} scope={scope} />
            ))}
            <Divider />
          </BlockStack>
        ),
      )}
      <HistoryPager pagination={data.pagination} onPage={setPage} />
    </BlockStack>
  );
}

function EventsView({
  scope,
  types,
  filter,
}: {
  scope: TimelineScope;
  types?: ActivityType[];
  filter: string;
}) {
  const [page, setPage] = useState(1);
  const [response, retry] = useVisitorRequest<ActivitiesList>(
    "admin/app-visitors/activities",
    {
      page,
      limit: 50,
      type: types?.join(","),
      ...(scope.kind === "person"
        ? { appUserId: scope.appUserId, domain: scope.store }
        : { domain: scope.domain }),
    },
  );

  if (response?.error) {
    return (
      <Banner tone="critical" action={{ content: "Retry", onAction: retry }}>
        {response.error}
      </Banner>
    );
  }
  const data = response?.data;
  if (!data) return <SkeletonBodyText lines={6} />;
  if (!data.activities.length) {
    return (
      <Text as="p" tone="subdued">
        {types ? "No events match this filter." : "No events recorded."}
      </Text>
    );
  }

  const people = new Map(
    scope.kind === "store"
      ? scope.people.map((person) => [person.appUserId, person])
      : [],
  );
  const stores = new Map(
    scope.kind === "person"
      ? scope.stores.map((store) => [store.shop, store])
      : [],
  );
  function contextFor(event: ActivityRow): EventContext {
    if (scope.kind === "person") {
      return {
        label: stores.get(event.shop)?.storeName || event.shop,
        to: storeHistoryPath(event.shop, filter),
      };
    }
    const person = people.get(event.appUserId);
    return person
      ? {
          label: visitorName(person),
          to: personHistoryPath(person.appUserId, scope.domain, filter),
        }
      : { label: "Visitor unavailable" };
  }

  return (
    <BlockStack gap="400">
      {groupByDay(data.activities, (activity) => activity.occurredAt).map(
        ([day, items]) => (
          <BlockStack key={day} gap="200">
            <Text as="h3" variant="headingSm">
              {day}
            </Text>
            <ul className="visitor-event-list">
              {items.map((event) => (
                <EventLine
                  key={event.id}
                  activity={event}
                  context={contextFor(event)}
                />
              ))}
            </ul>
            <Divider />
          </BlockStack>
        ),
      )}
      <HistoryPager pagination={data.pagination} onPage={setPage} />
    </BlockStack>
  );
}

export default function ActivityTimeline({
  scope,
  filter,
  onFilter,
  scopeControl,
}: {
  scope: TimelineScope;
  filter: string;
  onFilter: (id: string) => void;
  scopeControl?: ReactNode;
}) {
  const selected = Math.max(
    0,
    HISTORY_VIEWS.findIndex((view) => view.id === filter),
  );
  const view = HISTORY_VIEWS[selected];
  const scopeKey =
    scope.kind === "person"
      ? `${scope.appUserId}:${scope.store ?? ""}`
      : scope.domain;
  return (
    <Card>
      <BlockStack gap="300">
        <InlineStack align="space-between" blockAlign="baseline" gap="200">
          <Text as="h2" variant="headingMd">
            History
          </Text>
          <Text as="span" variant="bodySm" tone="subdued">
            Times in {Intl.DateTimeFormat().resolvedOptions().timeZone}
          </Text>
        </InlineStack>
        {scopeControl && <InlineStack>{scopeControl}</InlineStack>}
        <Tabs
          tabs={HISTORY_TABS}
          selected={selected}
          canCreateNewView={false}
          onSelect={(index) => onFilter(HISTORY_VIEWS[index].id)}
        >
          <Box paddingBlockStart="300">
            {view.id === "all" ? (
              <VisitsView key={scopeKey} scope={scope} />
            ) : (
              <EventsView
                key={`${scopeKey}:${view.id}`}
                scope={scope}
                types={view.types}
                filter={view.id}
              />
            )}
          </Box>
        </Tabs>
      </BlockStack>
    </Card>
  );
}
