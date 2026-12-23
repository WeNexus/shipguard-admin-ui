import { SText } from "../../../../components/ui";
import { WIDGET_ICONS } from "./widget-icons";

// A merchant-uploaded icon isn't one of the built-ins; show it too, or nothing would look selected.
const IconPicker = ({ selected }: { selected: string }) => (
  <div className="flex flex-wrap items-center gap-2">
    <SText fontWeight="medium">Insurance icon</SText>
    <div className="flex flex-wrap gap-2">
      {(WIDGET_ICONS.includes(selected)
        ? WIDGET_ICONS
        : [...WIDGET_ICONS, selected]
      ).map((src) => (
        <div
          key={src}
          className={`flex h-[60px] w-[60px] items-center justify-center rounded-pui-control p-1 ${
            src === selected
              ? "ring-2 ring-pui-text"
              : "border border-pui-border"
          }`}
        >
          <img src={src} alt="" className="max-h-full max-w-full" />
        </div>
      ))}
    </div>
  </div>
);

export default IconPicker;
