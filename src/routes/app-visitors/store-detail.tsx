import {
  Banner,
  BlockStack,
  Button,
  Card,
  Icon,
  Page,
  SkeletonBodyText,
  Text,
} from "@shopify/polaris";
import type { IconSource } from "@shopify/polaris";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ClockIcon,
  CursorIcon,
  ExternalIcon,
  StoreIcon,
  TeamIcon,
} from "@shopify/polaris-icons";
import type { ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import TopBarContent, {
  TopBarTitle,
} from "../../components/layout/topbar-content";
import ActivityTimeline from "./activity-timeline";
import { RelativeTime, RoleBadge, StatusBadge, TeamBadge } from "./badges";
import { personHistoryPath, useBackToList, visitorName } from "./helpers";
import type { StoreDetail } from "./type";
import { useVisitorRequest } from "./use-visitor-request";
import "./app-visitors.css";

const metricsGrid =
  "mx-auto my-0 grid max-w-3xl grid-cols-2 gap-y-4 pt-1 pb-4 @min-[40rem]:grid-cols-4 @min-[40rem]:divide-x @min-[40rem]:divide-gray-200 @min-[40rem]:pb-8";

const metricDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function MetricTimestamp({ iso }: { iso: string }) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return (
    <time dateTime={iso}>
      {metricDateFormat.format(date)}{" "}
      <span className="mt-1 block text-xs font-normal text-gray-600">
        {date.toLocaleTimeString()}
      </span>
    </time>
  );
}

function StoreMetric({
  icon,
  label,
  children,
}: {
  icon: IconSource;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="relative min-w-0 pe-2 ps-11 sm:pe-3 sm:ps-12">
      <dt className="mb-1 text-xs leading-5 font-medium text-gray-600">
        <span
          className="absolute start-2 top-0.5 inline-flex size-7 items-center justify-center rounded-full bg-teal-50 text-teal-800 ring-1 ring-teal-100 ring-inset sm:start-3"
          aria-hidden="true"
        >
          <Icon source={icon} tone="inherit" />
        </span>
        {label}
      </dt>
      <dd className="m-0 text-base leading-tight font-semibold tracking-tight text-gray-900 tabular-nums">
        {children}
      </dd>
    </div>
  );
}

export default function StoreDetailPage() {
  const { domain = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const back = useBackToList("stores");
  const [response, retry] = useVisitorRequest<StoreDetail>(
    `admin/app-visitors/stores/${encodeURIComponent(domain)}`,
  );
  const store = response?.data;
  const displayName = store?.name || domain;
  const lastSeenAt = store?.people[0]?.lastSeenAt;

  return (
    <>
      <TopBarContent
        heading={
          <div className="flex min-w-0 items-center gap-2">
            <div className="shrink-0">
              <Button
                icon={ArrowLeftIcon}
                accessibilityLabel="Go back"
                variant="tertiary"
                onClick={back}
              />
            </div>
            <div className="flex min-w-0 items-center gap-1.5">
              <TopBarTitle>{displayName}</TopBarTitle>
              {store && (
                <span className="shrink-0">
                  <StatusBadge status={store.appStatus} />
                </span>
              )}
            </div>
          </div>
        }
        actions={
          <div className="flex items-center gap-2 sm:gap-3">
            {store && (
              <>
                <a
                  href={`https://${store.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 max-w-32 items-center rounded-sm text-xs text-gray-700 underline decoration-gray-400 underline-offset-2 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 lg:max-w-56"
                  aria-label={`Visit ${store.domain} (opens in a new tab)`}
                  title={store.domain}
                >
                  <span className="sm:hidden" aria-hidden="true">
                    <Icon source={ExternalIcon} />
                  </span>
                  <span className="hidden truncate sm:block">
                    {store.domain}
                  </span>
                </a>
                <span
                  className="text-lg leading-none text-gray-500"
                  aria-hidden="true"
                >
                  •
                </span>
              </>
            )}
            <Link
              to={`/subscribers/${encodeURIComponent(domain)}`}
              className="inline-flex h-8 items-center justify-center rounded-lg bg-gray-100 px-2 text-xs font-semibold whitespace-nowrap text-gray-800 hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:px-3"
              aria-label="Open store page"
            >
              <span className="sm:hidden" aria-hidden="true">
                <Icon source={StoreIcon} />
              </span>
              <span className="hidden sm:inline">Open store page</span>
            </Link>
          </div>
        }
      />
      {(store || !response) && (
        <section
          className="@container px-4 pt-4"
          aria-label="Store activity summary"
          aria-busy={!response}
        >
          {store ? (
            <dl className={metricsGrid}>
              <StoreMetric label="Installed on" icon={CalendarIcon}>
                {store.installedAt ? (
                  <MetricTimestamp iso={store.installedAt} />
                ) : (
                  "Unknown"
                )}
              </StoreMetric>
              <StoreMetric label="Visitors" icon={TeamIcon}>
                {store.people.length.toLocaleString()}
              </StoreMetric>
              <StoreMetric label="Visits" icon={CursorIcon}>
                {store.people
                  .reduce((sum, person) => sum + person.visitCount, 0)
                  .toLocaleString()}
              </StoreMetric>
              <StoreMetric label="Last seen" icon={ClockIcon}>
                {lastSeenAt ? (
                  <MetricTimestamp iso={lastSeenAt} />
                ) : (
                  "No recorded visits"
                )}
              </StoreMetric>
            </dl>
          ) : (
            <div className={`${metricsGrid} gap-x-4 px-2`} aria-hidden="true">
              <SkeletonBodyText lines={2} />
              <SkeletonBodyText lines={2} />
              <SkeletonBodyText lines={2} />
              <SkeletonBodyText lines={2} />
            </div>
          )}
        </section>
      )}
      <Page fullWidth>
        {response?.error && (
          <Banner
            tone="critical"
            title="Couldn’t load store"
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
        {store && (
          <BlockStack gap="400">
            <ActivityTimeline
              scope={{
                kind: "store",
                domain: store.domain,
                people: store.people,
              }}
              filter={params.get("show") ?? "all"}
              onFilter={(id) => {
                const next = new URLSearchParams(params);
                if (id === "all") next.delete("show");
                else next.set("show", id);
                setParams(next, { replace: true });
              }}
            />
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Visitors ({store.people.length})
                </Text>
                {store.people.length ? (
                  <ul className="visitor-roster">
                    {store.people.map((person) => {
                      const name = visitorName(person);
                      return (
                        <li key={person.appUserId}>
                          <div>
                            <Link
                              className="visitor-entity"
                              to={personHistoryPath(
                                person.appUserId,
                                store.domain,
                              )}
                            >
                              {name}
                            </Link>
                            {person.email && name !== person.email && (
                              <span className="visitor-secondary">
                                {person.email}
                              </span>
                            )}
                            <span className="visitor-meta">
                              <RoleBadge flags={person} />
                              <TeamBadge email={person.email} />
                            </span>
                          </div>
                          <div className="visitor-store-activity">
                            <span>
                              {person.visitCount}{" "}
                              {person.visitCount === 1 ? "visit" : "visits"}
                            </span>
                            <span>
                              Last seen <RelativeTime iso={person.lastSeenAt} />
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <Text as="p" tone="subdued">
                    No visitors recorded.
                  </Text>
                )}
              </BlockStack>
            </Card>
          </BlockStack>
        )}
      </Page>
    </>
  );
}
