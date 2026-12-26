import { createContext, useContext } from "react";
import SwitchWithLoading from "../../../components/common/switch-with-loading";

/**
 * True inside the blue App Control card on the Orders tab. The same controls then draw as one-line
 * rows with green switches; how they save is identical in both places.
 */
export const ClassicLook = createContext(false);

interface ControlSwitchProps {
  on: boolean;
  onToggle: () => void;
  busy: boolean;
  label: string;
}

export default function ControlSwitch(props: ControlSwitchProps) {
  const classic = useContext(ClassicLook);
  if (classic) return <GreenSwitch {...props} />;
  return (
    <SwitchWithLoading
      switchOn={props.on}
      handleSwitch={props.onToggle}
      isLoading={props.busy}
      label={props.label}
    />
  );
}

/** The switch the App Control card had before Polaris web components. */
function GreenSwitch({ on, onToggle, busy, label }: ControlSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={on}
      aria-busy={busy}
      onClick={onToggle}
      disabled={busy}
      className={`relative block h-6 w-12 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pui-focus disabled:cursor-not-allowed ${
        on ? "bg-[#6bce6a]" : "bg-[#ddd]"
      }`}
    >
      {on && (
        <svg
          viewBox="0 0 16 16"
          className="absolute top-1 left-1.5 size-4 text-white"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 8.5l2.5 2.5L12 5.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <span
        className={`absolute top-1 left-1 flex size-4 items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-200 ${
          on ? "translate-x-6" : ""
        }`}
      >
        {busy && (
          <span className="size-3 animate-spin rounded-full border-2 border-pui-border border-t-pui-text-subdued" />
        )}
      </span>
    </button>
  );
}
