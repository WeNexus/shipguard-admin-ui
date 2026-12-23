import {
  Modal,
  SParagraph,
  SSpinner,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  SText,
} from "../../../components/ui";
import { useEffect, useState, useMemo } from "react";
import type { UseStateData } from "../hooks/use-state-data";
import type { StateData } from "..";
import { apiFetch } from "../../../lib/api-client";
import { formatDateTime } from "../util";

interface ApiResponse {
  analyticsId: string;
  storeId: string;
  initialBannerReview?: number;
  feedbackMessage?: string;
  activitySummary?: string;
  historyCreatedAt: string | null;
  /** Who saw this visit. All null on rows older than the columns, or for an unidentified viewer. */
  viewerName?: string | null;
  viewerEmail?: string | null;
  viewerRole?: "OWNER" | "STAFF" | null;
}

export function ReviewHistoryModal({
  formState,
}: {
  formState: UseStateData<StateData>;
}) {
  const [data, setData] = useState<ApiResponse[]>([]);
  const [modalLoading, setModalLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const invalidStoreId = !formState.state.storeId;
    if (invalidStoreId) return;

    // Clear the previous store's rows, or opening store B briefly shows store A's history.
    setData([]);
    setLoadError(null);

    // Mode A — history for one store. `storeId` here is Store.id (a cuid), which is what the
    // list rows carry; note "storeId" means a DOMAIN elsewhere in this UI (see the subscriber page).
    apiFetch("admin/api/review", {
      query: { store_id: formState.state.storeId },
    })
      .then((res) => {
        // An empty array is a valid answer (store with no activity), not an error.
        setData(res?.data ?? []);
      })
      .catch((err) => {
        // Without this the promise rejected silently and `modalLoading` stayed true forever —
        // the modal just span.
        console.error("Failed to load review history:", err);
        setLoadError("Could not load this store's review history.");
      })
      .finally(() => {
        setTimeout(() => setModalLoading(false), 500);
      });
  }, [formState.state.showModal, formState.state.storeId]);

  return (
    <Modal
      title="Store Review Activity Detail"
      open={formState.state.showModal}
      onClose={() => {
        /** reset the modal loading which prepares for next data load animation */
        setModalLoading(true);
        // Straight away, not on a timer: the kit Modal re-shows itself if `open` is still true.
        formState.addChange({ showModal: false });
      }}
      size="large"
    >
      {/* Fixed height, so the modal does not change size between the spinner and the table.
          Focusable, so the keyboard can scroll it. */}
      <div tabIndex={0} className="h-[300px] overflow-y-auto">
        {modalLoading ? (
          <div className="flex h-full items-center justify-center">
            <SSpinner accessibilityLabel="Loading" size="large" />
          </div>
        ) : loadError ? (
          <p className="py-4 text-center text-pui-text-critical">{loadError}</p>
        ) : (
          <HistoryTable data={data} />
        )}
      </div>
    </Modal>
  );
}

const HistoryTable = ({ data }: { data: ApiResponse[] }) => {
  const row = useMemo(() => {
    return data.map((eachData) => {
      return {
        date: eachData.historyCreatedAt,
        activitySummary: eachData.activitySummary || "Not available",
        initialBannerReview: eachData.initialBannerReview || "Not Given",
        viewer: formatViewer(
          eachData.viewerName,
          eachData.viewerEmail,
          eachData.viewerRole,
        ),
        // The prompt is owner-only, so a staff viewer means the gate leaked: make it stand out.
        viewerIsStaff: eachData.viewerRole === "STAFF",
      };
    });
  }, [data]);

  const rowMarkup = useMemo(() => {
    return row.map((eachRow, index) => (
      <STableRow key={index}>
        <STableCell>
          <SText fontWeight="bold">{formatDateTime(eachRow.date)}</SText>
        </STableCell>

        <STableCell>
          <SText fontWeight="bold">{eachRow.initialBannerReview}</SText>
        </STableCell>

        <STableCell>
          {eachRow.viewer && (
            // Not SText: its critical tone is too dark to stand out.
            <b
              className={eachRow.viewerIsStaff ? "text-pui-text-critical" : ""}
            >
              [{eachRow.viewer}]{" "}
            </b>
          )}
          {eachRow.activitySummary}
        </STableCell>
      </STableRow>
    ));
  }, [data]);

  if (row.length === 0) {
    return (
      <div className="py-4 text-center">
        <SParagraph>No orders found</SParagraph>
      </div>
    );
  }

  return (
    <STable>
      <STableHeaderRow>
        <STableHeader listSlot="primary">Time</STableHeader>
        <STableHeader>Initial Banner Review</STableHeader>
        <STableHeader>Feedback Message</STableHeader>
      </STableHeaderRow>
      <STableBody>{rowMarkup}</STableBody>
    </STable>
  );
};

/**
 * "Jane Doe <jane@shop.com> (owner)", dropping whichever part is missing. Null when there is
 * nothing to show — rows written before the viewer columns existed — so those rows render the
 * message alone.
 */
function formatViewer(
  name: string | null | undefined,
  email: string | null | undefined,
  role: ApiResponse["viewerRole"],
): string | null {
  if (!name && !email && !role) return null;
  const who = name && email ? `${name} <${email}>` : name || email || "Unknown";
  const roleLabel =
    role === "STAFF" ? "staff" : role === "OWNER" ? "owner" : null;
  return roleLabel ? `${who} (${roleLabel})` : who;
}
