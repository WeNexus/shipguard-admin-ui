import {
  Badge,
  Banner,
  BlockStack,
  Button,
  Card,
  Checkbox,
  Combobox,
  DatePicker,
  Icon,
  InlineStack,
  Listbox,
  Modal,
  Popover,
  Tag,
  Text,
  TextField,
} from "@shopify/polaris";
import { CalendarIcon, ImportIcon, SearchIcon } from "@shopify/polaris-icons";
import { useMemo, useState } from "react";
import { apiFetch } from "../../lib/api-client";
import AccessWarning from "./access-warning";
import { errorText, fromDay, reasonText, storeLabel, toDay } from "./labels";
import type { PickerStore, StartResult } from "./type";
import { isLimited, useAccessCheck } from "./use-access-check";

const MAX_VISIBLE = 50;
const MAX_LISTED_SKIPS = 20;

const SCOPES = [
  {
    value: "all",
    title: "All installed stores",
    text: "Every store with the app installed",
  },
  {
    value: "specific",
    title: "Specific stores",
    text: "Pick one or more stores",
  },
] as const;

interface Props {
  stores: PickerStore[];
  disabled: boolean;
  onStarted: () => void;
}

export default function StartBackfill({ stores, disabled, onStarted }: Props) {
  const [scope, setScope] = useState<"all" | "specific">("all");
  const [chosen, setChosen] = useState<string[]>([]);
  const [since, setSince] = useState("");
  const [includeCompleted, setIncludeCompleted] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StartResult | null>(null);
  const { access, check } = useAccessCheck();

  const installed = useMemo(() => stores.filter((s) => s.installed), [stores]);
  const all = scope === "all";
  const targets = all ? installed.map((s) => s.id) : chosen;
  const chosenText = `${chosen.length.toLocaleString()} ${chosen.length === 1 ? "store" : "stores"}`;
  // A mistyped date must not start an import of all time.
  const badDate = since !== "" && !fromDay(since);
  const nothingToStart =
    badDate || (all ? installed.length === 0 : chosen.length === 0);

  const start = async () => {
    setWorking(true);
    setError(null);
    setResult(null);
    try {
      const started = await apiFetch<StartResult>("admin/all-orders/backfill", {
        method: "POST",
        body: {
          ...(all ? {} : { storeIds: chosen }),
          since: fromDay(since)?.toISOString(),
          includeCompleted,
        },
      });
      setResult(started);
      setChosen([]);
      onStarted();
    } catch (e: unknown) {
      setError(errorText(e));
    } finally {
      setWorking(false);
      setConfirming(false);
    }
  };

  return (
    <Card padding="0">
      <div className="ao-start">
        <div className="ao-start__main">
          <div className="ao-start__head">
            <span className="ao-start__icon">
              <Icon source={ImportIcon} tone="subdued" />
            </span>
            <BlockStack gap="050">
              <Text as="h2" variant="headingSm">
                Start backfill
              </Text>
              <Text as="p" tone="subdued">
                Imports Shopify orders into the orders table, one store at a
                time.
              </Text>
            </BlockStack>
          </div>
          <div className="ao-start__body">
            <BlockStack gap="300">
              <BlockStack gap="050">
                <Text as="h3" variant="headingSm">
                  Scope
                </Text>
                <Text as="p" tone="subdued">
                  Which stores should be backfilled?
                </Text>
              </BlockStack>
              <div className="ao-tiles" role="radiogroup" aria-label="Scope">
                {SCOPES.map(({ value, title, text }) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={scope === value}
                    className={`ao-tile ${scope === value ? "ao-tile--selected" : ""}`}
                    onClick={() => setScope(value)}
                  >
                    <span className="ao-tile__dot" />
                    <span className="flex flex-col">
                      <Text as="span" fontWeight="semibold">
                        {title}
                      </Text>
                      <Text as="span" variant="bodySm" tone="subdued">
                        {text}
                      </Text>
                    </span>
                  </button>
                ))}
              </div>
              {!all && (
                <StorePicker
                  stores={installed}
                  chosen={chosen}
                  onChange={setChosen}
                />
              )}
            </BlockStack>
            <BlockStack gap="300">
              <BlockStack gap="050">
                <Text as="h3" variant="headingSm">
                  Options
                </Text>
                <Text as="p" tone="subdued">
                  Narrow the import or re-run finished stores.
                </Text>
              </BlockStack>
              <SinceField value={since} onChange={setSince} />
              <Checkbox
                label="Include stores with a completed backfill"
                helpText="Off: stores whose backfill already completed are skipped."
                checked={includeCompleted}
                onChange={setIncludeCompleted}
              />
              {includeCompleted && (
                <Banner tone="warning">
                  <p>
                    Completed stores will be imported again. Existing orders are
                    updated, not duplicated.
                  </p>
                </Banner>
              )}
            </BlockStack>
          </div>
          {(error || result) && (
            <div className="ao-start__result">
              {error && (
                <Banner tone="critical" title="Nothing was started">
                  <p>{error}</p>
                </Banner>
              )}
              {result && (
                <Result
                  result={result}
                  stores={stores}
                  onDismiss={() => setResult(null)}
                />
              )}
            </div>
          )}
        </div>

        <div className="ao-start__aside">
          <BlockStack gap="200">
            <Text as="h3" variant="headingSm">
              Summary
            </Text>
            <InlineStack align="space-between">
              <Text as="span" tone="subdued">
                Stores
              </Text>
              <Text as="span" fontWeight="semibold">
                {all ? "All installed" : `${chosen.length} selected`}
              </Text>
            </InlineStack>
            <InlineStack align="space-between">
              <Text as="span" tone="subdued">
                Date range
              </Text>
              <Text as="span" fontWeight="semibold">
                {since ? `Since ${since}` : "All time"}
              </Text>
            </InlineStack>
            <InlineStack align="space-between">
              <Text as="span" tone="subdued">
                Completed stores
              </Text>
              <Badge tone={includeCompleted ? "success" : undefined}>
                {includeCompleted ? "Included" : "Skipped"}
              </Badge>
            </InlineStack>
            <Banner tone="info">
              <p>
                Stores without the read_all_orders scope only get the last 60
                days.
              </p>
            </Banner>
          </BlockStack>
          <Button
            variant="primary"
            fullWidth
            disabled={disabled || nothingToStart}
            onClick={() => {
              setConfirming(true);
              void check(targets, fromDay(since));
            }}
          >
            {`Start backfill · ${all ? "all stores" : chosenText}`}
          </Button>
        </div>
      </div>

      <Modal
        open={confirming}
        title={`Start a backfill for ${all ? `all ${installed.length.toLocaleString()} installed stores` : chosenText}?`}
        onClose={() => !working && setConfirming(false)}
        primaryAction={{
          content: isLimited(access) ? "Yes, import 60 days" : "Start backfill",
          loading: working,
          disabled: access === "checking",
          onAction: () => void start(),
        }}
        secondaryActions={[
          {
            content: isLimited(access) ? "No" : "Cancel",
            disabled: working,
            onAction: () => setConfirming(false),
          },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="300">
            <AccessWarning
              access={access}
              stores={stores}
              total={targets.length}
            />
            <Text as="p">
              {since
                ? `Orders since ${since}`
                : "All orders Shopify lets us read"}{" "}
              are copied, customer details included. Stores are imported one
              after another, so many stores can take hours.
            </Text>
          </BlockStack>
        </Modal.Section>
      </Modal>
    </Card>
  );
}

function StorePicker({
  stores,
  chosen,
  onChange,
}: {
  stores: PickerStore[];
  chosen: string[];
  onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const byId = useMemo(() => new Map(stores.map((s) => [s.id, s])), [stores]);
  const matches = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return stores.filter(
      (store) =>
        store.domain.toLowerCase().includes(needle) ||
        store.name?.toLowerCase().includes(needle),
    );
  }, [stores, search]);
  const toggle = (id: string) =>
    onChange(
      chosen.includes(id)
        ? chosen.filter((other) => other !== id)
        : [...chosen, id],
    );

  return (
    <BlockStack gap="200">
      <Combobox
        allowMultiple
        activator={
          <Combobox.TextField
            label="Stores"
            prefix={<Icon source={SearchIcon} tone="subdued" />}
            placeholder="Search by store name or domain"
            value={search}
            onChange={setSearch}
            autoComplete="off"
          />
        }
      >
        <Listbox onSelect={toggle}>
          {matches.slice(0, MAX_VISIBLE).map((store) => (
            <Listbox.Option
              key={store.id}
              value={store.id}
              selected={chosen.includes(store.id)}
            >
              {store.name ? `${store.name} (${store.domain})` : store.domain}
            </Listbox.Option>
          ))}
          {matches.length > MAX_VISIBLE && (
            <Listbox.Option value="" disabled>
              {`${(matches.length - MAX_VISIBLE).toLocaleString()} more. Keep typing to narrow.`}
            </Listbox.Option>
          )}
          {matches.length === 0 && (
            <Listbox.Option value="" disabled>
              No installed store matches
            </Listbox.Option>
          )}
        </Listbox>
      </Combobox>
      {chosen.length > 0 && (
        <InlineStack gap="200">
          {chosen.map((id) => (
            <Tag key={id} onRemove={() => toggle(id)}>
              {storeLabel(byId.get(id))}
            </Tag>
          ))}
        </InlineStack>
      )}
    </BlockStack>
  );
}

