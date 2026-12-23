import {
  IndexFilters,
  Pagination,
  SBadge,
  SEmptyState,
  SLink,
  SParagraph,
  SSection,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  type TabItem,
} from "../../components/ui";
import { useEffect, useMemo, useState } from "react";
import useDebounce from "../../hooks/debounce";
import { apiFetch } from "../../lib/api-client";
import { TooltipCustom } from "./tooltip.tsx";

const ActivityLogs = () => {
  const [data, setData] = useState<Record<any, any>[]>([]);
  const [pagination, setPagination] = useState<any>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [filterItems, setFilterItems] = useState<any>("");
  const [selected, setSelected] = useState(0);
  const [page, setPage] = useState<number>(1);
  const [queryValue, setQueryValue] = useState("");
  const searchTerm = useDebounce(queryValue, 500);
  const [itemStrings] = useState([
    "All",
    "INFO",
    "ERROR",
    "BACK END",
    "FRONT END",
  ]);

  const tabs: TabItem[] = itemStrings.map((item) => ({ content: item }));

  const POLL_INTERVAL = 1000 * 60; // 60 seconds

  useEffect(() => {
    let intervalId = null;
    const abortController = new AbortController();

    const fetchData = () => {
      apiFetch("admin/api/logs", {
        query: { page, limit: 50, filterItems, searchTerm },
        signal: abortController.signal,
        // This runs on a 60s timer, so a token expiry must not navigate away from whatever the admin
        // is doing. The 401 still clears auth; the next click redirects.
        background: true,
      })
        .then((res) => {
          setData(res.widgetLog);
          setPagination(res.pagination);
          setLoading(false);
        })
        .catch((err) => {
          if (err.name !== "AbortError") {
            console.error(err);
          }
          setData([]);
          setPagination({});
          setLoading(false);
        });
    };

    // Not inside fetchData: the timed refresh swaps rows in quietly, or the table would flash its
    // loading state every minute while someone is reading it.
    setLoading(true);
    fetchData(); // Initial fetch
    intervalId = setInterval(fetchData, POLL_INTERVAL);

    return () => {
      abortController.abort();
      if (intervalId) clearInterval(intervalId);
    };
  }, [page, filterItems, searchTerm]);

  useEffect(() => {
    setPage(1);
  }, [filterItems, searchTerm]);

  const rowMarkup = useMemo(
    () =>
      data?.map(({ id, type, logFrom, message, createdAt, domain, shop }) => {
        const date = new Date(createdAt).toLocaleString();

        /**
         * Bug Fix:
         * - Database now stores data as pure JSON (previously it was double-stringified).
         * - This component now supports both formats and will not throw errors.
         */
        if (typeof message !== "string") {
          message = JSON.stringify(message);
        }

        return (
          <STableRow key={id}>
            <STableCell>
              <SLink href={`https://${domain}`} target="_blank">
                {domain}
              </SLink>
              <br />
              <b>Shop Name:</b> {shop}
            </STableCell>
            <STableCell>
              <SBadge
                icon={type === "INFO" ? "check-circle" : "incomplete"}
                tone={type === "INFO" ? "success" : "critical"}
              >
                {type}
              </SBadge>
            </STableCell>
            <STableCell>
              <SBadge tone={logFrom === "BACK_END" ? "success" : "caution"}>
                {logFrom}
              </SBadge>
            </STableCell>

            <STableCell>
              <div style={{ cursor: "pointer" }}>
                <TooltipCustom text={message as string}>
                  {truncate(message as string, 100)}...
                </TooltipCustom>
              </div>
            </STableCell>
            <STableCell>{date}</STableCell>
          </STableRow>
        );
      }),
    [data],
  );

  return (
    <div className="p-6">
      <SSection padding="none" accessibilityLabel="Activity logs">
        <STable loading={loading}>
          <IndexFilters
            slot="filters"
            queryValue={queryValue}
            queryPlaceholder="Search by store domain"
            onQueryChange={(e) => setQueryValue(e)}
            tabs={tabs}
            selectedTab={selected}
            onSelectTab={(index) => {
              setSelected(index);
              setFilterItems(itemStrings[index]);
            }}
          />
          <STableHeaderRow>
            <STableHeader listSlot="primary">Store</STableHeader>
            <STableHeader>Log Type</STableHeader>
            <STableHeader>Log From</STableHeader>
            <STableHeader>Message</STableHeader>
            <STableHeader>Created At</STableHeader>
          </STableHeaderRow>
          <STableBody>{rowMarkup}</STableBody>
        </STable>
        {!loading && !data?.length && (
          <SEmptyState heading="No Data Found">
            <SParagraph slot="subheading">
              Try changing the filters or search term
            </SParagraph>
          </SEmptyState>
        )}
        <Pagination
          page={page}
          totalPages={pagination?.totalPages}
          hasPrevious={pagination?.hasPrevPage}
          hasNext={pagination?.hasNextPage}
          onPrevious={() => setPage((prev: number) => prev - 1)}
          onNext={() => setPage((prev: number) => prev + 1)}
        />
      </SSection>
    </div>
  );
};

function truncate(str: string, maxLength: number) {
  return str.length > maxLength ? str.slice(0, maxLength) : str;
}

export default ActivityLogs;
