import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import {
  Page,
  SBanner,
  SButton,
  SIcon,
  SParagraph,
  SSection,
  SkeletonText,
} from "../../components/ui";
import type { IconType } from "../../components/ui";
import ActivityTimeline from "./activity-timeline";
import { RelativeTime, RoleBadge, StatusBadge, TeamBadge } from "./badges";
import { personHistoryPath, useBackToList, visitorName } from "./helpers";
import type { StoreDetail } from "./type";
import { useVisitorRequest } from "./use-visitor-request";
import "./app-visitors.css";

const metricsGrid =
  "mx-auto my-0 grid max-w-3xl grid-cols-2 gap-y-4 pt-1 pb-4 @min-[40rem]:grid-cols-4 @min-[40rem]:divide-x @min-[40rem]:divide-pui-border @min-[40rem]:pb-8";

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
      <span className="mt-1 block text-xs font-normal text-pui-text-subdued">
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
  icon: IconType;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="relative min-w-0 pe-2 ps-11 sm:pe-3 sm:ps-12">
      <dt className="mb-1 text-xs leading-5 font-medium text-pui-text-subdued">
        <span
          className="absolute start-2 top-0.5 inline-flex size-7 items-center justify-center rounded-full bg-pui-hover sm:start-3"
          aria-hidden="true"
        >
          <SIcon type={icon} />
        </span>
        {label}
      </dt>
      <dd className="m-0 text-base leading-tight font-semibold tracking-tight text-pui-text tabular-nums">
        {children}
      </dd>
    </div>
  );
}

export default function StoreDetailPage() {
  const { domain = "" } = useParams();
  const back = useBackToList("stores");
  const [response, retry] = useVisitorRequest<StoreDetail>(
    `admin/app-visitors/stores/${encodeURIComponent(domain)}`,
  );
  const store = response?.data;
  const displayName = store?.name || domain;
  const lastSeenAt = store?.people[0]?.lastSeenAt;
  const storePageHref = `#/subscribers/${encodeURIComponent(domain)}`;

  return (
    <Page
      fullWidth
      title={displayName}
      badge={store && <StatusBadge status={store.appStatus} />}
      back={{ label: "Back", href: "#/app-visitors", onClick: back }}
      actions={
        <div className="flex items-center gap-2 sm:gap-3">
          {store && (
            <>
              <a
                href={`https://${store.domain}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 max-w-32 items-center rounded-sm text-xs text-pui-text-subdued underline decoration-pui-border underline-offset-2 hover:text-pui-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pui-focus lg:max-w-56"
                aria-label={`Visit ${store.domain} (opens in a new tab)`}
                title={store.domain}
              >
                <span className="sm:hidden" aria-hidden="true">
                  <SIcon type="external" />
                </span>
                <span className="hidden truncate sm:block">{store.domain}</span>
              </a>
              <span
                className="text-lg leading-none text-pui-text-subdued"
                aria-hidden="true"
              >
                •
              </span>
            </>
          )}
          <span className="sm:hidden">
            <SButton
              icon="store"
              accessibilityLabel="Open store page"
              href={storePageHref}
            />
          </span>
          <span className="hidden sm:inline">
            <SButton href={storePageHref}>Open store page</SButton>
          </span>
        </div>
      }
    >
      {(store || !response) && (
        <section
          className="@container"
          aria-label="Store activity summary"
          aria-busy={!response}
        >
          {store ? (
            <dl className={metricsGrid}>
              <StoreMetric label="Installed on" icon="calendar">
                {store.installedAt ? (
                  <MetricTimestamp iso={store.installedAt} />
                ) : (
                  "Unknown"
                )}
              </StoreMetric>
              <StoreMetric label="Visitors" icon="team">
                {store.people.length.toLocaleString()}
              </StoreMetric>
              <StoreMetric label="Visits" icon="cursor">
                {store.people
                  .reduce((sum, person) => sum + person.visitCount, 0)
                  .toLocaleString()}
              </StoreMetric>
              <StoreMetric label="Last seen" icon="clock">
                {lastSeenAt ? (
                  <MetricTimestamp iso={lastSeenAt} />
                ) : (
                  "No recorded visits"
                )}
              </StoreMetric>
            </dl>
          ) : (
            <div className={`${metricsGrid} gap-x-4 px-2`} aria-hidden="true">
              <SkeletonText lines={2} />
              <SkeletonText lines={2} />
              <SkeletonText lines={2} />
              <SkeletonText lines={2} />
            </div>
          )}
        </section>
      )}
      {response?.error && (
        <SBanner tone="critical" heading="Couldn’t load store">
          <SParagraph>{response.error}</SParagraph>
          <SButton slot="secondary-actions" onClick={retry}>
            Retry
          </SButton>
        </SBanner>
      )}
      {!response && (
        <SSection>
          <SkeletonText lines={6} />
        </SSection>
      )}
      {store && (
        <>
          <ActivityTimeline
            key={store.domain}
            scope={{ kind: "store", domain: store.domain }}
          />
          <SSection heading={`Visitors (${store.people.length})`}>
            {store.people.length ? (
              <ul className="visitor-roster">
                {store.people.map((person) => {
                  const name = visitorName(person);
                  return (
                    <li key={person.appUserId}>
                      <div>
                        <Link
                          className="visitor-entity"
                          to={personHistoryPath(person.appUserId, store.domain)}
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
              <SParagraph color="subdued">No visitors recorded.</SParagraph>
            )}
          </SSection>
        </>
      )}
    </Page>
  );
}
