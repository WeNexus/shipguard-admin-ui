import { useEffect, useState } from "react";
import {
  Page,
  SButton,
  SParagraph,
  SSection,
  Select,
  SkeletonText,
  Toast,
} from "../../components/ui";
import { apiFetch } from "../../lib/api-client";

type SettingsData = {
  showFounderToMerchant: boolean;
  newUserSubscriptionPlan: "Free" | "Monthly" | "Usage";
  offerFounderOnNewInstalls: boolean;
};

const SETTINGS_PATH = "admin/api/global-settings/subscription-config";

const Settings = () => {
  const [data, setData] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setLoadError(false);
    apiFetch<{ data: SettingsData }>(SETTINGS_PATH)
      .then((json) => {
        setData({
          showFounderToMerchant: json.data.showFounderToMerchant,
          newUserSubscriptionPlan: json.data.newUserSubscriptionPlan,
          offerFounderOnNewInstalls:
            json.data.offerFounderOnNewInstalls ?? false,
        });
      })
      .catch(() => {
        setLoadError(true);
        setToastMessage("Something went wrong");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleSave = () => {
    if (!data) return;
    setSaving(true);
    apiFetch<{ status: number; data?: Partial<SettingsData> }>(SETTINGS_PATH, {
      method: "POST",
      body: data,
    })
      .then((json) => {
        if (
          json?.status !== 200 ||
          json.data?.offerFounderOnNewInstalls !==
            data.offerFounderOnNewInstalls
        ) {
          throw new Error("Subscription settings were not saved");
        }
        setToastMessage("Settings saved");
      })
      .catch(() => {
        setToastMessage("Something went wrong");
      })
      .finally(() => {
        setSaving(false);
      });
  };

  return (
    <>
      {/* No sidebar entry: reached from the dashboard's "App subscription settings" card. */}
      <Page
        title="App subscription settings"
        subtitle="Applies to every store"
        back={{ label: "Dashboard", href: "#/" }}
      >
        <SSection heading="Global Settings">
          {loading ? (
            <div className={"grid grid-cols-2 gap-2"} aria-busy="true">
              <div>
                <SkeletonText lines={3} />
              </div>
              <div>
                <SkeletonText lines={3} />
              </div>
            </div>
          ) : loadError || !data ? (
            <SParagraph tone="critical">Failed to load data</SParagraph>
          ) : (
            <>
              <div className={"grid gap-x-2 gap-y-4 sm:grid-cols-2"}>
                <div>
                  <Select
                    label="Show Founder to merchant"
                    options={[
                      { label: "Show", value: "show" },
                      { label: "Hide", value: "hide" },
                    ]}
                    value={data.showFounderToMerchant ? "show" : "hide"}
                    onValueChange={(value) =>
                      setData({
                        ...data,
                        showFounderToMerchant: value === "show",
                      })
                    }
                  />
                </div>

                <div>
                  <Select
                    label="New store plan"
                    helpText="What plan will user see if they install for the first time"
                    options={[
                      { label: "Free", value: "Free" },
                      { label: "Monthly", value: "Monthly" },
                      { label: "Usage", value: "Usage" },
                    ]}
                    value={data.newUserSubscriptionPlan}
                    onValueChange={(value) =>
                      setData({
                        ...data,
                        newUserSubscriptionPlan:
                          value as SettingsData["newUserSubscriptionPlan"],
                      })
                    }
                  />
                </div>
                <div>
                  <Select
                    label="Offer founder plan on new installs"
                    helpText="First-time Monthly and Usage stores can see Founder. Turning this off keeps offers already granted."
                    options={[
                      { label: "On", value: "on" },
                      { label: "Off", value: "off" },
                    ]}
                    value={data.offerFounderOnNewInstalls ? "on" : "off"}
                    disabled={saving}
                    onValueChange={(value) =>
                      setData({
                        ...data,
                        offerFounderOnNewInstalls: value === "on",
                      })
                    }
                  />
                </div>
              </div>

              <div className={"flex justify-end mt-4"}>
                <SButton
                  variant="primary"
                  loading={saving}
                  onClick={handleSave}
                >
                  Save
                </SButton>
              </div>
            </>
          )}
        </SSection>
      </Page>

      {toastMessage && (
        <Toast
          content={toastMessage}
          error={toastMessage !== "Settings saved"}
          onDismiss={() => setToastMessage(null)}
        />
      )}
    </>
  );
};

export default Settings;
