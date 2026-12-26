import { useContext, useEffect, useState } from "react";
import {
  ChoiceList,
  SButton,
  SDivider,
  SParagraph,
  Select,
} from "../../../components/ui";
import { apiFetch } from "../../../lib/api-client";
import { ClassicLook } from "./control-switch";
import Pending from "./pending";

type StoreSubscriptionType = "Free" | "Monthly" | "Usage" | "PayAsYouGoOnly";

type SubscriptionState = {
  /** The STORED per-store flag — not effective eligibility. See globalShowFounder. */
  eligibleForFounder: boolean;
  storeSubscriptionType: StoreSubscriptionType;
  /**
   * True when the global "Show Founder to merchant" setting is on, in which case every store sees the
   * Founder plan regardless of the per-store flag. Surfaced so this control can say so, instead of
   * looking like it refuses to save.
   */
  globalShowFounder: boolean;
};

/**
 * Every field and message has its space from the first paint, so nothing moves when the data
 * arrives, when the pricing group changes, or after a save.
 */
const Subscription = ({
  domain,
  setReFetch,
}: {
  /** From the URL, so this loads alongside the store instead of after it. */
  domain?: string;
  setReFetch?: any;
}) => {
  const classic = useContext(ClassicLook);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [state, setState] = useState<SubscriptionState>({
    eligibleForFounder: false,
    storeSubscriptionType: "Free",
    globalShowFounder: false,
  });
  const [saved, setSaved] = useState(false);

  /* load initial data */
  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        setLoading(true);
        setLoadError(null);
        const json = await apiFetch("admin/subscribers/subscription", {
          query: { shop: domain },
          signal: controller.signal,
        });

        // The old contract puts a statusCode in the BODY; a real HTTP status may accompany it.
        const apiStatus = json?.statusCode;
        const apiOk =
          apiStatus === undefined ? true : apiStatus >= 200 && apiStatus < 300;

        if (!apiOk || !json?.data) {
          console.error("Failed to load subscription:", json);
          setLoadError(json?.message ?? "Failed to load data");
          return;
        }

        setState({
          eligibleForFounder: !!json.data.eligibleForFounder,
          storeSubscriptionType:
            (json.data.storeSubscriptionType as StoreSubscriptionType) ??
            "Free",
          globalShowFounder: !!json.data.globalShowFounder,
        });
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          console.error("Failed to load subscription:", err);
          setLoadError("Failed to load data");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [domain]);

  const handlePricingGroupChange = (value: "Free" | "Paid") => {
    if (value === "Free") {
      setState((s) => ({ ...s, storeSubscriptionType: "Free" }));
    } else {
      setState((s) => ({ ...s, storeSubscriptionType: "Monthly" }));
    }
  };

  const handlePaidPlanChange = (value: string) => {
    setState((s) => ({
      ...s,
      storeSubscriptionType: value as StoreSubscriptionType,
    }));
  };

  const handleFounderChange = (value: string) => {
    setState((s) => ({ ...s, eligibleForFounder: value === "show" }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      // `storeId` is deliberately NOT sent: the old API ignored it (deriving the store from
      // ?shop=), and the backend's global ValidationPipe runs `forbidNonWhitelisted: true`, so an
      // undeclared extra property would come back as a confusing 400.
      const json = await apiFetch("admin/subscribers/subscription", {
        method: "POST",
        query: { shop: domain },
        body: {
          eligibleForFounder: state.eligibleForFounder,
          storeSubscriptionType: state.storeSubscriptionType,
        },
      });
      if (json?.statusCode && json.statusCode !== 200) {
        console.error("Failed to save subscription:", json);
        setSaveError("Failed to save. Please try again.");
        return;
      }
      setSaveError(null);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      if (typeof setReFetch === "function") {
        setReFetch((prev: boolean) => !prev);
      }
    } catch (err) {
      console.error("Error saving subscription:", err);
      setSaveError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const isPaid = state.storeSubscriptionType !== "Free";
  // Without data the fields stay empty and disabled: a default here would read as the real plan.
  const noData = loading || !!loadError;
  const emptyText = loading ? "Loading…" : "Not loaded";
  const error = loadError ?? saveError;

  return (
    // In the App Control card: side by side while it spans the card, stacked in its own column.
    <div
      className={
        classic ? "grid @min-[48rem]:grid-cols-2 @min-[72rem]:grid-cols-1" : ""
      }
    >
      <div className={classic ? "@min-[48rem]:pr-6 @min-[72rem]:pr-0" : ""}>
        <div className="mb-2">
          <SParagraph fontWeight="medium">Pricing Group</SParagraph>
        </div>
        <Pending loading={loading}>
          <ChoiceList
            label="Pricing Group"
            labelHidden
            name="pricing-group"
            disabled={noData}
            choices={[
              { label: "Free", value: "Free" },
              { label: "Paid", value: "Paid" },
            ]}
            selected={noData ? [] : [isPaid ? "Paid" : "Free"]}
            onValueChange={([value]) =>
              handlePricingGroupChange(value as "Free" | "Paid")
            }
          />
        </Pending>

        <div className="mt-2">
          <Pending loading={loading} spinner="select">
            <Select
              label="Paid plan"
              labelHidden
              disabled={noData || !isPaid}
              placeholder={noData ? emptyText : "Only for paid stores"}
              options={[
                { label: "Monthly (no usage fee)", value: "Monthly" },
                {
                  label: "Usage (Monthly with usage fee)",
                  value: "Usage",
                },
                {
                  label: "Pas As You Go Only",
                  value: "PayAsYouGoOnly",
                },
              ]}
              value={!noData && isPaid ? state.storeSubscriptionType : ""}
              onValueChange={handlePaidPlanChange}
            />
          </Pending>
        </div>
      </div>
      <div
        className={
          classic
            ? "border-pui-border @min-[48rem]:border-l @min-[48rem]:pl-6 @min-[72rem]:border-l-0 @min-[72rem]:pl-0"
            : ""
        }
      >
        <div
          className={`my-3 ${classic ? "@min-[48rem]:hidden @min-[72rem]:block" : ""}`}
        >
          <SDivider />
        </div>

        <div className="mb-2">
          <SParagraph fontWeight="medium">Show Founder</SParagraph>
        </div>
        <Pending loading={loading} spinner="select">
          <Select
            label="Show Founder"
            labelHidden
            disabled={noData}
            placeholder={emptyText}
            options={[
              { label: "Show", value: "show" },
              { label: "Hide", value: "hide" },
            ]}
            value={noData ? "" : state.eligibleForFounder ? "show" : "hide"}
            onValueChange={handleFounderChange}
          />
        </Pending>

        {/* Without this, an admin who sets Hide while the global flag is ON sees the merchant still
          getting the Founder plan and assumes this control is broken. The value above is the STORED
          per-store flag; effective eligibility is `global OR per-store`. */}
        <div className="mt-1">
          {!noData && state.globalShowFounder ? (
            <SParagraph tone="caution">
              No effect now: Settings shows Founder to every store.
            </SParagraph>
          ) : (
            <SParagraph color="subdued">
              Lets this merchant see the Founder plan.
            </SParagraph>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="min-w-0" role="status">
            {error ? (
              <SParagraph tone="critical">{error}</SParagraph>
            ) : (
              saved && <SParagraph tone="success">Saved.</SParagraph>
            )}
          </div>
          <Pending loading={loading}>
            <SButton
              variant="primary"
              loading={saving}
              disabled={noData}
              onClick={handleSave}
            >
              Save
            </SButton>
          </Pending>
        </div>
      </div>
    </div>
  );
};

export default Subscription;
