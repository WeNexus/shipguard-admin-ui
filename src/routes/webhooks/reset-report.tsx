import {
  SBadge,
  SBanner,
  SListItem,
  SParagraph,
  SSection,
  SText,
  SUnorderedList,
} from "../../components/ui";
import type { WebhookResetReport } from "./type";
import { transportLabel } from "./type";

interface ResetReportProps {
  report: WebhookResetReport;
}

/**
 * The outcome of a run.
 *
 * Its one job is that a partial failure must not look like a success. A reset half-applies in ways a
 * single status cannot express — subscriptions that refused to delete, topics that did not come back —
 * so every one of those gets a critical banner of its own rather than a line buried under a tick.
 */
export default function ResetReport({ report }: ResetReportProps) {
  if (report.refused) {
    return (
      <SBanner tone="critical" heading="Nothing was changed">
        <SParagraph>{report.refused}</SParagraph>
      </SBanner>
    );
  }

  if (report.error) {
    return (
      <SBanner tone="critical" heading="The store could not be reached">
        <SParagraph>{report.error}</SParagraph>
      </SBanner>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SBanner
        tone={report.ok ? "success" : "critical"}
        heading={
          report.ok
            ? `Re-registered on ${transportLabel(report.transport)}`
            : "Completed with problems — read below"
        }
      >
        <SParagraph>
          Deleted {report.deleted.length}, now registered {report.after.length}.
        </SParagraph>
      </SBanner>

      {report.deleteFailures.length > 0 && (
        <SBanner
          tone="critical"
          heading="Some subscriptions could not be deleted"
        >
          <SUnorderedList>
            {report.deleteFailures.map((failure) => (
              <SListItem key={failure.id}>
                <span className="font-mono text-xs">{failure.topic}</span> —{" "}
                {failure.error}
              </SListItem>
            ))}
          </SUnorderedList>
        </SBanner>
      )}

      {report.missing.length > 0 && (
        <SBanner tone="critical" heading="Topics that did not come back">
          {/* Derived by re-reading Shopify after the run, so this is what is actually registered —
              not what the mutations claimed. A topic here has no subscription at all right now. */}
          <SParagraph>
            These were expected after the reset but are absent from the store.
            Re-run, or check the server logs for the registration pass.
          </SParagraph>
          <SUnorderedList>
            {report.missing.map((topic) => (
              <SListItem key={topic}>
                <span className="font-mono text-xs">{topic}</span>
              </SListItem>
            ))}
          </SUnorderedList>
        </SBanner>
      )}

      {report.skipped.length > 0 && (
        <SSection heading="Deliberately not re-registered">
          <div className="flex flex-col gap-2">
            {report.skipped.map((skip) => (
              <div key={skip.topic} className="flex items-start gap-2">
                <SBadge>{skip.topic}</SBadge>
                <SText color="subdued" fontSize="small">
                  {skip.reason}
                </SText>
              </div>
            ))}
          </div>
        </SSection>
      )}

      {report.deleted.length > 0 && (
        <SSection heading="Deleted">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-pui-text">
              <tbody>
                {report.deleted.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-pui-border-subdued"
                  >
                    <td className="py-1 pr-4 font-mono">{row.topic}</td>
                    <td className="py-1 break-all font-mono text-pui-text-subdued">
                      {row.destination || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SSection>
      )}
    </div>
  );
}
