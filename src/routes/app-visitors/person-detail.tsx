import { Link, useParams, useSearchParams } from "react-router";
import {
  Page,
  SBadge,
  SBanner,
  SButton,
  SParagraph,
  SSection,
  Select,
  SkeletonText,
} from "../../components/ui";
import ActivityTimeline from "./activity-timeline";
import { LabeledValue, RelativeTime, RoleBadge, StatusBadge } from "./badges";
import {
  formatDateTime,
  isTeam,
  storeHistoryPath,
  useBackToList,
  visitorName,
} from "./helpers";
import type { PersonDetail } from "./type";
import { useVisitorRequest } from "./use-visitor-request";

/** Not "": s-select reports an empty option's label as its value. */
const ALL_STORES = "all";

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

  function setHistoryStore(value: string) {
    const next = new URLSearchParams(params);
    if (value !== ALL_STORES) next.set("store", value);
    else next.delete("store");
    setParams(next, { replace: true });
  }

  return (
    <Page
      title={name}
      subtitle={
        person?.email && name !== person.email ? person.email : undefined
      }
      badge={
        person && isTeam(person.email) && <SBadge tone="info">Our team</SBadge>
      }
      back={{
        label: "Back",
        href: "#/app-visitors?tab=visitors",
        onClick: back,
      }}
    >
      {response?.error && (
        <SBanner tone="critical" heading="Couldn’t load visitor">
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
      {person && scope && (
        <>
          <SSection accessibilityLabel="Visitor summary">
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
                  <SBadge tone={person.emailVerified ? "auto" : "caution"}>
                    {person.emailVerified ? "Verified" : "Unverified"}
                  </SBadge>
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
          </SSection>
          <ActivityTimeline
            key={`${appUserId}:${store ?? ""}`}
            scope={{ kind: "person", appUserId, store, stores: person.stores }}
            scopeControl={
              person.stores.length > 1 || (store && !activeStore) ? (
                <div className="flex items-center gap-2 text-pui-text">
                  {/* s-select has no inline label; the Select below carries the name. */}
                  <span aria-hidden="true" className="shrink-0">
                    History for
                  </span>
                  <Select
                    label="History for"
                    labelHidden
                    options={[
                      { label: "All stores", value: ALL_STORES },
                      ...person.stores.map((item) => ({
                        label: item.storeName || item.shop,
                        value: item.shop,
                      })),
                      ...(store && !activeStore
                        ? [{ label: store, value: store }]
                        : []),
                    ]}
                    value={store ?? ALL_STORES}
                    onValueChange={setHistoryStore}
                  />
                </div>
              ) : undefined
            }
          />
          <SSection heading={`Stores (${person.stores.length})`}>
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
          </SSection>
        </>
      )}
    </Page>
  );
}
