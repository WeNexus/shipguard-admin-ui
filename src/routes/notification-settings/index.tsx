import { useNavigate } from "react-router";
import ActionCard from "../../components/common/action-card";
import { Page, SStack } from "../../components/ui";

const ACTIONS = [
  {
    to: "/notification-settings/problems",
    icon: "email",
    label: "Find stores with email problems",
    hint: "Every store whose emails aren't going out, or need a check.",
  },
  {
    to: "/notification-settings/store",
    icon: "store",
    label: "Check one store",
    hint: "Are one store's emails working? What should the merchant do?",
  },
  {
    to: "/notification-settings/stats",
    icon: "chart-vertical",
    label: "Email setup overview",
    hint: "How many stores are working, not working, or need a check.",
  },
] as const;

/** Support's entry to "are merchants' emails working?". Reached from the dashboard; no sidebar entry. */
export default function NotificationSettings() {
  const navigate = useNavigate();

  return (
    <Page
      title="Notification settings"
      subtitle="Check whether merchants' emails are being sent"
      back={{ label: "Dashboard", href: "#/" }}
    >
      <SStack gap="small">
        {ACTIONS.map((action) => (
          <ActionCard
            key={action.to}
            icon={action.icon}
            hint={action.hint}
            label={action.label}
            onClick={() => navigate(action.to)}
          />
        ))}
      </SStack>
    </Page>
  );
}
