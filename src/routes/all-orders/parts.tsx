import { useEffect, useState } from "react";
import { SButton, SHeading, SIcon, SText } from "../../components/ui";
import { lastPage } from "./labels";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      className="ao-copy"
      aria-label={copied ? "Copied" : `Copy ${label}`}
      title={copied ? "Copied" : `Copy ${label}`}
      onClick={(event) => {
        event.stopPropagation(); // the row behind it opens the order
        navigator.clipboard?.writeText(value).then(
          () => setCopied(true),
          () => undefined,
        );
      }}
    >
      <SIcon type={copied ? "clipboard-check" : "clipboard"} color="subdued" />
    </button>
  );
}

/** Under the column headers when a finished search found nothing. */
export function NoRows({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center gap-1 py-12">
      <SHeading>{title}</SHeading>
      <SText color="subdued">Try changing the filters or search term</SText>
    </div>
  );
}

export function TableFooter({
  page,
  pageSize,
  shown,
  total,
  noun,
  onPage,
}: {
  page: number;
  pageSize: number;
  shown: number;
  /** Null when unknown. Then a full page means there may be another. */
  total: number | null;
  noun: string;
  onPage: (page: number) => void;
}) {
  const pages = total === null ? null : lastPage(total, pageSize);
  const first = shown ? (page - 1) * pageSize + 1 : 0;
  const last = shown ? first + shown - 1 : 0;
  return (
    <div className="ao-table-footer">
      <SText color="subdued">
        {`Showing ${first.toLocaleString()}–${last.toLocaleString()} ${total === null ? "" : `of ${total.toLocaleString()} `}${noun}`}
      </SText>
      {/* Not the kit's Pagination: that one needs to know how many pages there are. */}
      <div className="flex items-center gap-3">
        <SButton
          icon="chevron-left"
          accessibilityLabel="Previous page"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        />
        <SText>
          {`Page ${page.toLocaleString()}${pages === null ? "" : ` of ${pages.toLocaleString()}`}`}
        </SText>
        <SButton
          icon="chevron-right"
          accessibilityLabel="Next page"
          disabled={pages === null ? shown !== pageSize : page >= pages}
          onClick={() => onPage(page + 1)}
        />
      </div>
      <span />
    </div>
  );
}
