import {
  SDivider,
  SHeading,
  SIcon,
  SParagraph,
  SSection,
  SStack,
  type IconType,
} from "../../../components/ui";
import type {
  AdminTestEmailResult,
  StoreSenderDetail,
  Verdict,
  VerdictState,
} from "../type";
import { problemMessage, senderLine, verdictHeadline } from "./support-copy";
import { SupportMessageView } from "./support-message";

const LOOK: Record<
  VerdictState,
  {
    icon: IconType;
    ring: string;
    /** Left out for the grey icon: `s-icon` has no subdued tone, it is a colour. */
    tone?: "success" | "caution" | "critical";
  }
> = {
  working: {
    icon: "check-circle",
    ring: "bg-green-50 border-green-300",
    tone: "success",
  },
  attention: {
    icon: "alert-triangle",
    ring: "bg-yellow-50 border-yellow-300",
    tone: "caution",
  },
  not_working: {
    icon: "x-circle",
    ring: "bg-red-50 border-red-300",
    tone: "critical",
  },
  inactive: {
    icon: "minus-circle",
    ring: "bg-pui-surface-subdued border-pui-border",
  },
};

// Problems a passing test email disproves — the only thing that can prove a mail server works.
const PROVEN_BY_TEST = new Set(["smtp_untested", "smtp_no_login"]);

/**
 * The backend verdict, updated by the test email sent on this page:
 *  - a pass clears "untested"/"no login" (the server just accepted mail, so it works);
 *  - a real send failure makes the store not working, whatever the settings looked like.
 */
export function applyTestResult(
  verdict: Verdict,
  test: AdminTestEmailResult | null,
): Verdict {
  if (!test || test.transport === null) return verdict;
  if (!test.success)
    return {
      ...verdict,
      state: verdict.state === "inactive" ? "inactive" : "not_working",
    };

  const problems = verdict.problems.filter((p) => !PROVEN_BY_TEST.has(p.code));
  const state =
    verdict.state === "attention" && problems.length === 0
      ? "working"
      : verdict.state;
  return { state, problems };
}

/** First thing on the store page: one plain answer, then what to do about each problem. */
export default function VerdictCard({
  detail,
  verdict,
  test,
}: {
  detail: StoreSenderDetail;
  verdict: Verdict;
  test: AdminTestEmailResult | null;
}) {
  const look = LOOK[verdict.state];
  const testFailed = test !== null && test.transport !== null && !test.success;
  const testPassed = test !== null && test.transport !== null && test.success;

  return (
    <SSection>
      <SStack gap="base">
        <div
          className={`flex items-start gap-3 rounded-pui-control border p-4 ${look.ring}`}
        >
          <span className="mt-0.5 shrink-0">
            <SIcon
              type={look.icon}
              tone={look.tone}
              color={look.tone ? undefined : "subdued"}
            />
          </span>
          <SStack gap="small-400">
            <SHeading fontSize="large">
              {testFailed
                ? "Emails are NOT being sent"
                : verdictHeadline(verdict.state, detail)}
            </SHeading>
            {verdict.state !== "inactive" && (
              <SParagraph color="subdued">{senderLine(detail)}</SParagraph>
            )}
            {testFailed && (
              <SParagraph tone="critical">
                The test email just failed — see the test result below for what
                to do.
              </SParagraph>
            )}
            {testPassed && (
              <SParagraph tone="success">
                The test email you just sent went through.
              </SParagraph>
            )}
          </SStack>
        </div>

        {verdict.problems.map((problem, i) => (
          <SStack key={problem.code} gap="base">
            {i > 0 && <SDivider />}
            <SupportMessageView message={problemMessage(problem, detail)} />
          </SStack>
        ))}
      </SStack>
    </SSection>
  );
}
