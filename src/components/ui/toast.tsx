import { useEffect, useRef } from "react";

const DISMISS_AFTER_MS = 5000;

interface ToastProps {
  content: string;
  error?: boolean;
  onDismiss: () => void;
}

/**
 * Short message at the bottom of the screen. Polaris web components have no toast (the Shopify
 * admin draws its own through App Bridge, which this app does not have). Render it while there
 * is a message; it calls `onDismiss` after five seconds or when ✕ is pressed.
 */
export function Toast({ content, error, onDismiss }: ToastProps) {
  // Callers pass an inline arrow. Kept in a ref so their re-renders don't restart the timer.
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  useEffect(() => {
    const timer = setTimeout(() => onDismissRef.current(), DISMISS_AFTER_MS);
    return () => clearTimeout(timer);
  }, [content]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
      <div
        role={error ? "alert" : "status"}
        className={`pointer-events-auto flex items-center gap-2 rounded-pui-control py-2 pr-2 pl-3 text-[13px] leading-5 font-medium text-white shadow-pui-popover ${
          error ? "bg-pui-text-critical" : "bg-pui-inverse"
        }`}
      >
        {content}
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="flex size-5 items-center justify-center rounded-full hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
        >
          {/* Inline: s-icon has no white tone. */}
          <svg
            viewBox="0 0 12 12"
            className="size-3"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
