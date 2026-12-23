import {
  SBadge,
  SEmptyState,
  SkeletonText,
  SParagraph,
  SSection,
  SText,
} from "../../components/ui";
import type { WebhookSubscriptionView, WebhookTransport } from "./type";
import { transportLabel } from "./type";

interface SubscriptionTableProps {
  subscriptions: WebhookSubscriptionView[];
  transport: WebhookTransport | null;
  loading: boolean;
  /** Set when the store could not be read — shown instead of an empty table. */
  error: string | null;
  title: string;
}

/**
 * What the store has registered right now.
 *
 * A plain table rather than an index table: nothing here is selectable or sortable, and an index
 * table's selection chrome would imply you can act on individual rows. You cannot — the reset is
 * all-or-nothing by design.
 */
export default function SubscriptionTable({
  subscriptions,
  transport,
  loading,
  error,
  title,
}: SubscriptionTableProps) {
  if (loading) {
    return (
      <SSection heading={title}>
        <div aria-busy="true">
          <SkeletonText lines={5} />
        </div>
      </SSection>
    );
  }

  if (error) {
    return (
      <SSection heading={title}>
        {/* Not SParagraph: its critical tone is close to black. */}
        <p className="text-pui-text-critical">{error}</p>
      </SSection>
    );
  }

  if (subscriptions.length === 0) {
    return (
      <SSection>
        <SEmptyState heading="No webhook subscriptions">
          {/* Not an error state: a store with nothing registered is exactly what this screen fixes,
              so the action stays available rather than being disabled behind a warning. */}
          <SParagraph slot="subheading">
            This store has no webhook subscriptions registered for the app.
            Re-registering will create them.
          </SParagraph>
        </SEmptyState>
      </SSection>
    );
  }

  return (
    <SSection heading={title}>
      <SText color="subdued" fontSize="small">
        {subscriptions.length} registered
        {transport ? ` · app is on ${transportLabel(transport)}` : ""}
      </SText>

      <div className="mt-1 overflow-x-auto">
        <table className="w-full text-left text-xs text-pui-text">
          <thead className="border-b border-pui-border text-pui-text-subdued">
            <tr>
              <th className="py-2 pr-4 font-medium">Topic</th>
              <th className="py-2 pr-4 font-medium">Delivery</th>
              <th className="py-2 pr-4 font-medium">Destination</th>
              <th className="py-2 pr-4 font-medium">Filter</th>
              <th className="py-2 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.map((subscription) => (
              <tr
                key={subscription.id}
                className="border-b border-pui-border-subdued align-top"
              >
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono">{subscription.topic}</span>
                    {subscription.isCompliance && (
                      <SBadge tone="info">Protected</SBadge>
                    )}
                  </div>
                </td>
                <td className="py-2 pr-4">
                  {/* The signal the screen exists for: a row whose delivery method no longer matches
                      the active transport is one nothing on our side is listening to. */}
                  <SBadge
                    tone={
                      subscription.matchesActiveTransport
                        ? "success"
                        : "warning"
                    }
                  >
                    {subscription.kind}
                  </SBadge>
                </td>
                <td className="py-2 pr-4 break-all font-mono text-pui-text-subdued">
                  {subscription.destination || "—"}
                </td>
                <td className="py-2 pr-4 font-mono text-pui-text-subdued">
                  {subscription.filter || "—"}
                </td>
                <td className="py-2 text-pui-text-subdued">
                  {subscription.createdAt
                    ? new Date(subscription.createdAt).toLocaleDateString()
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SSection>
  );
}
