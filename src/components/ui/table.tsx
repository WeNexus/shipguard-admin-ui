import type { ComponentProps } from "react";
import { STable as PolarisTable, SSpinner, SText } from "./primitives";

/**
 * `s-table` plus a visible loading state. On its own, `loading` only fades the rows, so a table
 * with no rows yet is a blank box that looks stuck or empty.
 */
export function STable(props: ComponentProps<typeof PolarisTable>) {
  // Tables that never load need no wrapper.
  if (props.loading === undefined) return <PolarisTable {...props} />;

  const { loading } = props;
  return (
    <div
      className={`relative ${loading ? "min-h-60" : ""}`}
      aria-busy={loading}
    >
      <PolarisTable {...props} />
      {loading && (
        <div className="pointer-events-none absolute inset-0 z-10 pt-28">
          {/* Sticky: the middle of a long table can be off screen. */}
          <div className="sticky top-28 flex justify-center">
            <div
              role="status"
              className="flex items-center gap-2 rounded-full bg-pui-surface px-4 py-2 shadow-pui-popover"
            >
              <SSpinner />
              <SText>Loading…</SText>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
