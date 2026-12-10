import { Link } from "react-router";
import { RoleBadge, StatusBadge, TeamBadge } from "./badges";
import { personHistoryPath, storeHistoryPath, visitorName } from "./helpers";
import { DateCell, DetailsRow, ListTable, NumericCell } from "./list-table";
import type { StoreVisitorRow } from "./type";

const headings = ["Store", "Last visitor", "Last seen", "Visitors", "Visits"];

export default function StoresTable({ stores }: { stores: StoreVisitorRow[] }) {
  return (
    <ListTable label="Stores" headings={headings} numericColumns={[3, 4]}>
      {stores.map((store) => {
        const { domain, lastVisitor, name } = store;
        const details = storeHistoryPath(domain);
        return (
          <DetailsRow key={store.storeId} to={details}>
            <th scope="row" role="rowheader">
              <Link className="visitor-entity" to={details}>
                {name || domain}
              </Link>
              {name && <span className="visitor-secondary">{domain}</span>}
              <span className="visitor-meta">
                <StatusBadge status={store.appStatus} />
              </span>
            </th>
            <td role="cell">
              <span className="visitor-cell-label" aria-hidden="true">
                Last visitor
              </span>
              <Link
                className="visitor-entity"
                to={personHistoryPath(lastVisitor.appUserId, domain)}
              >
                {visitorName(lastVisitor)}
              </Link>
              {lastVisitor.email &&
                visitorName(lastVisitor) !== lastVisitor.email && (
                  <span className="visitor-secondary">{lastVisitor.email}</span>
                )}
              <span className="visitor-meta">
                <RoleBadge flags={lastVisitor} />
                <TeamBadge email={lastVisitor.email} />
              </span>
            </td>
            <DateCell label="Last seen" iso={store.lastSeenAt} />
            <NumericCell label="Visitors">{store.userCount}</NumericCell>
            <NumericCell label="Visits">{store.visitCount}</NumericCell>
          </DetailsRow>
        );
      })}
    </ListTable>
  );
}
