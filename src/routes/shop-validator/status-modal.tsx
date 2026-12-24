import {
  Banner,
  BlockStack,
  Modal,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { useState } from "react";
import { apiFetch } from "../../lib/api-client";
import {
  errorText,
  formatDateTime,
  isGone,
  STATUS,
  STATUS_OPTIONS,
} from "./labels";
import type {
  AppStatus,
  InstallationCheckResult,
  SetShopStatusResult,
  ShopDetail,
} from "./type";

interface Props {
  shop: ShopDetail;
  /** The Partner API answer, when it was asked for on this visit. */
  installation: InstallationCheckResult | null;
  onClose: () => void;
  onSaved: (result: SetShopStatusResult) => void;
}

/** What saving does beyond changing the column, so nobody is surprised by it. */
function effectOf(status: AppStatus, shop: ShopDetail): string {
  if (status === "UNINSTALLED")
    return "Also deletes the store's sessions, cancels its jobs and backfills, and turns its widgets off. If the app is in fact installed, the merchant has to open it and authorize again.";
  if (status === "BLOCKED")
    return "Suspends the store: sessions are deleted and the merchant can't use or reinstall the app.";
  if (shop.session !== "PRESENT")
    return "This doesn't restore the missing session. The merchant still has to open the app and authorize again.";
  return "Changes the status and clears the uninstall date.";
}

/** Mounted only while open, so every opening starts from a clean form. */
export default function StatusModal({
  shop,
  installation,
  onClose,
  onSaved,
}: Props) {
  const [status, setStatus] = useState<AppStatus>(
    installation?.result === "UNINSTALLED" ? "UNINSTALLED" : shop.appStatus,
  );
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const partnerDate =
    status === "UNINSTALLED" && installation?.result === "UNINSTALLED"
      ? installation.occurredAt
      : null;
  const contradicts =
    (installation?.result === "INSTALLED" && status === "UNINSTALLED") ||
    (installation?.result === "UNINSTALLED" && !isGone(status));
  // Saving UNINSTALLED again is allowed: it reruns a cleanup that failed.
  const unchanged = status === shop.appStatus && status !== "UNINSTALLED";

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      onSaved(
        await apiFetch<SetShopStatusResult>(
          `admin/shop-validator/${shop.id}/status`,
          {
            method: "POST",
            body: {
              status,
              ...(partnerDate && { uninstalledAt: partnerDate }),
              ...(status === "BLOCKED" && reason.trim() && { reason }),
            },
          },
        ),
      );
    } catch (e: unknown) {
      setError(errorText(e));
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={saving ? () => undefined : onClose}
      title={`Change status of ${shop.domain}`}
      primaryAction={{
        content: `Set to ${STATUS[status].label}`,
        destructive: isGone(status),
        disabled: unchanged,
        loading: saving,
        onAction: () => void save(),
      }}
      secondaryActions={[
        { content: "Cancel", onAction: onClose, disabled: saving },
      ]}
    >
      <Modal.Section>
        <BlockStack gap="400">
          <Select
            label="Status"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(value) => setStatus(value as AppStatus)}
            disabled={saving}
            helpText={`Now: ${STATUS[shop.appStatus].label}`}
          />
          {status === "BLOCKED" && (
            <TextField
              label="Reason (the merchant sees this)"
              value={reason}
              onChange={setReason}
              maxLength={250}
              showCharacterCount
              multiline={2}
              disabled={saving}
              autoComplete="off"
            />
          )}
          {!unchanged && <Text as="p">{effectOf(status, shop)}</Text>}
          {partnerDate && (
            <Text as="p" tone="subdued">
              Uninstall date to save: {formatDateTime(partnerDate)} (from
              Shopify)
            </Text>
          )}
          {shop.appStatus === "BLOCKED" && status !== "BLOCKED" && (
            <Banner tone="warning">
              This lifts the suspension, so the merchant can install the app
              again.
            </Banner>
          )}
          {contradicts && (
            <Banner tone="warning">
              This contradicts Shopify, which says the app is{" "}
              {installation?.result === "INSTALLED"
                ? "installed"
                : "uninstalled"}
              .
            </Banner>
          )}
          {error && <Banner tone="critical">{error}</Banner>}
        </BlockStack>
      </Modal.Section>
    </Modal>
  );
}
