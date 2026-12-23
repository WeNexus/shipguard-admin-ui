import { useId, useState, type ReactNode } from "react";
import {
  SBadge,
  SBox,
  SButton,
  SClickableChip,
  SDivider,
  SGrid,
  SIcon,
  SPopover,
  SStack,
  SText,
} from "./primitives";
import { ChoiceList, TextField, type ChoiceListChoice } from "./fields";
import type { PolarisElementProps } from "./internal/types";

const domId = (raw: string) => raw.replace(/:/g, "");

// ── Tabs ───────────────────────────────────────────────────────────────────────────

export interface TabItem {
  content: string;
  /** Shown as a small pill after the label — a count, or a short tag like "Upgrade Plan". */
  badge?: string | number;
  /** Leading icon, e.g. `"cart"`. */
  icon?: PolarisElementProps<"s-icon">["type"];
}

export interface TabsProps {
  tabs: TabItem[];
  selected: number;
  onSelect: (index: number) => void;
  accessibilityLabel?: string;
}

/**
 * Polaris web components have no `s-tabs`, so this draws the tab row itself, sized and shaped
 * like `s-button`: the selected tab sits on a grey pill, the others are bare and only tint on
 * hover. Each tab is a real button with `aria-pressed`, which tells assistive tech which one
 * is on without claiming the full ARIA tabs keyboard model a real tablist would owe.
 */
export function Tabs({
  tabs,
  selected,
  onSelect,
  accessibilityLabel,
}: TabsProps) {
  return (
    <div
      role="group"
      aria-label={accessibilityLabel}
      className="flex flex-wrap items-center gap-1"
    >
      {tabs.map((tab, index) => {
        const isSelected = index === selected;
        return (
          <button
            key={`${tab.content}-${index}`}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(index)}
            className={`inline-flex min-h-7 items-center gap-1 rounded-full px-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-pui-focus ${
              isSelected ? "bg-pui-selected" : "hover:bg-pui-hover"
            }`}
          >
            {tab.icon ? <SIcon type={tab.icon} size="small" /> : null}
            {/* Same type as the label inside s-button. */}
            <SText fontSize="small" fontWeight="medium">
              {tab.content}
            </SText>
            {tab.badge != null ? <SBadge>{String(tab.badge)}</SBadge> : null}
          </button>
        );
      })}
    </div>
  );
}

// ── Index filters ──────────────────────────────────────────────────────────────────

