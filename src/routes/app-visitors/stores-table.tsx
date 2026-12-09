import {
  BlockStack,
  Button,
  EmptyState,
  IndexTable,
  InlineStack,
  Text,
} from "@shopify/polaris";
import type { IndexTableProps } from "@shopify/polaris";
import { useNavigate } from "react-router";
import { RelativeTime, RoleBadge, StatusBadge, TeamBadge } from "./badges";
import { fullName } from "./helpers";
import type { StoresList } from "./type";

interface Props {
  data: StoresList | null;
  loading: boolean;
  page: number;
  onPage: (page: number) => void;
}

const HEADINGS: IndexTableProps["headings"] = [
  { title: "Store" },
  { title: "Status" },
  { title: "Last visitor" },
  { title: "Email" },
  { title: "Role" },
  { title: "Users" },
  { title: "Visits" },
  { title: "Last seen" },
  { title: "" },
];

/** One row per store, headed by whoever opened the app there most recently. */
export default function StoresTable({ data, loading, page, onPage }: Props) {
  const navigate = useNavigate();
  const stores = data?.stores ?? [];
  const pagination = data?.pagination;

  return (
    <IndexTable
      resourceName={{ singular: "store", plural: "stores" }}
      itemCount={stores.length}
      headings={HEADINGS}
      selectable={false}
      loading={loading}
      emptyState={
        <EmptyState heading="No stores match" image="">
          <p>Try clearing the search or filters.</p>
        </EmptyState>
      }
      pagination={{
        hasPrevious: pagination?.hasPrevPage,
        hasNext: pagination?.hasNextPage,
        label: pagination
          ? `${page} / ${Math.max(1, pagination.totalPages)}`
          : "",
        onPrevious: () => onPage(page - 1),
        onNext: () => onPage(page + 1),
      }}
    >
      {stores.map((store, index) => (
        <IndexTable.Row id={store.storeId} key={store.storeId} position={index}>
          <IndexTable.Cell>
            <BlockStack gap="050">
              <span className="font-mono text-xs">{store.domain}</span>
              {store.name && (
                <Text as="span" variant="bodySm" tone="subdued">
                  {store.name}
                </Text>
              )}
            </BlockStack>
          </IndexTable.Cell>
          <IndexTable.Cell>
            <StatusBadge status={store.appStatus} />
          </IndexTable.Cell>
          <IndexTable.Cell>
            <InlineStack gap="200" blockAlign="center" wrap={false}>
              <span>{fullName(store.lastVisitor)}</span>
              <TeamBadge email={store.lastVisitor.email} />
            </InlineStack>
          </IndexTable.Cell>
          <IndexTable.Cell>
            <span className="break-all">{store.lastVisitor.email ?? "—"}</span>
          </IndexTable.Cell>
          <IndexTable.Cell>
            <RoleBadge flags={store.lastVisitor} />
          </IndexTable.Cell>
          <IndexTable.Cell>{store.userCount}</IndexTable.Cell>
          <IndexTable.Cell>{store.visitCount}</IndexTable.Cell>
          <IndexTable.Cell>
            <RelativeTime iso={store.lastSeenAt} />
          </IndexTable.Cell>
          <IndexTable.Cell>
            <Button
              size="slim"
              onClick={() =>
                navigate(
                  `/app-visitors/store/${encodeURIComponent(store.domain)}`,
                )
              }
            >
              Details
            </Button>
          </IndexTable.Cell>
        </IndexTable.Row>
      ))}
    </IndexTable>
  );
}
