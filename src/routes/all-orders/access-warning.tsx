import { Banner, InlineStack, Spinner, Text } from "@shopify/polaris";
import { storeLabel } from "./labels";
import type { PickerStore } from "./type";
import type { Access } from "./use-access-check";

const MAX_NAMED = 5;

interface Props {
  access: Access;
  stores: PickerStore[];
  /** How many stores the import is for. */
  total: number;
}

/** Says in the start dialog which stores will not get all of their orders. */
export default function AccessWarning({ access, stores, total }: Props) {
  if (access === "checking")
    return (
      <InlineStack gap="200" blockAlign="center">
        <Spinner size="small" accessibilityLabel="Checking order access" />
        <Text as="p" tone="subdued">
          Asking Shopify which orders we can read…
        </Text>
      </InlineStack>
    );
  if (access === "too-many")
    return (
      <Banner tone="info">
        <p>
          Too many stores to check one by one. Stores without access to all
          orders only get the last 60 days.
        </p>
      </Banner>
    );

  const { limited, unknown } = access;
  const names = limited
    .slice(0, MAX_NAMED)
    .map((id) => storeLabel(stores.find((s) => s.id === id)))
    .join(", ");
  const more = limited.length - MAX_NAMED;
  return (
    <>
      {limited.length > 0 && (
        <Banner
          tone="warning"
          title={
            total === 1
              ? "This store can only import the last 60 days of orders, not all"
              : `${limited.length} of ${total} stores can only import the last 60 days of orders, not all`
          }
        >
          <p>
            {total > 1 && `${names}${more > 0 ? ` and ${more} more` : ""}. `}
            Access to all orders (read_all_orders) has not been granted. Do you
            want to continue?
          </p>
        </Banner>
      )}
      {unknown.length > 0 && (
        <Banner tone="info">
          <p>
            {total === 1
              ? "We couldn’t check this store’s access with Shopify. It may only get the last 60 days."
              : `We couldn’t check the access of ${unknown.length} of ${total} stores. They may only get the last 60 days.`}
          </p>
        </Banner>
      )}
    </>
  );
}
