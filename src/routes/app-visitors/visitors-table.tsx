import { Fragment, useState } from "react";
import { Link } from "react-router";
import { SIcon } from "../../components/ui";
import {
  RelativeTime,
  RoleBadge,
  RoleSummary,
  StatusBadge,
  TeamBadge,
} from "./badges";
import { personHistoryPath, storeHistoryPath, visitorName } from "./helpers";
import { DateCell, DetailsRow, ListTable, NumericCell } from "./list-table";
import type { VisitorGroup, VisitorStoreRow } from "./type";

const headings = [
  "Visitor",
  "Store and role",
  "Last seen",
  "First seen",
  "Visits",
];

function StoreIdentity({ store }: { store: VisitorStoreRow }) {
  return (
    <>
      <Link className="visitor-entity" to={storeHistoryPath(store.shop)}>
        {store.storeName || store.shop}
      </Link>
      {store.storeName && (
        <span className="visitor-secondary">{store.shop}</span>
      )}
    </>
  );
}

export default function VisitorsTable({ people }: { people: VisitorGroup[] }) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  function toggle(id: string) {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <ListTable label="Visitors" headings={headings} numericColumns={[4]}>
      {people.map((person) => {
        const { appUserId, stores } = person;
        const open = expanded.has(appUserId);
        const name = visitorName(person);
        const details = personHistoryPath(appUserId);
        const storesId = `visitor-stores-${appUserId}`;

        return (
          <Fragment key={appUserId}>
            <DetailsRow to={details}>
              <th scope="row" role="rowheader">
                <Link className="visitor-entity" to={details}>
                  {name}
                </Link>
                {person.email && name !== person.email && (
                  <span className="visitor-secondary">{person.email}</span>
                )}
                {person.email && (
                  <span className="visitor-meta">
                    <TeamBadge email={person.email} />
                  </span>
                )}
              </th>
              <td role="cell">
                <span className="visitor-cell-label" aria-hidden="true">
                  Store and role
                </span>
                {person.storeCount > 1 ? (
                  <>
                    {/* Not SButton: it has no way to pass aria-expanded to its inner button. */}
                    <button
                      type="button"
                      className="visitor-expand"
                      aria-label={`${open ? "Hide" : "Show"} ${person.storeCount} stores for ${name}`}
                      aria-expanded={open}
                      aria-controls={open ? storesId : undefined}
                      onClick={() => toggle(appUserId)}
                    >
                      <SIcon
                        type={open ? "chevron-down" : "chevron-right"}
                        size="small"
                      />
                      {`${person.storeCount} stores`}
                    </button>
                    <span className="visitor-secondary">
                      <RoleSummary roles={person.roles} />
                    </span>
                  </>
                ) : stores[0] ? (
                  <>
                    <StoreIdentity store={stores[0]} />
                    <span className="visitor-meta">
                      <RoleBadge flags={stores[0]} />
                    </span>
                  </>
                ) : (
                  <span className="visitor-secondary">Store unavailable</span>
                )}
              </td>
              <DateCell label="Last seen" iso={person.lastSeenAt} />
              <DateCell label="First seen" iso={person.firstSeenAt} />
              <NumericCell label="Visits">{person.visitCount}</NumericCell>
            </DetailsRow>
            {open && (
              <tr role="row" className="visitor-expanded">
                <td role="cell" colSpan={headings.length}>
                  <ul
                    id={storesId}
                    className="visitor-roster"
                    aria-label={`Stores for ${name}`}
                  >
                    {stores.map((store) => (
                      <li key={store.appUserId}>
                        <div>
                          <StoreIdentity store={store} />
                          <span className="visitor-meta">
                            <RoleBadge flags={store} />
                            <StatusBadge status={store.appStatus} />
                          </span>
                        </div>
                        <div className="visitor-store-activity">
                          <span>
                            {store.visitCount}{" "}
                            {store.visitCount === 1 ? "visit" : "visits"}
                          </span>
                          <span>
                            Last seen <RelativeTime iso={store.lastSeenAt} />
                          </span>
                          <span>
                            First seen <RelativeTime iso={store.firstSeenAt} />
                          </span>
                          <Link
                            className="visitor-entity"
                            to={personHistoryPath(store.appUserId, store.shop)}
                            aria-label={`Visit history for ${name} at ${store.storeName || store.shop}`}
                          >
                            Visit history
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            )}
          </Fragment>
        );
      })}
    </ListTable>
  );
}
