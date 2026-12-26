import type { ReactNode } from "react";

/**
 * Wraps a control that is on screen, disabled, before its data has arrived. The control keeps its
 * final size, so nothing moves when the data lands. Hovering says why it is disabled.
 *
 * The hint sits on the wrapper because a disabled control gets no hover events of its own.
 */
export default function Pending({
  loading,
  spinner,
  children,
}: {
  loading: boolean;
  /**
   * Draws a spinner at the end of a field, over it: `s-select` has no suffix slot. A select's
   * spinner stays clear of its arrow. Leave out for switches and buttons.
   */
  spinner?: "text" | "select";
  children: ReactNode;
}) {
  return (
    <div
      className={`group/pending relative ${loading ? "cursor-progress" : ""}`}
      aria-busy={loading}
    >
      {children}
      {loading && spinner && (
        <span
          className={`pointer-events-none absolute bottom-2 size-4 animate-spin rounded-full border-2 border-pui-border border-t-pui-text-subdued ${
            spinner === "select" ? "right-9" : "right-3"
          }`}
          aria-hidden="true"
        />
      )}
      {loading && (
        <span
          role="tooltip"
          className="pointer-events-none invisible absolute right-0 bottom-full z-10 mb-1 rounded-pui-control bg-pui-text px-2 py-1 text-xs whitespace-nowrap text-pui-surface group-hover/pending:visible"
        >
          Loading store data…
        </span>
      )}
    </div>
  );
}
