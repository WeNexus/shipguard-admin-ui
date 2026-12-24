import { useMemo, useRef, useState } from "react";
import {
  Checkbox,
  DatePicker,
  Modal,
  SBadge,
  SBanner,
  SButton,
  SClickableChip,
  SHeading,
  SIcon,
  SParagraph,
  SPopover,
  SText,
  TextField,
  type PolarisElement,
} from "../../components/ui";
import { apiFetch } from "../../lib/api-client";
import AccessWarning from "./access-warning";
import { errorText, fromDay, reasonText, storeLabel, toDay } from "./labels";
import type { PickerStore, StartResult } from "./type";
import { isLimited, useAccessCheck } from "./use-access-check";

const MAX_VISIBLE = 50;
const MAX_LISTED_SKIPS = 20;
const SINCE_POPOVER = "backfill-since";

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
    <>
      <div className="ao-card ao-start">
        <div className="ao-start__main">
          <div className="ao-start__head">
            <span className="ao-start__icon">
              <SIcon type="import" color="subdued" />
            </span>
            <div className="flex flex-col gap-0.5">
              <SHeading>Start backfill</SHeading>
              <SText color="subdued">
                Imports Shopify orders into the orders table, one store at a
                time.
              </SText>
            </div>
          </div>
          <div className="ao-start__body">
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <SHeading>Scope</SHeading>
                <SText color="subdued">
                  Which stores should be backfilled?
                </SText>
              </div>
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
                      <SText fontWeight="semibold">{title}</SText>
                      <SText color="subdued">{text}</SText>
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
            </div>
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <SHeading>Options</SHeading>
                <SText color="subdued">
                  Narrow the import or re-run finished stores.
                </SText>
              </div>
              <SinceField value={since} onChange={setSince} />
              <Checkbox
                label="Include stores with a completed backfill"
                helpText="Off: stores whose backfill already completed are skipped."
                checked={includeCompleted}
                onCheckedChange={setIncludeCompleted}
              />
              {includeCompleted && (
                <SBanner tone="warning">
                  Completed stores will be imported again. Existing orders are
                  updated, not duplicated.
                </SBanner>
              )}
            </div>
          </div>
          {(error || result) && (
            <div className="ao-start__result">
              {error && (
                <SBanner tone="critical" heading="Nothing was started">
                  <p>{error}</p>
                </SBanner>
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
          <div className="flex flex-col gap-2">
            <SHeading>Summary</SHeading>
            <div className="flex justify-between gap-2">
              <SText color="subdued">Stores</SText>
              <SText fontWeight="semibold">
                {all ? "All installed" : `${chosen.length} selected`}
              </SText>
            </div>
            <div className="flex justify-between gap-2">
              <SText color="subdued">Date range</SText>
              <SText fontWeight="semibold">
                {since ? `Since ${since}` : "All time"}
              </SText>
            </div>
            <div className="flex justify-between gap-2">
              <SText color="subdued">Completed stores</SText>
              <SBadge tone={includeCompleted ? "success" : undefined}>
                {includeCompleted ? "Included" : "Skipped"}
              </SBadge>
            </div>
            <SBanner tone="info">
              Stores without the read_all_orders scope only get the last 60
              days.
            </SBanner>
          </div>
          <SButton
            variant="primary"
            inlineSize="fill"
            disabled={disabled || nothingToStart}
            onClick={() => {
              setConfirming(true);
              void check(targets, fromDay(since));
            }}
          >
            {`Start backfill · ${all ? "all stores" : chosenText}`}
          </SButton>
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
        <div className="flex flex-col gap-3">
          <AccessWarning
            access={access}
            stores={stores}
            total={targets.length}
          />
          <SParagraph>
            {since
              ? `Orders since ${since}`
              : "All orders Shopify lets us read"}{" "}
            are copied, customer details included. Stores are imported one after
            another, so many stores can take hours.
          </SParagraph>
        </div>
      </Modal>
    </>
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
    <div className="flex flex-col gap-2">
      <TextField
        type="search"
        label="Stores"
        placeholder="Search by store name or domain"
        value={search}
        onValueChange={setSearch}
        autoComplete="off"
      />
      {/* A list that is always open: Polaris web components have no combobox. */}
      <div
        role="group"
        aria-label="Stores"
        className="flex max-h-60 flex-col gap-2 overflow-y-auto rounded-pui-control border border-pui-border p-3"
      >
        {matches.slice(0, MAX_VISIBLE).map((store) => (
          <Checkbox
            key={store.id}
            label={
              store.name ? `${store.name} (${store.domain})` : store.domain
            }
            checked={chosen.includes(store.id)}
            onCheckedChange={() => toggle(store.id)}
          />
        ))}
        {matches.length > MAX_VISIBLE && (
          <SText color="subdued">
            {`${(matches.length - MAX_VISIBLE).toLocaleString()} more. Keep typing to narrow.`}
          </SText>
        )}
        {matches.length === 0 && (
          <SText color="subdued">No installed store matches</SText>
        )}
      </div>
      {chosen.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {chosen.map((id) => (
            <SClickableChip
              key={id}
              removable
              accessibilityLabel={`Remove ${storeLabel(byId.get(id))}`}
              onRemove={() => toggle(id)}
            >
              {storeLabel(byId.get(id))}
            </SClickableChip>
          ))}
        </div>
      )}
    </div>
  );
}

function SinceField({
  value,
  onChange,
}: {
  value: string;
  onChange: (day: string) => void;
}) {
  const [typing, setTyping] = useState(false);
  const popover = useRef<PolarisElement<"s-popover">>(null);
  const selected = fromDay(value);
  const today = toDay(new Date());
  const [month, setMonth] = useState(today.slice(0, 7));
  const pick = (day: string) => {
    onChange(day);
    // s-popover has no hideOverlay(); this is the event a `command="--hide"` button sends it.
    popover.current?.dispatchEvent(
      Object.assign(new Event("command"), { command: "--hide" }),
    );
  };
  return (
    <div className="ao-start__since">
      <div className="min-w-0 flex-1">
        {/* Not s-date-field: it can report a mistyped date as empty, which means all time. */}
        <TextField
          label="Since (optional)"
          placeholder="YYYY-MM-DD"
          helpText="Only orders created on or after this date."
          value={value}
          onValueChange={onChange}
          onFocus={() => setTyping(true)}
          onBlur={() => setTyping(false)}
          error={value && !typing && !selected ? "Use YYYY-MM-DD" : undefined}
          autoComplete="off"
        />
      </div>
      <div className="ao-start__calendar">
        <SButton
          icon="calendar"
          accessibilityLabel="Pick a date"
          commandFor={SINCE_POPOVER}
        />
      </div>
      <SPopover ref={popover} id={SINCE_POPOVER}>
        <div className="flex w-80 flex-col gap-3 p-4">
          <DatePicker
            view={month}
            value={selected ? value : ""}
            allow={`--${today}`}
            onViewChange={(event) => setMonth(event.currentTarget.view)}
            onChange={(event) => pick(event.currentTarget.value)}
          />
          <div>
            <SButton
              variant="tertiary"
              disabled={!value}
              onClick={() => pick("")}
            >
              Clear
            </SButton>
          </div>
        </div>
      </SPopover>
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
    <SBanner
      tone={created.length ? "success" : "warning"}
      heading={`${created.length.toLocaleString()} queued, ${skipped.length.toLocaleString()} skipped`}
      dismissible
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
    </SBanner>
  );
}