export interface IndexFilter {
  key: string;
  label: string;
  choices: ChoiceListChoice[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

export interface SortOption {
  /** Field label, shared by the options that sort the same field ("Order"). */
  label: string;
  /** `"<field> <dir>"`, e.g. `"order desc"`. */
  value: string;
  directionLabel: string;
}

export interface IndexFiltersProps {
  tabs?: TabItem[];
  selectedTab?: number;
  onSelectTab?: (index: number) => void;

  queryValue: string;
  onQueryChange: (value: string) => void;
  queryPlaceholder?: string;

  filters?: IndexFilter[];
  onClearAll?: () => void;

  sortOptions?: SortOption[];
  sortSelected?: string;
  onSort?: (value: string) => void;

  /** Extra toolbar controls (e.g. a Columns picker), shown before sort in both bar states. */
  actions?: ReactNode;

  /** Set to `"filters"` when rendered inside an `s-table`, which has a slot for it. */
  slot?: string;

  /**
   * Wireframe v10 layout: a "Filters" button of its own next to search, each opening its own row
   * under the tabs, instead of both hiding behind the search button.
   */
  separateFilters?: boolean;
}

/**
 * The web component stand-in for Polaris React's `<IndexFilters>`, built the way Shopify's
 * Index table composition does it: view tabs, a search field, one popover per filter, a sort
 * popover and removable chips for what is applied.
 *
 * Deliberately stateless — every value is owned by the route, so the server-side fetch keys
 * off the same state the controls show.
 */
export function IndexFilters({
  tabs,
  selectedTab = 0,
  onSelectTab,
  queryValue,
  onQueryChange,
  queryPlaceholder = "Search",
  filters = [],
  onClearAll,
  sortOptions,
  sortSelected,
  onSort,
  actions,
  slot,
  separateFilters = false,
}: IndexFiltersProps) {
  const baseId = domId(useId());
  const applied = filters.filter((f) => f.selected.length > 0);
  // Opens the search row; also forced open while a query or filter is live so it never hides.
  const [searchOpen, setSearchOpen] = useState(false);
  const filtering = searchOpen || queryValue !== "" || applied.length > 0;
  // separateFilters only: the filter row is open, or stays open while a filter is applied.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const showFilters = filtersOpen || applied.length > 0;
  const showSearch = searchOpen || queryValue !== "";

  // Sort is two radio groups — field, then direction — built from the flat option list.
  const sortFields = sortOptions
    ? [...new Set(sortOptions.map((o) => o.label))]
    : [];
  const currentSort = sortOptions?.find((o) => o.value === sortSelected);
  const directionOptions =
    sortOptions?.filter((o) => o.label === currentSort?.label) ?? [];

  const handleSortField = (label: string) => {
    if (!sortOptions || !onSort) return;
    const group = sortOptions.filter((o) => o.label === label);
    // Keep the direction's position (1st = ascending-ish, 2nd = descending-ish) across fields.
    const position = Math.max(
      0,
      directionOptions.findIndex((o) => o.value === sortSelected),
    );
    const next = group[position] ?? group[0];
    if (next) onSort(next.value);
  };

  const sortControl = sortOptions && onSort && (
    <span>
      <SButton
        icon="sort"
        accessibilityLabel="Sort"
        commandFor={`${baseId}-sort`}
      />
      <SPopover id={`${baseId}-sort`}>
        <SBox padding="small">
          <SStack gap="small">
            <ChoiceList
              label="Sort by"
              choices={sortFields.map((label) => ({ label, value: label }))}
              selected={currentSort ? [currentSort.label] : []}
              onValueChange={([label]) => label && handleSortField(label)}
            />
            {directionOptions.length > 0 && (
              <ChoiceList
                label="Direction"
                labelHidden
                choices={directionOptions.map((o) => ({
                  label: o.directionLabel,
                  value: o.value,
                }))}
                selected={sortSelected ? [sortSelected] : []}
                onValueChange={([value]) => value && onSort(value)}
              />
            )}
          </SStack>
        </SBox>
      </SPopover>
    </span>
  );

  // One dropdown button per filter; both layouts draw the same ones.
  const filterButtons = filters.map((filter) => {
    const popoverId = `${baseId}-filter-${filter.key}`;
    return (
      <span key={filter.key}>
        <SButton icon="caret-down" commandFor={popoverId}>
          {filter.label}
        </SButton>
        <SPopover id={popoverId}>
          <SBox padding="small">
            <ChoiceList
              label={filter.label}
              labelHidden
              allowMultiple
              choices={filter.choices}
              selected={filter.selected}
              onValueChange={filter.onChange}
            />
          </SBox>
        </SPopover>
      </span>
    );
  });

  // Removable chips for what is applied, plus Clear all.
  const appliedChips = applied.length > 0 && (
    <SStack direction="inline" gap="small-300" alignItems="center">
      {applied.map((filter) => (
        <SClickableChip
          key={filter.key}
          removable
          accessibilityLabel={`Remove ${filter.label} filter`}
          onRemove={() => filter.onChange([])}
        >
          {`${filter.label}: ${filter.selected
            .map((v) =>
              String(filter.choices.find((c) => c.value === v)?.label ?? v),
            )
            .join(", ")}`}
        </SClickableChip>
      ))}
      {onClearAll && (
        <SButton variant="tertiary" onClick={onClearAll}>
          Clear all
        </SButton>
      )}
    </SStack>
  );

  if (separateFilters) {
    return (
      <SBox slot={slot}>
        <SStack gap="small">
          <SGrid
            gridTemplateColumns="1fr auto"
            gap="small-200"
            alignItems="center"
          >
            <div>
              {tabs && onSelectTab && (
                <Tabs
                  tabs={tabs}
                  selected={selectedTab}
                  onSelect={onSelectTab}
                  accessibilityLabel="Views"
                />
              )}
            </div>
            <SStack direction="inline" gap="small-300">
              {filters.length > 0 && (
                <SButton
                  icon="filter"
                  variant={showFilters ? "primary" : undefined}
                  onClick={() => setFiltersOpen((open) => !open)}
                >
                  {applied.length ? `Filters (${applied.length})` : "Filters"}
                </SButton>
              )}
              {actions}
              <SButton
                icon="search"
                accessibilityLabel="Search"
                variant={showSearch ? "primary" : undefined}
                onClick={() => setSearchOpen((open) => !open)}
              />
              {sortControl}
            </SStack>
          </SGrid>

          {/* Inset to the table's slot padding; going edge to edge would need negative margins
              tied to Polaris' internal padding. */}
          {(showSearch || showFilters) && <SDivider />}

          {showSearch && (
            <SGrid
              gridTemplateColumns="1fr auto"
              gap="small-200"
              alignItems="center"
            >
              <TextField
                type="search"
                label="Search"
                labelHidden
                placeholder={queryPlaceholder}
                value={queryValue}
                onValueChange={onQueryChange}
              />
              <SButton
                variant="tertiary"
                onClick={() => {
                  onQueryChange("");
                  setSearchOpen(false);
                }}
              >
                Cancel
              </SButton>
            </SGrid>
          )}

          {showFilters && (
            <SStack direction="inline" gap="small-300" alignItems="center">
              {filterButtons}
            </SStack>
          )}
          {appliedChips}
        </SStack>
      </SBox>
    );
  }

  // Like Polaris React's IndexFilters: the bar rests as one row (tabs + search/filter + sort) and
  // only swaps in the search field and filter buttons when asked. Cancel clears what it applied.
  // No padding of our own: s-table's filters slot already pads it, and doubling it bloats the bar.
  if (!filtering) {
    return (
      <SBox slot={slot}>
        <SGrid
          gridTemplateColumns="1fr auto"
          gap="small-200"
          alignItems="center"
        >
          <div>
            {tabs && onSelectTab && (
              <Tabs
                tabs={tabs}
                selected={selectedTab}
                onSelect={onSelectTab}
                accessibilityLabel="Views"
              />
            )}
          </div>
          <SStack direction="inline" gap="small-300">
            <SButton
              icon="search"
              accessibilityLabel="Search and filter"
              onClick={() => setSearchOpen(true)}
            />
            {actions}
            {sortControl}
          </SStack>
        </SGrid>
      </SBox>
    );
  }

  return (
    <SBox slot={slot}>
      <SStack gap="small">
        <SGrid
          gridTemplateColumns="1fr auto"
          gap="small-200"
          alignItems="center"
        >
          <TextField
            type="search"
            label="Search"
            labelHidden
            placeholder={queryPlaceholder}
            value={queryValue}
            onValueChange={onQueryChange}
          />

          <SStack direction="inline" gap="small-300">
            <SButton
              variant="tertiary"
              onClick={() => {
                onQueryChange("");
                onClearAll?.();
                setSearchOpen(false);
              }}
            >
              Cancel
            </SButton>
            {filterButtons}

            {actions}
            {sortControl}
          </SStack>
        </SGrid>

        {appliedChips}
      </SStack>
    </SBox>
  );
}
