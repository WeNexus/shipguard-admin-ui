import {
  SHeading,
  SIcon,
  SkeletonText,
  SParagraph,
  SSection,
  SStack,
  SText,
} from "../../../components/ui";
import type {
  EmailTemplateName,
  StoreEmailTemplates,
  StoreSenderDetail,
} from "../type";
import { ADMIN_TEMPLATE } from "../type";
import { customerEmailsBlocked, EMAIL_NAME } from "./support-copy";

type Row = {
  name: EmailTemplateName;
  status: "sent" | "off" | "not_sent";
  note: string;
};

const CUSTOMER_EMAILS: EmailTemplateName[] = [
  "CLAIM_REQUEST_EMAIL_FOR_CUSTOMER",
  "CLAIM_REFUND_EMAIL_FOR_CUSTOMER",
  "CLAIM_REORDER_EMAIL_FOR_CUSTOMER",
  "CLAIM_CANCEL_EMAIL_FOR_CUSTOMER",
];

const STATUS_ICON = {
  sent: { type: "check-circle", tone: "success" },
  off: { type: "minus-circle", color: "subdued" },
  not_sent: { type: "x-circle", tone: "critical" },
} as const;

/**
 * Mirrors the send-time checks in TemplatedMailService (missing → skipped, disabled → skipped) and
 * the two routes mail takes: customer emails use the store's sender; the merchant alert always
 * goes out from ShipGuard's own address (claim-portal.service, senderMode 'system').
 */
function rowsFor(detail: StoreSenderDetail, data: StoreEmailTemplates) {
  const byName = new Map(data.templates.map((t) => [t.name, t]));
  const has = (code: string) =>
    detail.verdict.problems.some((p) => p.code === code);
  const recipient =
    detail.notification?.merchantEmail ?? detail.storeInfo.email;

  const row = (name: EmailTemplateName, blocked: string | null): Row => {
    const template = byName.get(name);
    if (!template)
      return {
        name,
        status: "not_sent",
        note: "Not working — this email is missing",
      };
    if (!template.enable)
      return { name, status: "off", note: "Turned off by the merchant" };
    if (blocked) return { name, status: "not_sent", note: blocked };
    return {
      name,
      status: "sent",
      note:
        name === ADMIN_TEMPLATE
          ? `Working properly · goes to ${recipient}`
          : "Working properly",
    };
  };

  const customerBlock = detail.uninstalled
    ? "Not working — store uninstalled"
    : customerEmailsBlocked(detail)
      ? "Not working — see the problem above"
      : null;
  const merchantBlock = detail.uninstalled
    ? "Not working — store uninstalled"
    : has("system_sender_unconfigured")
      ? "Not working — ShipGuard's sender is down (engineering)"
      : !recipient
        ? "Not working — no email address to send to"
        : null;

  return {
    customer: CUSTOMER_EMAILS.map((name) => row(name, customerBlock)),
    merchant: [row(ADMIN_TEMPLATE, merchantBlock)],
  };
}

function Group({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <SStack gap="small-200">
      <SText fontWeight="semibold">{title}</SText>
      <ul className="divide-y divide-pui-border-subdued rounded-pui-control border border-pui-border">
        {rows.map((r) => (
          <li
            key={r.name}
            className="flex items-center justify-between gap-3 px-3 py-2"
          >
            <span className="flex items-center gap-2">
              <SIcon {...STATUS_ICON[r.status]} />
              <SText>{EMAIL_NAME[r.name]}</SText>
            </span>
            {r.status === "not_sent" ? (
              <SText tone="critical">{r.note}</SText>
            ) : (
              <SText color="subdued">{r.note}</SText>
            )}
          </li>
        ))}
      </ul>
    </SStack>
  );
}

/** Plain checklist: for each email this store can send, does it actually go out? */
export default function EmailDeliveryCard({
  detail,
  data,
}: {
  detail: StoreSenderDetail;
  data: StoreEmailTemplates | null;
}) {
  const rows = data && rowsFor(detail, data);
  return (
    <SSection>
      <SStack gap="small">
        <SStack gap="small-400">
          <SHeading>Which emails go out</SHeading>
          <SParagraph color="subdued">
            Whether each email is set up to go out when its event happens (for
            example, a customer files a claim). Checked from the store's
            settings — nothing is sent from this page.
          </SParagraph>
        </SStack>
        {!rows ? (
          <div aria-busy="true">
            <SkeletonText lines={5} />
          </div>
        ) : (
          <>
            <Group title="To customers" rows={rows.customer} />
            <Group title="To the merchant" rows={rows.merchant} />
          </>
        )}
      </SStack>
    </SSection>
  );
}
