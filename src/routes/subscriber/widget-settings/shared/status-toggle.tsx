// A switch that only SHOWS a state. Support can't change the merchant's store from here, so it has
// no handler — `aria-disabled` rather than a <button>, which would still be tabbable and clickable.
// Drawn like an enabled `s-switch`: its disabled look is so pale that on and off are hard to tell
// apart, and the state is the whole point here.
const StatusToggle = ({ on, label }: { on: boolean; label: string }) => (
  <span
    role="switch"
    aria-checked={on}
    aria-disabled="true"
    aria-label={label}
    title={on ? "On" : "Off"}
    className={`inline-flex h-4 w-8 shrink-0 cursor-not-allowed items-center rounded-full border p-px ${
      on
        ? "justify-end border-pui-text bg-pui-text"
        : "justify-start border-pui-border-control bg-pui-surface"
    }`}
  >
    <span
      className={`h-3 w-4 rounded-full ${on ? "bg-pui-surface" : "bg-pui-text-subdued"}`}
    />
  </span>
);

export default StatusToggle;
