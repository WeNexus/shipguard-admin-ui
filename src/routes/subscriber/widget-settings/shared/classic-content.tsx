import { SStack, TextField } from "../../../../components/ui";
import SettingCard from "./setting-card";
import PolicyFields from "./policy-fields";
import type { ClassicContent as ClassicContentData } from "../types";

// "Content" card shared by the Cart page (Classic template) and the Checkout page.
const ClassicContent = ({ content }: { content: ClassicContentData }) => (
  <SettingCard
    icon="content"
    title="Content"
    subtitle="Configure what customers see on the widget"
  >
    <SStack gap="base">
      <TextField
        label="Add-on title (Name of the insurance)"
        value={content.title}
        maxLength={25}
        autoComplete="off"
        readOnly
      />
      <TextField
        label="Enabled description (Upsell description)"
        value={content.enabledDescription}
        multiline={2}
        maxLength={170}
        autoComplete="off"
        readOnly
      />
      <TextField
        label="Disabled description (Upsell description)"
        value={content.disabledDescription}
        multiline={2}
        maxLength={170}
        autoComplete="off"
        readOnly
      />
      <PolicyFields
        policyType={content.policyType}
        policyText={content.policyText}
        policyUrl={content.policyUrl}
      />
    </SStack>
  </SettingCard>
);

export default ClassicContent;
