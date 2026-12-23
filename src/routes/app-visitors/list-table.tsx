import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { ListTimestamp } from "./badges";
import "./app-visitors.css";

interface TableProps {
  label: "Stores" | "Visitors";
  headings: string[];
  numericColumns: number[];
  children: ReactNode;
}

export function ListTable({
  label,
  headings,
  numericColumns,
  children,
}: TableProps) {
  return (
    <div className="visitor-table-container">
      <table
        aria-label={label}
        role="table"
        className={`visitor-table visitor-table--${label.toLowerCase()}`}
      >
        <thead role="rowgroup">
          <tr role="row">
            {headings.map((heading, index) => (
              <th
                key={heading}
                scope="col"
                role="columnheader"
                className={
                  numericColumns.includes(index) ? "visitor-number" : undefined
                }
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">{children}</tbody>
      </table>
    </div>
  );
}

export function DetailsRow({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <tr
      role="row"
      className="visitor-details-row"
      onClick={(event) => {
        const { target, currentTarget } = event;
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          !(target instanceof Element) ||
          target.closest("a, button, s-button, s-link")
        )
          return;

        const selection = currentTarget.ownerDocument.getSelection();
        if (
          selection &&
          !selection.isCollapsed &&
          currentTarget.contains(selection.anchorNode)
        )
          return;

        navigate(to);
      }}
    >
      {children}
    </tr>
  );
}

export function NumericCell({
  label,
  children,
}: {
  label: string;
  children: number;
}) {
  return (
    <td role="cell" className="visitor-number">
      <span className="visitor-cell-label" aria-hidden="true">
        {label}
      </span>
      {children.toLocaleString()}
    </td>
  );
}

export function DateCell({ label, iso }: { label: string; iso: string }) {
  return (
    <td role="cell" className="visitor-date">
      <span className="visitor-cell-label" aria-hidden="true">
        {label}
      </span>
      <ListTimestamp iso={iso} />
    </td>
  );
}
