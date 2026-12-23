import { useState, type ReactNode } from "react";
import {
  Collapsible,
  SBox,
  SButton,
  SHeading,
  SLink,
  SListItem,
  SOrderedList,
  SParagraph,
  SStack,
} from "../../../components/ui";
import type { SupportMessage } from "./support-copy";
import { stepsAsPlainText } from "./support-copy";

/** `**label**` → bold. The only markup support-copy.ts uses. */
function rich(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <b key={i}>{part.slice(2, -2)}</b>
      ) : (
        <span key={i}>{part}</span>
      ),
    );
}

/** The copy-ready box: numbered steps, a Copy button, and the help link if there is one. */
function TellMerchant({ message }: { message: SupportMessage }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(stepsAsPlainText(message));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (insecure origin, permissions). The steps are still selectable.
    }
  };

  return (
    <SBox background="subdued" borderRadius="base" padding="small">
      <SStack gap="small-200">
        <div className="flex items-center justify-between gap-2">
          <SHeading>Tell the merchant</SHeading>
          <SButton icon={copied ? "check" : "clipboard"} onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </SButton>
        </div>
        <SOrderedList>
          {message.steps!.map((step) => (
            <SListItem key={step}>{rich(step)}</SListItem>
          ))}
        </SOrderedList>
        {message.link && (
          <SParagraph fontSize="small">
            Guide:{" "}
            <SLink href={message.link.url} target="_blank">
              {message.link.label}
            </SLink>
          </SParagraph>
        )}
      </SStack>
    </SBox>
  );
}

/** "What's happening" + either the merchant steps or an escalate-to-engineering note. */
export function SupportMessageView({ message }: { message: SupportMessage }) {
  return (
    <SStack gap="small-200">
      <SParagraph>{message.happening}</SParagraph>
      {message.escalate && (
        <div className="rounded-pui-control bg-yellow-50 p-3">
          <SParagraph>
            <b>Don't contact the merchant yet.</b> Send the technical details
            below to engineering.
          </SParagraph>
        </div>
      )}
      {message.steps?.length ? <TellMerchant message={message} /> : null}
    </SStack>
  );
}

/** Collapsed "for engineers" section. Everything technical goes in here, nothing is removed. */
export function TechnicalDetails({
  children,
  label = "Technical details (for engineers)",
}: {
  children: ReactNode;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = `tech-${label.replace(/\W+/g, "-")}`;
  return (
    <SStack gap="small-200">
      <div>
        <SButton
          variant="tertiary"
          icon={open ? "chevron-up" : "chevron-down"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        </SButton>
      </div>
      <Collapsible id={id} open={open}>
        {children}
      </Collapsible>
    </SStack>
  );
}
