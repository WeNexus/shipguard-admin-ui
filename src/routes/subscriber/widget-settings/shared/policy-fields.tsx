import type { ReactNode } from "react";
import { TextField } from "../../../../components/ui";
import { ReadOnlyChoiceList } from "./read-only-choices";
import type { PolicyType } from "../types";

const POLICY_CHOICES = [
  { label: "None", value: "NONE" },
  { label: "Show as Tooltip", value: "TOOLTIP" },
  { label: "Show in Footer", value: "FOOTER_LINK" },
];

const PolicyFields = ({
  policyType,
  policyText,
  policyUrl,
  titleHidden,
  tooltipExtra,
  footerExtra,
}: {
  policyType: PolicyType;
  policyText: string;
  policyUrl: string;
  titleHidden?: boolean;
  tooltipExtra?: ReactNode;
  footerExtra?: ReactNode;
}) => {
  const urlField = (
    // A text field, not `type="url"`: only the text field has a prefix, and nothing is typed here.
    <TextField
      label="Refund policy url"
      prefix="https://"
      value={policyUrl}
      maxLength={100}
      autoComplete="off"
      readOnly
    />
  );

  return (
    <>
      <ReadOnlyChoiceList
        label="Policy Link Placement"
        labelHidden={titleHidden}
        choices={POLICY_CHOICES}
        selected={policyType}
      />
      {policyType === "TOOLTIP" && (
        <>
          {urlField}
          {tooltipExtra}
        </>
      )}
      {policyType === "FOOTER_LINK" && (
        <>
          <TextField
            label="Policy text"
            value={policyText}
            maxLength={100}
            autoComplete="off"
            readOnly
          />
          {urlField}
          {footerExtra}
        </>
      )}
    </>
  );
};

export default PolicyFields;
