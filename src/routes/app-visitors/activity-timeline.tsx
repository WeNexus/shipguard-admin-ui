import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { Link } from "react-router";
import {
  Pagination as TablePagination,
  SBadge,
  SBanner,
  SBox,
  SButton,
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
  SkeletonText,
  Tabs,
} from "../../components/ui";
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
const HISTORY_TABS = HISTORY_VIEWS.map(({ content }) => ({ content }));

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
        <SParagraph fontSize="small" color="subdued">
          First recorded save. Payload sent
        </SParagraph>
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
        <SParagraph fontSize="small" color="subdued">
          No field changes detected since the previous recorded save.
        </SParagraph>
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
      <SStack gap="small-300">
        <SStack direction="inline" gap="small-200" alignItems="center">
          <SBadge tone={badge.tone ?? "auto"}>{badge.label}</SBadge>
          <SText fontSize="small" color="subdued">
            <time dateTime={activity.occurredAt}>
              {time(activity.occurredAt)}
            </time>
          </SText>
        </SStack>
        <SParagraph>
          <SText fontWeight="medium">
            {activity.label}
            {activity.status && activity.type !== "CHANGE"
              ? ` (${activity.status})`
              : ""}
          </SText>
        </SParagraph>
        {activity.route &&
          activity.type !== "PAGE_VIEW" &&
          activity.route !== activity.label && (
            <SParagraph fontSize="small" color="subdued">
              {activity.route}
            </SParagraph>
          )}
        {activity.type === "CHANGE" && <ChangeDiff activity={activity} />}
      </SStack>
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
  if (!pagination && loading) return <SkeletonText lines={3} />;

  return (
    <SStack gap="small">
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
        <SParagraph color="subdued">
          {types
            ? "No events in this visit match this filter."
            : "No events recorded in this visit."}
        </SParagraph>
      )}
      {error ? (
        <SBanner tone="critical">
          <SParagraph>{error}</SParagraph>
          <SButton
            slot="secondary-actions"
            onClick={() => setRetry((value) => value + 1)}
          >
            Retry
          </SButton>
        </SBanner>
      ) : pagination?.hasNextPage ? (
        <SStack direction="inline" gap="small-200" alignItems="center">
          <span ref={loadControlRef}>
            <SButton
              loading={loading}
              onClick={() => setPage(pagination.page + 1)}
            >
              Load more events
            </SButton>
          </span>
          <SText fontSize="small" color="subdued">
            {events.length} of {pagination.totalCount} events
          </SText>
        </SStack>
      ) : null}
    </SStack>
  );
}

function VisitDetails({ visit }: { visit: VisitRow }) {
  const [selected, setSelected] = useState(0);
  const view = HISTORY_VIEWS[selected];

  return (
    <SStack gap="small">
      <SParagraph color="subdued">
        {visitorName(visit)} ·{" "}
        <time dateTime={visit.startedAt}>
          {formatDateTime(visit.startedAt)}
        </time>
      </SParagraph>
      <Tabs
        tabs={HISTORY_TABS}
        selected={selected}
        onSelect={setSelected}
        accessibilityLabel="Event type"
      />
      <VisitActivities key={view.id} visitId={visit.id} types={view.types} />
    </SStack>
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
  const hasVisits = Boolean(data?.visits.length);

  useEffect(() => {
    if (visit) {
      lastVisitId.current = visit.id;
      document.getElementById(backButtonId)?.focus();
    } else if (lastVisitId.current) {
      const detailsButtonId = `${historyId}-visit-${lastVisitId.current}`;
      lastVisitId.current = null;
      // s-table shows its rows a frame after mounting; until then the button can't take focus.
      const frame = requestAnimationFrame(() =>
        document.getElementById(detailsButtonId)?.focus(),
      );
      return () => cancelAnimationFrame(frame);
    }
  }, [backButtonId, historyId, visit]);

  return (
    <SSection
      padding="none"
      heading={visit ? "Visit details" : "Visits"}
      subheading={`Times in ${Intl.DateTimeFormat().resolvedOptions().timeZone}`}
    >
      {(visit || scopeControl || !hasVisits) && (
        <SBox padding="base">
          <SStack gap="small">
            {visit ? (
              <>
                <SStack direction="inline">
                  <SButton
                    id={backButtonId}
                    icon="arrow-left"
                    variant="tertiary"
                    onClick={() => setVisit(null)}
                  >
                    Back to visits
                  </SButton>
                </SStack>
                <VisitDetails visit={visit} />
              </>
            ) : (
              <>
                {scopeControl && (
                  <SStack direction="inline">{scopeControl}</SStack>
                )}
                {response?.error && (
                  <SBanner tone="critical">
                    <SParagraph>{response.error}</SParagraph>
                    <SButton slot="secondary-actions" onClick={retry}>
                      Retry
                    </SButton>
                  </SBanner>
                )}
                {!response && <SkeletonText lines={6} />}
                {data && !data.visits.length && (
                  <SParagraph color="subdued">No visits recorded.</SParagraph>
                )}
              </>
            )}
          </SStack>
        </SBox>
      )}
      {!visit && hasVisits && (
        <>
          <STable>
            <STableHeaderRow>
              <STableHeader listSlot="primary">Time</STableHeader>
              <STableHeader listSlot="labeled">User</STableHeader>
              <STableHeader listSlot="labeled">Role</STableHeader>
              <STableHeader listSlot="labeled">Device</STableHeader>
              <STableHeader listSlot="labeled" format="numeric">
                Number of loads
              </STableHeader>
              <STableHeader listSlot="inline">Details</STableHeader>
            </STableHeaderRow>
            <STableBody>
              {data.visits.map((item) => {
                const visitor = visitorName(item);
                const startedAt = formatDateTime(item.startedAt);
                return (
                  <STableRow key={item.id}>
                    <STableCell>
                      <time dateTime={item.startedAt}>{startedAt}</time>
                    </STableCell>
                    <STableCell>
                      <SStack gap="small-300">
                        <SStack
                          direction="inline"
                          gap="small-200"
                          alignItems="center"
                        >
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
                        </SStack>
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
                      </SStack>
                    </STableCell>
                    <STableCell>
                      <RoleBadge flags={item} />
                    </STableCell>
                    <STableCell>{userAgentLabel(item.userAgent)}</STableCell>
                    <STableCell>{item.loadCount}</STableCell>
                    <STableCell>
                      <SButton
                        id={`${historyId}-visit-${item.id}`}
                        accessibilityLabel={`Details for ${visitor} at ${startedAt}`}
                        onClick={() => setVisit(item)}
                      >
                        Details
                      </SButton>
                    </STableCell>
                  </STableRow>
                );
              })}
            </STableBody>
          </STable>
          {data.pagination.totalPages > 1 && (
            <TablePagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              hasPrevious={data.pagination.hasPrevPage}
              hasNext={data.pagination.hasNextPage}
              onPrevious={() => setPage(data.pagination.page - 1)}
              onNext={() => setPage(data.pagination.page + 1)}
            />
          )}
        </>
      )}
    </SSection>
  );
}
