import {
  BlockStack,
  Button,
  Collapsible,
  InlineStack,
  Text,
} from "@shopify/polaris";
import { useState } from "react";
import type { InstallationCheckResult } from "./type";

function Code({ title, text }: { title: string; text: string }) {
  return (
    <BlockStack gap="100">
      <InlineStack align="space-between" blockAlign="center">
        <Text as="h3" variant="headingSm">
          {title}
        </Text>
        <Button
          variant="plain"
          accessibilityLabel={`Copy ${title.toLowerCase()}`}
          onClick={() => void navigator.clipboard?.writeText(text)}
        >
          Copy
        </Button>
      </InlineStack>
      <pre className="m-0 max-h-96 overflow-auto rounded-lg bg-gray-100 p-3 text-xs">
        {text}
      </pre>
    </BlockStack>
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
    <BlockStack gap="300" inlineAlign="stretch">
      <InlineStack>
        <Button
          variant="plain"
          disclosure={open ? "up" : "down"}
          ariaExpanded={open}
          ariaControls="partner-payload"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Hide API payload" : "Show API payload"}
        </Button>
      </InlineStack>
      <Collapsible id="partner-payload" open={open}>
        <BlockStack gap="300">
          <Code title="Response" text={JSON.stringify(payload.data, null, 2)} />
          <Code title="Request" text={payload.query} />
        </BlockStack>
      </Collapsible>
    </BlockStack>
  );
}
