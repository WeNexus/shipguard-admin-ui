import { Modal, IndexTable, Text, Box, BlockStack } from "@shopify/polaris";
import { useEffect, useState, useMemo } from "react";
import type { UseStateData } from "../hooks/use-state-data";
import type { StateData } from "..";
import { apiFetch } from "../../../lib/api-client";
import { formatDateTime } from "../util";
import { Scrollable } from "@shopify/polaris";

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
    <>
      <Modal
        title={"Store Review Activity Detail"}
        open={formState.state.showModal}
        onClose={() => {
          /** reset the modal loading which prepares for next data load animation */
          setModalLoading(true);

          setTimeout(() => {
            formState.addChange({ showModal: false });
          }, 100);
        }}
        loading={modalLoading}
        size="large"
      >
        {/**
         * Modal has adjustable height. Due to this, index table was rendering in a absurd way.
         * Index table was rendering double **table-heading** which should be just one.
         * In order to fix this issue, we had to use Scrollable component
         * which fix the douber heading rendering issue caused by CSS & adjustable height
         *
         */}
        <Scrollable style={{ height: "300px" }}>
          {loadError ? (
            <Box paddingBlock="400">
              <Text as="p" tone="critical" alignment="center">
                {loadError}
              </Text>
            </Box>
          ) : (
            <IndexTableComponent data={data} />
          )}
        </Scrollable>
      </Modal>
    </>
  );
}

const IndexTableComponent = ({ data }: { data: ApiResponse[] }) => {
  const resourceName = {
    singular: "order",
    plural: "orders",
  };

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
      <IndexTable.Row
        id={`activity_summary_${index}`}
        key={index}
        position={index}
      >
        <IndexTable.Cell>
          <Text fontWeight="bold" as="span" alignment="center">
            {formatDateTime(eachRow.date)}
          </Text>
        </IndexTable.Cell>

        <IndexTable.Cell>
          <Text fontWeight="bold" as="span" alignment="center">
            {eachRow.initialBannerReview}
          </Text>
        </IndexTable.Cell>

        <IndexTable.Cell>
          <Text as="span" alignment="start" numeric>
            {eachRow.viewer && (
              <Text
                as="span"
                fontWeight="bold"
                tone={eachRow.viewerIsStaff ? "critical" : undefined}
              >
                [{eachRow.viewer}]{" "}
              </Text>
            )}
            {eachRow.activitySummary}
          </Text>
        </IndexTable.Cell>
      </IndexTable.Row>
    ));
  }, [data]);

  return (
    <Box paddingBlockEnd="400">
      <BlockStack gap="200">
        <IndexTable
          resourceName={resourceName}
          itemCount={row.length}
          selectable={false}
          headings={[
            { title: "Time", alignment: "center" },
            { title: "Initial Banner Review", alignment: "center" },
            { title: "Feedback Message", alignment: "start" },
          ]}
        >
          {rowMarkup}
        </IndexTable>
      </BlockStack>
    </Box>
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
