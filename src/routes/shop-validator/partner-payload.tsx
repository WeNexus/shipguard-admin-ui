import { useState } from "react";
import { Collapsible, SButton, SHeading, SIcon } from "../../components/ui";
import type { InstallationCheckResult } from "./type";

function Code({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <SHeading>{title}</SHeading>
        <SButton
          variant="tertiary"
          accessibilityLabel={`Copy ${title.toLowerCase()}`}
          onClick={() => void navigator.clipboard?.writeText(text)}
        >
          Copy
        </SButton>
      </div>
      <pre className="m-0 max-h-96 overflow-auto rounded-pui-control bg-pui-surface-subdued p-3 text-xs">
        {text}
      </pre>
    </div>
  );
}

/** The Partner API query and Shopify's raw answer, folded away until someone needs them. */
export default function PartnerPayload({
  payload,
}: {
  payload: NonNullable<InstallationCheckResult["payload"]>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      {/* Not SButton: it has no way to pass aria-expanded to its inner button. */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls="partner-payload"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-1 self-start rounded-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pui-focus"
      >
        {open ? "Hide API payload" : "Show API payload"}
        <SIcon type={open ? "chevron-up" : "chevron-down"} size="small" />
      </button>
      <Collapsible id="partner-payload" open={open}>
        <div className="flex flex-col gap-3">
          <Code title="Response" text={JSON.stringify(payload.data, null, 2)} />
          <Code title="Request" text={payload.query} />
        </div>
      </Collapsible>
    </div>
  );
}
