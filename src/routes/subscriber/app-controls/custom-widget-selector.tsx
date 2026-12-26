import { useEffect, useState } from "react";
import { SButton, Select, TextField } from "../../../components/ui";
import type { IPackagePackageProtection } from "../type";
import { ControlRow } from "./control-row";
import ControlSwitch from "./control-switch";
import Pending from "./pending";
import { useStoreAction } from "./use-store-action";

type Position = "BEFORE" | "AFTER";

const LABEL = "Custom placement";

const CustomWidgetSelector = ({
  packageProtection,
  loading,
  onSaved,
}: {
  packageProtection: IPackagePackageProtection;
  loading: boolean;
  onSaved: () => void;
}) => {
  // Trimmed: this form used to save a lone space for "no selector".
  const savedSelector = packageProtection.cssSelector?.trim() ?? "";
  const savedPosition: Position = packageProtection.position ?? "BEFORE";
  const savedOn = !packageProtection.defaultSetting;

  const [on, setOn] = useState(savedOn);
  const [draft, setDraft] = useState(savedSelector);
  const [position, setPosition] = useState<Position>(savedPosition);
  const { busy, error, setError, send } = useStoreAction(
    packageProtection.storeId,
    onSaved,
  );
  const selector = draft.trim();

  // Keyed on the saved values, not the whole object: every other switch refetches it, and that
  // would throw away a selector being typed here.
  useEffect(() => setOn(savedOn), [savedOn]);
  useEffect(() => setDraft(savedSelector), [savedSelector]);
  useEffect(() => setPosition(savedPosition), [savedPosition]);

  const toggle = async () => {
    if (!on && !selector) {
      setError("Enter a CSS selector first.");
      return;
    }
    const ok = await send({
      action: "customSelector",
      // The backend stores this as `default_setting`, the opposite of this switch.
      customSelector: String(on),
      widgetPosition: position,
      // Left out when empty, so turning this off never erases the saved selector.
      ...(selector && { cssSelector: selector }),
    });
    if (ok) setOn(!on);
  };

  return (
    <ControlRow
      label={LABEL}
      classicLabel="Use custom widget selector"
      description="Puts the cart widget next to an element you choose, not the default spot."
      error={error}
      loading={loading}
      control={
        <ControlSwitch
          on={on}
          onToggle={toggle}
          busy={busy || loading}
          label={LABEL}
        />
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Pending loading={loading} spinner="text">
          <TextField
            label="CSS selector"
            placeholder={loading ? "Loading…" : ".cart__ctas"}
            autoComplete="off"
            // The spinner takes the place of the character count.
            maxLength={loading ? undefined : 70}
            disabled={loading}
            value={draft}
            onValueChange={(value) => {
              setDraft(value);
              setError(null);
            }}
          />
        </Pending>
        <Pending loading={loading} spinner="select">
          <Select
            label="Position"
            disabled={loading}
            placeholder="Loading…"
            value={loading ? "" : position}
            onValueChange={(value) => setPosition(value as Position)}
            options={[
              { label: "Before element", value: "BEFORE" },
              { label: "After element", value: "AFTER" },
            ]}
          />
        </Pending>
      </div>
      <div className="mt-2 flex justify-end">
        <SButton
          onClick={() =>
            send({
              action: "customSelector",
              cssSelector: selector,
              widgetPosition: position,
            })
          }
          disabled={
            !selector ||
            (selector === savedSelector && position === savedPosition)
          }
          loading={busy}
        >
          Save placement
        </SButton>
      </div>
    </ControlRow>
  );
};

export default CustomWidgetSelector;
