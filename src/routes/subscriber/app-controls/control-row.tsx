import { useContext, useEffect, useId, useState, type ReactNode } from "react";
import { Collapsible, SIcon, SParagraph, SText } from "../../../components/ui";
import ControlSwitch, { ClassicLook } from "./control-switch";
import Pending from "./pending";
import { useStoreAction } from "./use-store-action";

interface ControlRowProps {
  label: string;
  /** Name in the App Control card on the Orders tab, where rows have no card title above them. */
  classicLabel: string;
  description: string;
  error?: string | null;
  /** The store is still loading. The control must be disabled by the caller. */
  loading: boolean;
  control: ReactNode;
  /** Settings that belong to this control, shown under it. */
  children?: ReactNode;
}

/** One control: what it is, what it does, and the switch or button on the right. */
export function ControlRow(props: ControlRowProps) {
  const classic = useContext(ClassicLook);
  if (classic) return <ClassicRow {...props} />;

  const { label, description, error, loading, control, children } = props;
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <SText fontWeight="medium">{label}</SText>
          <SParagraph color="subdued">{description}</SParagraph>
        </div>
        <div className="shrink-0">
          <Pending loading={loading}>{control}</Pending>
        </div>
      </div>
      <RowError error={error} />
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}

/** Label and control on one line. Settings stay folded until the label is clicked. */
function ClassicRow({
  classicLabel,
  description,
  error,
  loading,
  control,
  children,
}: ControlRowProps) {
  const [open, setOpen] = useState(false);
  const settingsId = useId();

  // "Enter a CSS selector first" is no help while the field for it is folded away.
  useEffect(() => {
    if (error) setOpen(true);
  }, [error]);

  return (
    // Capped, so in a wide column the switch does not drift away from its label.
    <div className="max-w-[480px]">
      <div
        className="-mx-2 flex min-h-8 items-center justify-between gap-4 rounded-lg px-2 text-base text-pui-text transition-colors hover:bg-white/35"
        title={description}
      >
        {children ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={settingsId}
            onClick={() => setOpen((prev) => !prev)}
            className="flex min-w-0 items-center gap-1 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pui-focus"
          >
            {classicLabel}
            <span
              className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            >
              <SIcon type="chevron-down" />
            </span>
          </button>
        ) : (
          <span className="min-w-0">{classicLabel}</span>
        )}
        <div className="shrink-0">
          <Pending loading={loading}>{control}</Pending>
        </div>
      </div>
      <RowError error={error} />
      {children && (
        <Collapsible
          id={settingsId}
          open={open}
          transition={{ duration: "200ms" }}
        >
          {/* The gap is padding inside the animated box, so it opens and closes with it. */}
          <div className="pt-2">
            <div className="rounded-pui-control bg-pui-surface p-3">
              {children}
            </div>
          </div>
        </Collapsible>
      )}
    </div>
  );
}

function RowError({ error }: { error?: string | null }) {
  if (!error) return null;
  return (
    <div className="mt-1" role="alert">
      <SParagraph tone="critical">{error}</SParagraph>
    </div>
  );
}

/** A switch that saves itself. Only for actions whose value the backend negates. */
export function SettingToggle({
  storeId,
  label,
  classicLabel,
  description,
  action,
  field,
  value,
  loading,
  onSaved,
}: {
  storeId: string;
  label: string;
  classicLabel: string;
  description: string;
  action: string;
  field: string;
  value: boolean;
  loading: boolean;
  onSaved: () => void;
}) {
  // Flips as soon as the save succeeds; the refetch behind it only confirms.
  const [on, setOn] = useState(value);
  const { busy, error, send } = useStoreAction(storeId, onSaved);

  useEffect(() => setOn(value), [value]);

  const toggle = async () => {
    // Sends the CURRENT value — see useStoreAction.
    if (await send({ action, [field]: String(on) })) setOn(!on);
  };

  return (
    <ControlRow
      label={label}
      classicLabel={classicLabel}
      description={description}
      error={error}
      loading={loading}
      control={
        <ControlSwitch
          on={on}
          onToggle={toggle}
          busy={busy || loading}
          label={classicLabel}
        />
      }
    />
  );
}