function SinceField({
  value,
  onChange,
}: {
  value: string;
  onChange: (day: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = fromDay(value);
  const [{ month, year }, setMonth] = useState(() => {
    const today = new Date();
    return { month: today.getMonth(), year: today.getFullYear() };
  });
  return (
    <div className="ao-start__since">
      <Popover
        active={open}
        onClose={() => setOpen(false)}
        autofocusTarget="none"
        activator={
          <TextField
            label="Since (optional)"
            placeholder="YYYY-MM-DD"
            prefix={<Icon source={CalendarIcon} tone="subdued" />}
            helpText="Only orders created on or after this date."
            value={value}
            onChange={onChange}
            onFocus={() => setOpen(true)}
            error={value && !open && !selected ? "Use YYYY-MM-DD" : undefined}
            autoComplete="off"
            clearButton
            onClearButtonClick={() => onChange("")}
          />
        }
      >
        <div className="p-4">
          <DatePicker
            month={month}
            year={year}
            selected={selected}
            disableDatesAfter={new Date()}
            onMonthChange={(nextMonth, nextYear) =>
              setMonth({ month: nextMonth, year: nextYear })
            }
            onChange={({ start }) => {
              onChange(toDay(start));
              setOpen(false);
            }}
          />
        </div>
      </Popover>
    </div>
  );
}

function Result({
  result: { created, skipped },
  stores,
  onDismiss,
}: {
  result: StartResult;
  stores: PickerStore[];
  onDismiss: () => void;
}) {
  const nameOf = (id: string) => storeLabel(stores.find((s) => s.id === id));
  return (
    <Banner
      tone={created.length ? "success" : "warning"}
      title={`${created.length.toLocaleString()} queued, ${skipped.length.toLocaleString()} skipped`}
      onDismiss={onDismiss}
    >
      {created.length > 0 && <p>The first step starts within a minute.</p>}
      {skipped.slice(0, MAX_LISTED_SKIPS).map((skip) => (
        <p key={skip.storeId}>
          {nameOf(skip.storeId)}: {reasonText(skip.reason)}
        </p>
      ))}
      {skipped.length > MAX_LISTED_SKIPS && (
        <p>{`and ${(skipped.length - MAX_LISTED_SKIPS).toLocaleString()} more`}</p>
      )}
    </Banner>
  );
}
