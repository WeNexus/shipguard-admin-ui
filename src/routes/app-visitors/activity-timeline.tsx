import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  ButtonGroup,
  Card,
  Divider,
  InlineStack,
  Pagination,
  SkeletonBodyText,
  Text,
} from "@shopify/polaris";
import { ChevronDownIcon, ChevronRightIcon } from "@shopify/polaris-icons";
import { useEffect, useState } from "react";
import { ApiError, apiFetch } from "../../lib/api-client";
import { RoleBadge, TeamBadge } from "./badges";
import {
  dayKey,
  diffPayloads,
  formatDateTime,
  fullName,
  userAgentLabel,
} from "./helpers";
import type {
  ActivitiesList,
  ActivityRow,
  ActivityType,
  VisitRow,
  VisitsList,
} from "./type";

/** Whose history: a person (optionally one of their stores) or a whole store. */
export type TimelineScope =
  | { kind: "person"; appUserId: string; store?: string }
  | { kind: "store"; domain: string };

/** The type chips; "all" shows visits, anything else a flat list of just those events. */
const TYPE_FILTERS: { id: string; label: string; types: ActivityType[] }[] = [
  { id: "all", label: "All visits", types: [] },
  { id: "changes", label: "Changes only", types: ["CHANGE"] },
  { id: "pages", label: "Page views", types: ["PAGE_VIEW"] },
  { id: "clicks", label: "Clicks", types: ["CLICK"] },
  { id: "errors", label: "Errors", types: ["API_ERROR", "JS_ERROR"] },
];

const TYPE_BADGE: Record<
  ActivityType,
  { label: string; tone?: "info" | "success" | "critical" | "attention" }
> = {
  PAGE_VIEW: { label: "Page" },
  CLICK: { label: "Click", tone: "info" },
  CHANGE: { label: "Change", tone: "success" },
  API_ERROR: { label: "API error", tone: "critical" },
  JS_ERROR: { label: "JS error", tone: "critical" },
};

const time = (iso: string) => new Date(iso).toLocaleTimeString();

function useFetch<T>(
  path: string | null,
  query: Record<string, string | number | undefined>,
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = path ? `${path}?${JSON.stringify(query)}` : null;

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    setError(null);
    apiFetch<T>(path, { query, signal: controller.signal })
      .then(setData)
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof ApiError ? err.message : "Failed to load.");
        }
      });
    return () => controller.abort();
    // `key` captures path + query by value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { data, error };
}

/** `field: before → after`, or the full body for the first save on record. */
function ChangeDiff({ activity }: { activity: ActivityRow }) {
  if (activity.before === null) {
    return (
      <Box paddingInlineStart="400">
        <Text as="p" variant="bodySm" tone="subdued">
          First recorded save to this endpoint — sent:
        </Text>
        <pre className="text-xs whitespace-pre-wrap break-all text-gray-700">
          {JSON.stringify(activity.payload, null, 2)}
        </pre>
      </Box>
    );
  }

  const changes = diffPayloads(activity.before, activity.payload);
  return (
    <Box paddingInlineStart="400">
      {changes.length === 0 ? (
        <Text as="p" variant="bodySm" tone="subdued">
          Saved with no field changes since the previous save.
        </Text>
      ) : (
        <ul className="text-xs text-gray-700">
          {changes.map((c) => (
            <li key={c.field} className="break-all">
              <span className="font-mono">{c.field}</span>: {c.before ?? "∅"} →{" "}
              <b>{c.after ?? "∅"}</b>
            </li>
          ))}
        </ul>
      )}
    </Box>
  );
}

function ActivityLine({
  activity,
  showDate,
}: {
  activity: ActivityRow;
  showDate?: boolean;
}) {
  const badge = TYPE_BADGE[activity.type];
  return (
    <BlockStack gap="100">
      <InlineStack gap="200" blockAlign="center" wrap={false}>
        <Text as="span" variant="bodySm" tone="subdued">
          {showDate
            ? formatDateTime(activity.occurredAt)
            : time(activity.occurredAt)}
        </Text>
        <Badge tone={badge.tone}>{badge.label}</Badge>
        <Text as="span" variant="bodySm" breakWord>
          {activity.label}
          {activity.status && activity.type !== "CHANGE"
            ? ` (${activity.status})`
            : ""}
        </Text>
        {/* A page view's label already is its route. */}
        {activity.type !== "PAGE_VIEW" && (
          <Text as="span" variant="bodySm" tone="subdued">
            on {activity.route}
          </Text>
        )}
      </InlineStack>
      {activity.type === "CHANGE" && <ChangeDiff activity={activity} />}
    </BlockStack>
  );
}

function VisitActivities({ visitId }: { visitId: string }) {
  const { data, error } = useFetch<ActivitiesList>(
    "admin/app-visitors/activities",
    {
      visitId,
      dir: "asc",
      limit: 100,
    },
  );

  if (error) return <Banner tone="critical">{error}</Banner>;
  if (!data) return <SkeletonBodyText lines={3} />;
  if (!data.activities.length) {
    return (
      <Text as="p" variant="bodySm" tone="subdued">
        No activity recorded in this visit.
      </Text>
    );
  }
  return (
    <BlockStack gap="200">
      {data.activities.map((a) => (
        <ActivityLine key={a.id} activity={a} />
      ))}
      {data.pagination.totalCount > data.activities.length && (
        <Text as="p" variant="bodySm" tone="subdued">
          Showing the first {data.activities.length} of{" "}
          {data.pagination.totalCount} events.
        </Text>
      )}
    </BlockStack>
  );
}

