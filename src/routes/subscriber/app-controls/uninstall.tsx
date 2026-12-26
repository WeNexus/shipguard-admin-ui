import { useEffect, useState } from "react";
import {
  Modal,
  SButton,
  SParagraph,
  SStack,
  SText,
  TextField,
} from "../../../components/ui";
import { uninstallStore } from "../../../lib/store-control";
import { ControlRow } from "./control-row";

/** Irreversible, so it requires typing the store domain to confirm. */
const Uninstall = ({
  store,
  loading: storeLoading,
  onSaved,
}: {
  store: any;
  loading: boolean;
  onSaved: () => void;
}) => {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [typedDomain, setTypedDomain] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Set once the uninstall POST succeeds; cleared when a refetch shows the webhook has landed.
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (store.uninstalledAt) setPending(false);
  }, [store.uninstalledAt]);

  const confirm = async () => {
    if (typedDomain.trim() !== store.domain) {
      setError(`Type "${store.domain}" exactly to confirm.`);
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await uninstallStore({ storeId: store.id }, typedDomain.trim());
      // The backend intentionally writes NO local state (D8) — the app/uninstalled webhook applies
      // it moments later. So show a pending state instead of expecting uninstalledAt to be set,
      // and let the parent refetch pick up the real value.
      setPending(true);
      setOpen(false);
      onSaved();
    } catch (err) {
      console.error("Uninstall failed:", err);
      setError("Uninstall failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ControlRow
        label="Uninstall app"
        classicLabel="Uninstall"
        description="Removes ShipGuard from the store. Only the merchant can install it again."
        loading={storeLoading}
        control={
          <SButton
            variant="primary"
            tone="critical"
            onClick={() => {
              setTypedDomain("");
              setError(null);
              setOpen(true);
            }}
            loading={loading}
            disabled={storeLoading || pending || !!store.uninstalledAt}
          >
            {store.uninstalledAt
              ? "Uninstalled"
              : pending
                ? "Uninstalling…"
                : "Uninstall app"}
          </SButton>
        }
      />

      <Modal
        open={open}
        onClose={() => !loading && setOpen(false)}
        title="Uninstall this app"
        primaryAction={{
          content: "Uninstall",
          destructive: true,
          onAction: confirm,
          loading,
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: () => setOpen(false),
            disabled: loading,
          },
        ]}
      >
        <SStack gap="base">
          <SParagraph>
            This uninstalls the app from{" "}
            <SText type="strong" fontWeight="bold">
              {store.domain}
            </SText>{" "}
            on Shopify. It cannot be undone from here — the merchant would have
            to reinstall.
          </SParagraph>
          <TextField
            label={`Type "${store.domain}" to confirm`}
            autoComplete="off"
            value={typedDomain}
            onValueChange={(value) => {
              setTypedDomain(value);
              if (error) setError(null);
            }}
            error={error || undefined}
          />
        </SStack>
      </Modal>
    </>
  );
};

export default Uninstall;
