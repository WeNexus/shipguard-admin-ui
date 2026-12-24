import { Icon, Pagination, Text } from "@shopify/polaris";
import { ClipboardCheckIcon, ClipboardIcon } from "@shopify/polaris-icons";
import { useEffect, useState } from "react";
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
      <Icon
        source={copied ? ClipboardCheckIcon : ClipboardIcon}
        tone="subdued"
      />
    </button>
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
      <Text as="span" tone="subdued">
        {`Showing ${first.toLocaleString()}–${last.toLocaleString()} ${total === null ? "" : `of ${total.toLocaleString()} `}${noun}`}
      </Text>
      <Pagination
        hasPrevious={page > 1}
        hasNext={pages === null ? shown === pageSize : page < pages}
        onPrevious={() => onPage(page - 1)}
        onNext={() => onPage(page + 1)}
        label={`Page ${page.toLocaleString()}${pages === null ? "" : ` of ${pages.toLocaleString()}`}`}
      />
      <span />
    </div>
  );
}