function VisitItem({
  visit,
  showPerson,
}: {
  visit: VisitRow;
  showPerson: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <BlockStack gap="200">
      <InlineStack gap="300" blockAlign="center" wrap={false}>
        <Button
          variant="plain"
          icon={open ? ChevronDownIcon : ChevronRightIcon}
          accessibilityLabel={open ? "Hide activity" : "Show activity"}
          onClick={() => setOpen((o) => !o)}
        />
        <Text as="span" fontWeight="medium">
          {time(visit.startedAt)}
        </Text>
        {showPerson && <Text as="span">{fullName(visit)}</Text>}
        {showPerson && <TeamBadge email={visit.email} />}
        <RoleBadge flags={visit} />
        <Text as="span" variant="bodySm" tone="subdued">
          {userAgentLabel(visit.userAgent)} · {visit.loadCount} load
          {visit.loadCount === 1 ? "" : "s"} · until {time(visit.lastSeenAt)}
        </Text>
        {!showPerson && (
          <span className="font-mono text-xs text-gray-500">{visit.shop}</span>
        )}
      </InlineStack>
      {open && (
        <Box paddingInlineStart="800">
          <VisitActivities visitId={visit.id} />
        </Box>
      )}
    </BlockStack>
  );
}

function groupByDay<T>(items: T[], at: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = dayKey(at(item));
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.entries()];
}

function VisitsView({ scope }: { scope: TimelineScope }) {
  const [page, setPage] = useState(1);
  const path =
    scope.kind === "person"
      ? `admin/app-visitors/people/${scope.appUserId}/visits`
      : `admin/app-visitors/stores/${encodeURIComponent(scope.domain)}/visits`;
  const { data, error } = useFetch<VisitsList>(path, {
    page,
    limit: 25,
    store: scope.kind === "person" ? scope.store : undefined,
  });

  if (error) return <Banner tone="critical">{error}</Banner>;
  if (!data) return <SkeletonBodyText lines={6} />;
  if (!data.visits.length) {
    return (
      <Text as="p" tone="subdued">
        No visits recorded.
      </Text>
    );
  }

  return (
    <BlockStack gap="400">
      {groupByDay(data.visits, (v) => v.startedAt).map(([day, visits]) => (
        <BlockStack key={day} gap="200">
          <Text as="h3" variant="headingSm">
            {day}
          </Text>
          {visits.map((v) => (
            <VisitItem
              key={v.id}
              visit={v}
              showPerson={scope.kind === "store"}
            />
          ))}
          <Divider />
        </BlockStack>
      ))}
      <Pager pagination={data.pagination} page={page} onPage={setPage} />
    </BlockStack>
  );
}

function ActivitiesView({
  scope,
  types,
}: {
  scope: TimelineScope;
  types: ActivityType[];
}) {
  const [page, setPage] = useState(1);
  const { data, error } = useFetch<ActivitiesList>(
    "admin/app-visitors/activities",
    {
      page,
      limit: 50,
      type: types.join(","),
      ...(scope.kind === "person"
        ? { appUserId: scope.appUserId, domain: scope.store }
        : { domain: scope.domain }),
    },
  );

  if (error) return <Banner tone="critical">{error}</Banner>;
  if (!data) return <SkeletonBodyText lines={6} />;

  const rows = data.activities;
  if (!rows.length) {
    return (
      <Text as="p" tone="subdued">
        Nothing of this type recorded.
      </Text>
    );
  }

  return (
    <BlockStack gap="400">
      {groupByDay(rows, (a) => a.occurredAt).map(([day, items]) => (
        <BlockStack key={day} gap="200">
          <Text as="h3" variant="headingSm">
            {day}
          </Text>
          {items.map((a) => (
            <ActivityLine key={a.id} activity={a} />
          ))}
          <Divider />
        </BlockStack>
      ))}
      <Pager pagination={data.pagination} page={page} onPage={setPage} />
    </BlockStack>
  );
}

function Pager({
  pagination,
  page,
  onPage,
}: {
  pagination: {
    hasNextPage: boolean;
    hasPrevPage: boolean;
    totalPages: number;
  };
  page: number;
  onPage: (page: number) => void;
}) {
  if (pagination.totalPages <= 1) return null;
  return (
    <InlineStack align="center">
      <Pagination
        hasPrevious={pagination.hasPrevPage}
        hasNext={pagination.hasNextPage}
        label={`${page} / ${pagination.totalPages}`}
        onPrevious={() => onPage(page - 1)}
        onNext={() => onPage(page + 1)}
      />
    </InlineStack>
  );
}

/**
 * The history card on both detail pages. "All visits" lists visits (each expands to what
 * happened in it); any other chip lists just those events across every visit — "Changes only"
 * is the proof view.
 */
export default function ActivityTimeline({
  scope,
  filter,
  onFilter,
}: {
  scope: TimelineScope;
  filter: string;
  onFilter: (id: string) => void;
}) {
  const active = TYPE_FILTERS.find((f) => f.id === filter) ?? TYPE_FILTERS[0];
  // Remount the views when the scope or filter changes so their page resets to 1.
  const viewKey = `${JSON.stringify(scope)}:${active.id}`;

  return (
    <Card>
      <BlockStack gap="400">
        <InlineStack align="space-between" blockAlign="center">
          <Text as="h2" variant="headingMd">
            History
          </Text>
          <ButtonGroup variant="segmented">
            {TYPE_FILTERS.map((f) => (
              <Button
                key={f.id}
                pressed={f.id === active.id}
                onClick={() => onFilter(f.id)}
              >
                {f.label}
              </Button>
            ))}
          </ButtonGroup>
        </InlineStack>
        {active.types.length === 0 ? (
          <VisitsView key={viewKey} scope={scope} />
        ) : (
          <ActivitiesView key={viewKey} scope={scope} types={active.types} />
        )}
      </BlockStack>
    </Card>
  );
}
