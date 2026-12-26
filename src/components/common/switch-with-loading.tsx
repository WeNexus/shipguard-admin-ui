interface SwitchWithLoadingProps {
  switchOn: boolean;
  handleSwitch?: () => void;
  isLoading?: boolean;
  /** Name for screen readers; the visible text sits outside the button. */
  label?: string;
}

/** Drawn to match `s-switch`, which has no loading state. */
const SwitchWithLoading = ({
  switchOn,
  handleSwitch = () => {},
  isLoading = false,
  label,
}: SwitchWithLoadingProps) => {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={switchOn}
      aria-busy={isLoading}
      onClick={handleSwitch}
      disabled={isLoading}
      className={`relative h-4 w-8 shrink-0 rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pui-focus disabled:cursor-not-allowed ${
        switchOn
          ? "border-pui-text bg-pui-text"
          : "border-pui-border-control bg-pui-surface"
      }`}
    >
      <span
        className={`absolute top-px left-px flex h-3 w-4 items-center justify-center rounded-full transition-transform duration-200 ${
          switchOn
            ? "translate-x-3 bg-pui-surface text-pui-text"
            : "bg-pui-text-subdued text-pui-surface"
        }`}
      >
        {isLoading && (
          <svg
            className="size-2.5 animate-spin"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        )}
      </span>
    </button>
  );
};

export default SwitchWithLoading;
