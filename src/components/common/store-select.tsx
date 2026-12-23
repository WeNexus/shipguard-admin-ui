import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { SIcon } from "../ui";
import type { StoreOption } from "./type";

/**
 * Rendered ceiling, not a search ceiling — the filter always runs over every store. Past this many
 * options the dropdown stops being something you can read, and the browser pays to lay out rows
 * nobody will scroll to.
 */
const MAX_VISIBLE = 50;

function labelFor(store: StoreOption): string {
  return store.name === store.domain
    ? store.domain
    : `${store.name} — ${store.domain}`;
}

interface StoreSelectProps {
  stores: StoreOption[];
  selected: string;
  onChange: (domain: string) => void;
  disabled?: boolean;
}

/**
 * Searchable store picker, shared by every admin screen that acts on one store. The value is the
 * DOMAIN — that is what the endpoints target (`POST admin/gql/run`, `POST admin/webhooks/reset`).
 *
 * A combobox rather than a Select: the list is every installed store, which a native dropdown makes
 * you scroll blind. Filtering is client-side over the already-loaded list, so it is instant and
 * costs no extra round trip; it matches on the shop name AND the myshopify domain, because which
 * one you remember depends on where you came from (a support ticket names the shop, a log line names
 * the domain).
 *
 * Drawn here because Polaris web components have no combobox, and `s-text-field` cannot carry the
 * ARIA attributes one needs. Styled to match `s-text-field` and `s-menu`.
 */
export default function StoreSelect({
  stores,
  selected,
  onChange,
  disabled,
}: StoreSelectProps) {
  const selectedLabel = useMemo(() => {
    const store = stores.find((candidate) => candidate.domain === selected);
    return store ? labelFor(store) : "";
  }, [stores, selected]);

  const [inputValue, setInputValue] = useState(selectedLabel);
  const [open, setOpen] = useState(false);
  // Row the arrow keys are on. -1 = none, so Enter does nothing until the user picks a row.
  const [activeIndex, setActiveIndex] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;

  // The store list arrives after the first render, so the field's text has to catch up once the
  // preselected store actually resolves to a label.
  useEffect(() => setInputValue(selectedLabel), [selectedLabel]);

  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const matches = useMemo(() => {
    const needle = inputValue.trim().toLowerCase();
    // An untouched field holds the current selection, not a search. Treating it as one would show a
    // dropdown containing only the store you already picked, every time you opened it.
    if (!needle || needle === selectedLabel.toLowerCase()) {
      return stores;
    }
    return stores.filter(
      (store) =>
        store.name.toLowerCase().includes(needle) ||
        store.domain.toLowerCase().includes(needle),
    );
  }, [inputValue, selectedLabel, stores]);

  const visible = matches.slice(0, MAX_VISIBLE);

  const openList = () => {
    setOpen(true);
    setActiveIndex(-1);
  };

  const handleSelect = useCallback(
    (domain: string) => {
      onChange(domain);
      const store = stores.find((candidate) => candidate.domain === domain);
      setInputValue(store ? labelFor(store) : domain);
      setOpen(false);
    },
    [onChange, stores],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const last = visible.length - 1;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        if (!open) {
          openList();
          return;
        }
        if (event.key === "ArrowDown") {
          setActiveIndex(activeIndex >= last ? 0 : activeIndex + 1);
        } else {
          setActiveIndex(activeIndex <= 0 ? last : activeIndex - 1);
        }
        return;
      }
      case "Home":
      case "End":
        // Before a row is active these still move the text cursor, as in any text field.
        if (open && activeIndex >= 0) {
          event.preventDefault();
          setActiveIndex(event.key === "Home" ? 0 : last);
        }
        return;
      case "Enter":
        if (open && visible[activeIndex]) {
          event.preventDefault();
          handleSelect(visible[activeIndex].domain);
        }
        return;
      case "Escape":
        setOpen(false);
    }
  };

  const isDisabled = disabled || stores.length === 0;

  return (
    <div className="relative font-pui text-[13px] leading-5 tracking-[-0.13px] text-pui-text">
      <label
        htmlFor={id}
        className={`mb-1.5 block font-medium ${isDisabled ? "text-pui-text-disabled" : ""}`}
      >
        Store
      </label>
      <div
        className={`flex h-[30px] items-center gap-2 rounded-pui-control bg-pui-surface px-3 shadow-pui-field ${
          isDisabled
            ? "text-pui-text-disabled"
            : "focus-within:shadow-pui-field-focus"
        }`}
      >
        <SIcon type="search" color="subdued" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && activeIndex >= 0 ? optionId(activeIndex) : undefined
          }
          autoComplete="off"
          spellCheck={false}
          placeholder="Search by store name or myshopify domain"
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-pui-text-subdued"
          disabled={isDisabled}
          value={inputValue}
          onChange={(event) => {
            setInputValue(event.target.value);
            openList();
          }}
          onFocus={openList}
          onClick={() => !open && openList()}
          onKeyDown={handleKeyDown}
          // A half-typed search left in the field would misrepresent which store is armed — the
          // selection never changed. Snap back to what Run will actually target.
          onBlur={() => {
            setInputValue(selectedLabel);
            setOpen(false);
          }}
        />
      </div>
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Stores"
        hidden={!open}
        // Keeps focus in the field, so its blur (which closes the list) can't beat the click.
        onMouseDown={(event) => event.preventDefault()}
        className="absolute inset-x-0 top-full z-20 mt-1 flex max-h-72 flex-col gap-0.5 overflow-y-auto rounded-pui-popover bg-pui-surface p-1 shadow-pui-popover [&[hidden]]:hidden"
      >
        {visible.map((store, index) => (
          <li
            key={store.domain}
            id={optionId(index)}
            role="option"
            aria-selected={store.domain === selected}
            data-active={index === activeIndex}
            onClick={() => handleSelect(store.domain)}
            className="flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-pui-control px-2 py-1 hover:bg-pui-hover data-[active=true]:bg-pui-hover"
          >
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {labelFor(store)}
            </span>
            {store.domain === selected && <SIcon type="check" />}
          </li>
        ))}
        {matches.length > visible.length && (
          // Not an option: it is a count, so it can never be selected.
          <li role="presentation" className="px-2 py-1 text-pui-text-subdued">
            {`${matches.length - visible.length} more — keep typing to narrow`}
          </li>
        )}
        {visible.length === 0 && (
          <li role="presentation" className="px-2 py-1 text-pui-text-subdued">
            No stores match that name or domain
          </li>
        )}
      </ul>
    </div>
  );
}
