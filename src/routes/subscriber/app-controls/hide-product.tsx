import { useEffect, useState } from "react";
import type { IPackagePackageProtection } from "../type";
import { SButton, TextField } from "../../../components/ui";
import { ControlRow } from "./control-row";
import ControlSwitch from "./control-switch";
import Pending from "./pending";
import { useStoreAction } from "./use-store-action";

const LABEL = "Hide product from store";

const HideProduct = ({
  packageProtection,
  loading,
  onSaved,
}: {
  packageProtection: IPackagePackageProtection;
  loading: boolean;
  onSaved: () => void;
}) => {
  const saved = packageProtection.productHideSelector?.trim() ?? "";
  const [on, setOn] = useState(packageProtection.productHideSwitch);
  const [draft, setDraft] = useState(saved);
  const { busy, error, setError, send } = useStoreAction(
    packageProtection.storeId,
    onSaved,
  );
  const selector = draft.trim();

  // Keyed on the saved values, not the whole object: every other switch refetches it, and that
  // would throw away a selector being typed here.
  useEffect(
    () => setOn(packageProtection.productHideSwitch),
    [packageProtection.productHideSwitch],
  );
  useEffect(() => setDraft(saved), [saved]);

  const toggle = async () => {
    if (!on && !selector) {
      setError("Enter a CSS selector first.");
      return;
    }
    const ok = await send({
      action: "productHide",
      productHideSwitch: String(!on),
      // Left out when empty, so turning this off never erases the saved selector.
      ...(selector && { hideSelector: selector }),
    });
    if (ok) setOn(!on);
  };

  return (
    <ControlRow
      label={LABEL}
      classicLabel="Hide Product From Store"
      description="Hides the protection product where customers browse the store."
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
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Pending loading={loading} spinner="text">
            <TextField
              label="CSS selector to hide"
              placeholder={loading ? "Loading…" : ".grid-item"}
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
        </div>
        <SButton
          onClick={() =>
            send({ action: "productHide", hideSelector: selector })
          }
          disabled={!selector || selector === saved}
          loading={busy}
        >
          Save
        </SButton>
      </div>
    </ControlRow>
  );
};

export default HideProduct;
