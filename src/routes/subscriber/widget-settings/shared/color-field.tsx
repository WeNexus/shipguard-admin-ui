import { TextField } from "../../../../components/ui";

// Read-only stand-in for the storefront app's ColorPicker2: hex value + swatch. Not
// `s-color-field`, which opens a picker and so looks editable.
const ColorField = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-end gap-2">
    <div className="min-w-0 flex-1">
      <TextField label={label} value={value} autoComplete="off" readOnly />
    </div>
    <span
      className="block size-[30px] shrink-0 rounded-pui-badge border border-pui-border"
      style={{ background: value }}
    />
  </div>
);

export default ColorField;
