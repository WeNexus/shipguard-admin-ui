import { SIcon, SText } from "../../../../components/ui";

// Polaris 2 doesn't draw the selected dot on a disabled `s-choice`, and a disabled ticked
// `s-checkbox` is almost white, so support couldn't see what the merchant chose. These look like
// the enabled controls but have no handler and can't be focused, same as StatusToggle.

export const ReadOnlyChoiceList = ({
  label,
  labelHidden,
  choices,
  selected,
}: {
  label: string;
  labelHidden?: boolean;
  choices: { label: string; value: string }[];
  selected: string;
}) => (
  <div
    role="radiogroup"
    aria-label={label}
    aria-disabled="true"
    className="flex cursor-not-allowed flex-col gap-2"
  >
    {!labelHidden && <SText fontWeight="medium">{label}</SText>}
    {choices.map((choice) => {
      const checked = choice.value === selected;
      return (
        <div
          key={choice.value}
          role="radio"
          aria-checked={checked}
          aria-disabled="true"
          className="flex items-center gap-2"
        >
          <span
            className={`size-4 shrink-0 rounded-full bg-pui-surface ${
              checked
                ? "border-[5px] border-pui-text"
                : "border border-pui-border-control"
            }`}
          />
          <SText>{choice.label}</SText>
        </div>
      );
    })}
  </div>
);

export const ReadOnlyCheckbox = ({
  label,
  checked,
}: {
  label: string;
  checked: boolean;
}) => (
  <div
    role="checkbox"
    aria-checked={checked}
    aria-disabled="true"
    className="flex cursor-not-allowed items-center gap-2"
  >
    {/* `s-icon` is always dark, so the ticked box is drawn light and inverted. */}
    <span
      className={`flex size-4 shrink-0 items-center justify-center rounded bg-pui-surface ${
        checked ? "invert" : "border border-pui-border-control"
      }`}
    >
      {checked && <SIcon type="check" size="small" />}
    </span>
    <SText>{label}</SText>
  </div>
);
