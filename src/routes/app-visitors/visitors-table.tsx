import {
  Button,
  EmptyState,
  IndexTable,
  InlineStack,
  Link,
  Text,
} from "@shopify/polaris";
import type { IndexTableProps } from "@shopify/polaris";
import { ChevronDownIcon, ChevronRightIcon } from "@shopify/polaris-icons";
import type { ReactElement } from "react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { RelativeTime, RoleBadge, RoleSummary, TeamBadge } from "./badges";
import { fullName } from "./helpers";
import type { PeopleList } from "./type";

interface Props {
  data: PeopleList | null;
  loading: boolean;
  page: number;
  onPage: (page: number) => void;
}

const HEADINGS: IndexTableProps["headings"] = [
  { title: "" },
  { title: "Name" },
  { title: "Email" },
  { title: "Store" },
  { title: "Role" },
  { title: "Visits" },
  { title: "Last seen" },
  { title: "First seen" },
  { title: "" },
];

/**
 * One row per PERSON (plan 02 D1). Someone on several stores gets a ▸ that opens one child row
 * per store — never the same name twice at top level.
 */
export default function VisitorsTable({ data, loading, page, onPage }: Props) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const storeLink = (shop: string) => (
    <Link
      monochrome
      removeUnderline
      onClick={() => navigate(`/subscribers/${shop}`)}
    >
      <span className="font-mono text-xs">{shop}</span>
    </Link>
  );

  const people = data?.people ?? [];
  let position = 0;
  const rows: ReactElement[] = [];

  for (const person of people) {
    const multi = person.storeCount > 1;
    const open = expanded.has(person.appUserId);

    rows.push(
      <IndexTable.Row
        id={person.appUserId}
        key={person.appUserId}
        position={position++}
      >
        <IndexTable.Cell>
          {multi && (
            <Button
              variant="plain"
              icon={open ? ChevronDownIcon : ChevronRightIcon}
              accessibilityLabel={open ? "Hide stores" : "Show stores"}
              onClick={() => toggle(person.appUserId)}
            />
          )}
        </IndexTable.Cell>
        <IndexTable.Cell>
          <InlineStack gap="200" blockAlign="center" wrap={false}>
            <Text as="span" fontWeight="medium">
              {fullName(person)}
            </Text>
            <TeamBadge email={person.email} />
          </InlineStack>
        </IndexTable.Cell>
        <IndexTable.Cell>
          <span className="break-all">{person.email ?? "—"}</span>
        </IndexTable.Cell>
        <IndexTable.Cell>
          {multi
            ? `${person.storeCount} stores`
            : storeLink(person.stores[0]?.shop ?? "")}
        </IndexTable.Cell>
        <IndexTable.Cell>
          <RoleSummary roles={person.roles} />
        </IndexTable.Cell>
        <IndexTable.Cell>{person.visitCount}</IndexTable.Cell>
        <IndexTable.Cell>
          <RelativeTime iso={person.lastSeenAt} />
        </IndexTable.Cell>
        <IndexTable.Cell>
          <RelativeTime iso={person.firstSeenAt} />
        </IndexTable.Cell>
        <IndexTable.Cell>
          <Button
            size="slim"
            onClick={() => navigate(`/app-visitors/person/${person.appUserId}`)}
          >
            Details
          </Button>
        </IndexTable.Cell>
      </IndexTable.Row>,
    );

    if (!multi || !open) continue;

    for (const store of person.stores) {
      rows.push(
        <IndexTable.Row
          rowType="child"
          id={`${person.appUserId}:${store.appUserId}`}
          key={`${person.appUserId}:${store.appUserId}`}
          position={position++}
        >
          <IndexTable.Cell />
          <IndexTable.Cell />
          <IndexTable.Cell />
          <IndexTable.Cell>{storeLink(store.shop)}</IndexTable.Cell>
          <IndexTable.Cell>
            <RoleBadge flags={store} />
          </IndexTable.Cell>
          <IndexTable.Cell>{store.visitCount}</IndexTable.Cell>
          <IndexTable.Cell>
            <RelativeTime iso={store.lastSeenAt} />
          </IndexTable.Cell>
          <IndexTable.Cell>
            <RelativeTime iso={store.firstSeenAt} />
          </IndexTable.Cell>
          <IndexTable.Cell>
            <Button
              size="slim"
              variant="tertiary"
              onClick={() =>
                navigate(
                  `/app-visitors/person/${store.appUserId}?store=${encodeURIComponent(store.shop)}`,
                )
              }
            >
              Details
            </Button>
          </IndexTable.Cell>
        </IndexTable.Row>,
      );
    }
  }

  const pagination = data?.pagination;

  return (
    <IndexTable
      resourceName={{ singular: "visitor", plural: "visitors" }}
      itemCount={people.length}
      headings={HEADINGS}
      selectable={false}
      loading={loading}
      emptyState={
        <EmptyState heading="No visitors match" image="">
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
      {rows}
    </IndexTable>
  );
}
