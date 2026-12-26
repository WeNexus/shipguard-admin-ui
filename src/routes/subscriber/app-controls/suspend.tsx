import {
  Modal,
  SButton,
  SParagraph,
  SStack,
  SText,
  TextField,
} from "../../../components/ui";
import { useContext, useEffect, useState } from "react";
import { DEFAULT_SUSPEND_REASON } from "../../../config";
import { blockStore, unblockStore } from "../../../lib/store-control";
import { ControlRow } from "./control-row";
import ControlSwitch, { ClassicLook } from "./control-switch";

const Suspend = ({
  store,
  loading,
  setReFetch,
}: {
  store: any;
  loading: boolean;
  setReFetch: any;
}) => {
  const classic = useContext(ClassicLook);
  const [suspendLoading, setSuspendLoading] = useState(false);
  // LOCAL UI STATE (so we don't depend only on props)
  const [localAppStatus, setLocalAppStatus] = useState<string | undefined>(
    store?.appStatus,
  );
  const [showSuspendReason, setShowSuspendReason] = useState(false);
  const [suspendModalReason, setSuspendModalReason] = useState(
    DEFAULT_SUSPEND_REASON,
  );
  const [suspendModalError, setSuspendModalError] = useState<string | null>(
    null,
  );
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editSuspendReasonText, setEditSuspendReasonText] = useState("");
  const [editSuspendReasonError, setEditSuspendReasonError] = useState<
    string | null
  >(null);
  const [editSuspendReasonLoading, setEditSuspendReasonLoading] =
    useState(false);
  const [editSuspendReasonModalOpen, setEditSuspendReasonModalOpen] =
    useState(false);

  const [suspendReasonDisplay, setSuspendReasonDisplay] = useState(
    store?.suspendReason ??
      "Your account has been temporarily suspended due to a Shopify policy violation.\n" +
        "If you believe this is a mistake, please contact our support team.",
  );

  const isBlocked = localAppStatus === "BLOCKED";

  // keep local state in sync when parent `store` changes (e.g. after reload or parent refetch)
  useEffect(() => {
    setSuspendLoading(false);
    setLocalAppStatus(store?.appStatus);
    setSuspendReasonDisplay(store?.suspendReason ?? "");
  }, [
    store?.id,
    store?.appStatus,
    store?.development,
    store,
    store?.suspendReason,
    store?.appReview,
  ]);

  // SUSPEND SWITCH CLICK
  const handleSuspendToggle = () => {
    if (!store) return;

    if (isBlocked) {
      // Already blocked -> unsuspend directly
      setActionError(null);
      setSuspendLoading(true);
      unblockStore({ storeId: store.id })
        .then(() => {
          setLocalAppStatus("READY");
          setSuspendReasonDisplay("");
          setReFetch((prev: boolean) => !prev);
        })
        .catch((err) => {
          console.error("Failed to lift suspension:", err);
          setActionError("Could not lift the suspension. Please try again.");
        })
        .finally(() => setSuspendLoading(false));
    } else {
      // Not blocked yet -> open modal to collect reason
      setSuspendModalReason(DEFAULT_SUSPEND_REASON);
      setSuspendModalError(null);
      setSuspendModalOpen(true);
    }
  };

  const handleOpenEditSuspendReason = () => {
    setEditSuspendReasonText(suspendReasonDisplay);
    setEditSuspendReasonError(null);
    setEditSuspendReasonModalOpen(true);
  };

  const handleCloseSuspendModal = () => {
    if (suspendLoading) return; // prevent closing while request in-flight
    setSuspendModalOpen(false);
  };

  // CONFIRM SUSPEND FROM MODAL
  const handleConfirmSuspend = async () => {
    if (!store) return;

    if (!suspendModalReason.trim()) {
      setSuspendModalError("Please enter a reason for suspending this store.");
      return;
    }

    setSuspendModalError(null);
    setSuspendLoading(true);
    try {
      await blockStore({ storeId: store.id }, suspendModalReason.trim());
      setLocalAppStatus("BLOCKED");
      setSuspendReasonDisplay(suspendModalReason.trim());
      setSuspendModalOpen(false);
      setReFetch((prev: boolean) => !prev);
    } catch (err) {
      console.error("Failed to suspend store:", err);
      setSuspendModalError("Could not suspend this store. Please try again.");
    } finally {
      setSuspendLoading(false);
    }
  };

  const handleCloseEditSuspendReason = () => {
    if (editSuspendReasonLoading) return;
    setEditSuspendReasonModalOpen(false);
  };

  const handleConfirmEditSuspendReason = async () => {
    if (!store) return;

    if (!editSuspendReasonText.trim()) {
      setEditSuspendReasonError(
        "Please enter a reason for suspending this store.",
      );
      return;
    }

    setEditSuspendReasonError(null);
    setEditSuspendReasonLoading(true);
    try {
      // Re-issues `block` with the new reason — the store is already BLOCKED, so this is an
      // idempotent reason update (upsert on BlockedShop), matching the old behaviour.
      await blockStore({ storeId: store.id }, editSuspendReasonText.trim());
      setSuspendReasonDisplay(editSuspendReasonText.trim());
      setEditSuspendReasonModalOpen(false);
      setReFetch((prev: boolean) => !prev);
    } catch (err) {
      console.error("Failed to update suspension reason:", err);
      setEditSuspendReasonError(
        "Could not update the reason. Please try again.",
      );
    } finally {
      setEditSuspendReasonLoading(false);
    }
  };

  return (
    <div>
      <ControlRow
        label="Suspend store"
        classicLabel="Suspend"
        description={
          isBlocked
            ? "This store is suspended. The merchant sees your reason and can't use the app."
            : "Stops the merchant from using the app and shows them your reason. You can undo this."
        }
        error={actionError}
        loading={loading}
        control={
          classic ? (
            <ControlSwitch
              on={isBlocked}
              onToggle={handleSuspendToggle}
              busy={suspendLoading || loading}
              label="Suspend"
            />
          ) : (
            <SButton
              disabled={loading}
              tone={isBlocked ? undefined : "critical"}
              onClick={handleSuspendToggle}
              loading={suspendLoading}
            >
              {isBlocked ? "Lift suspension" : "Suspend store"}
            </SButton>
          )
        }
      />

      {isBlocked && suspendReasonDisplay && (
        <div className="mt-2 flex flex-wrap gap-2">
          <SButton icon="info" onClick={() => setShowSuspendReason(true)}>
            View Suspension Reason
          </SButton>
          <SButton icon="edit" onClick={handleOpenEditSuspendReason}>
            Edit
          </SButton>
        </div>
      )}

      {/* Suspend modal */}
      <Modal
        open={suspendModalOpen}
        onClose={handleCloseSuspendModal}
        title="Suspend this store"
        primaryAction={{
          content: "Suspend",
          destructive: true,
          onAction: handleConfirmSuspend,
          loading: suspendLoading,
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: handleCloseSuspendModal,
            disabled: suspendLoading,
          },
        ]}
      >
        <SStack gap="base">
          <SParagraph>
            This will set the app status to{" "}
            <SText type="strong" fontWeight="bold">
              BLOCKED
            </SText>{" "}
            for this store and prevent it from using your app.
          </SParagraph>
          <TextField
            label="Suspend reason (HTML supported)"
            placeholder="Enter suspension reason with HTML/CSS"
            autoComplete="off"
            value={suspendModalReason}
            maxLength={250}
            multiline={3}
            onValueChange={(value) => {
              setSuspendModalReason(value);
              if (suspendModalError) setSuspendModalError(null);
            }}
            error={suspendModalError || undefined}
          />
        </SStack>
      </Modal>

      {/* Suspension Reason Display Modal */}
      <Modal
        open={showSuspendReason}
        onClose={() => setShowSuspendReason(false)}
        title="Suspension Reason"
        primaryAction={{
          content: "Close",
          onAction: () => setShowSuspendReason(false),
        }}
      >
        <div
          className="font-pui text-[13px] leading-5 tracking-[-0.13px] text-pui-text"
          dangerouslySetInnerHTML={{ __html: suspendReasonDisplay }}
        />
      </Modal>

      {/* Edit Suspension Reason Modal */}
      <Modal
        open={editSuspendReasonModalOpen}
        onClose={handleCloseEditSuspendReason}
        title="Edit Suspension Reason"
        primaryAction={{
          content: "Update",
          onAction: handleConfirmEditSuspendReason,
          loading: editSuspendReasonLoading,
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: handleCloseEditSuspendReason,
            disabled: editSuspendReasonLoading,
          },
        ]}
      >
        <SStack gap="base">
          <SParagraph>
            Update the suspension reason for this store. You can use HTML tags
            for formatting.
          </SParagraph>
          <TextField
            label="Suspension reason (HTML supported)"
            placeholder="Enter the suspension reason with HTML/CSS"
            autoComplete="off"
            value={editSuspendReasonText}
            maxLength={250}
            multiline={3}
            onValueChange={(value) => {
              setEditSuspendReasonText(value);
              if (editSuspendReasonError) setEditSuspendReasonError(null);
            }}
            error={editSuspendReasonError || undefined}
          />
        </SStack>
      </Modal>
    </div>
  );
};

export default Suspend;
