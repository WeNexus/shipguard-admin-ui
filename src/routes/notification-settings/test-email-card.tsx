import { useState } from "react";
import {
  SBanner,
  SBox,
  SButton,
  SHeading,
  SParagraph,
  SSection,
  SStack,
  TextField,
} from "../../components/ui";
import { ApiError, apiFetch } from "../../lib/api-client";
import { testFailureMessage } from "./support/support-copy";
import {
  SupportMessageView,
  TechnicalDetails,
} from "./support/support-message";
import type { AdminTestEmailResult, StoreSenderDetail } from "./type";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Per-browser convenience only: support usually tests to their own inbox, store after store.
const RECIPIENT_KEY = "notification-settings.test-recipient";

function readRecipient(): string {
  try {
    return localStorage.getItem(RECIPIENT_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveRecipient(value: string) {
  try {
    localStorage.setItem(RECIPIENT_KEY, value);
  } catch {
    // Storage blocked — the field just won't be prefilled next time.
  }
}

function RawResult({ result }: { result: AdminTestEmailResult }) {
  const lines = [
    `transport: ${result.transport ?? "none (settings unusable)"}`,
    result.from && `from: ${result.from}`,
    `duration: ${result.durationMs} ms`,
    `server message: ${result.message}`,
    result.error && `diagnosis: ${result.error.diagnosis}`,
    result.error?.code && `code: ${result.error.code}`,
    result.error?.command && `command: ${result.error.command}`,
    result.error?.responseCode && `responseCode: ${result.error.responseCode}`,
    result.error?.response && `response: ${result.error.response}`,
    result.error && `error: ${result.error.message}`,
  ].filter(Boolean);
  return (
    <SBox background="subdued" borderRadius="base" padding="small">
      <pre className="whitespace-pre-wrap break-all font-mono text-xs">
        {lines.join("\n")}
      </pre>
    </SBox>
  );
}

/**
 * Sends a REAL email through the store's active sender — the same path claim emails take — so a
 * pass means that store's customer emails go out. Audited server-side.
 */
export default function TestEmailCard({
  detail,
  onResult,
}: {
  detail: StoreSenderDetail;
  onResult: (result: AdminTestEmailResult | null) => void;
}) {
  const [to, setTo] = useState(readRecipient);
  const [subject, setSubject] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<AdminTestEmailResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recipient = to.trim();
  const valid = EMAIL_RE.test(recipient);

  const send = () => {
    setSending(true);
    setResult(null);
    setError(null);
    onResult(null);
    saveRecipient(recipient);
    apiFetch<AdminTestEmailResult>("admin/notification-settings/test-email", {
      method: "POST",
      body: {
        domain: detail.domain,
        to: recipient,
        ...(subject.trim() && { subject: subject.trim() }),
      },
    })
      .then((res) => {
        setResult(res);
        onResult(res);
      })
      .catch((err) =>
        setError(
          err instanceof ApiError
            ? err.message
            : "The request could not be sent.",
        ),
      )
      .finally(() => setSending(false));
  };

  return (
    <SSection>
      <SStack gap="small">
        <SStack gap="small-400">
          <SHeading>Send a test email</SHeading>
          <SParagraph color="subdued">
            Sends a real email the same way this store sends to its customers.
            Use your own email address.
          </SParagraph>
        </SStack>
        <div className="sm:flex gap-2 items-end">
          <div className="w-full">
            <TextField
              label="Send to"
              type="email"
              value={to}
              onValueChange={setTo}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>
          <div className="w-full">
            <TextField
              label="Subject (optional)"
              value={subject}
              onValueChange={setSubject}
              placeholder="ShipGuard test email"
              autoComplete="off"
            />
          </div>
          <div className="mt-2 sm:mt-0">
            <SButton
              variant="primary"
              onClick={send}
              loading={sending}
              disabled={!valid}
            >
              Send test
            </SButton>
          </div>
        </div>

        {error && <SBanner tone="critical">{error}</SBanner>}

        {result?.success && (
          <SBanner tone="success" heading="The test email was sent">
            <SParagraph>
              Check the inbox <b>and the spam folder</b> of {recipient}. If it
              landed in spam, the store's emails work but may land in spam for
              customers too.
            </SParagraph>
          </SBanner>
        )}

        {result && !result.success && (
          <SBanner tone="critical" heading="The test email was NOT sent">
            <SupportMessageView message={testFailureMessage(result, detail)} />
          </SBanner>
        )}

        {result && (
          <TechnicalDetails label="Technical details of this test">
            <RawResult result={result} />
          </TechnicalDetails>
        )}
      </SStack>
    </SSection>
  );
}
