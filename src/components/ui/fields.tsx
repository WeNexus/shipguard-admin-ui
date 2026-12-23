import type { ReactNode } from "react";
import { useId, useLayoutEffect, useRef } from "react";
import {
  SChoice,
  SOption,
  SOptionGroup,
  SPolarisCheckbox,
  SPolarisChoiceList,
  SPolarisEmailField,
  SPolarisNumberField,
  SPolarisPasswordField,
  SPolarisSearchField,
  SPolarisSelect,
  SPolarisSwitch,
  SPolarisTextArea,
  SPolarisTextField,
  SPolarisUrlField,
} from "./primitives";
import type {
  PolarisElement,
  PolarisElementProps,
  PolarisEvent,
} from "./internal/types";

/**
 * Value-first form fields. Same shape the app already uses with Polaris React
 * (`value` + `onChange(value)`, `options` arrays, `helpText`, `labelHidden`), rendered with
 * Polaris web components. That keeps each call-site migration to an import swap plus a
 * handful of prop renames, instead of a rewrite of every form.
 *
 * `onValueChange` fires on every keystroke (the `input` event) — the timing Polaris React's
 * `onChange` had. Use `onCommit` when you only want the value after the field is left.
 */

interface BaseFieldProps {
  label: string;
  /** Screen-reader-only label. The accessible name is kept; only the visible text goes. */
  labelHidden?: boolean;
  helpText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
}

const labelVisibility = (hidden?: boolean): "visible" | "exclusive" =>
  hidden ? "exclusive" : "visible";

const readValue = (event: Event) =>
  (event.currentTarget as HTMLInputElement).value;

// ── Text-like fields ───────────────────────────────────────────────────────────────

/**
 * Each `type` → the autocomplete tokens of the Polaris field that renders it. Spelled out per
 * field rather than looked up through a generic tag map: TypeScript cannot index a mapped type
 * whose key is still a generic, so the lookup form does not compile.
 */
interface AutocompleteByType {
  text: PolarisElementProps<"s-text-field">["autocomplete"];
  email: PolarisElementProps<"s-email-field">["autocomplete"];
  url: PolarisElementProps<"s-url-field">["autocomplete"];
  password: PolarisElementProps<"s-password-field">["autocomplete"];
  search: PolarisElementProps<"s-search-field">["autocomplete"];
  number: PolarisElementProps<"s-number-field">["autocomplete"];
}

type Autocomplete<K extends keyof AutocompleteByType> = AutocompleteByType[K];

interface TextFieldBase extends BaseFieldProps {
  value: string;
  onValueChange?: (value: string) => void;
  onCommit?: (value: string) => void;
  /** For validate-on-leave. Fires when focus leaves the field. */
  onBlur?: () => void;
  onFocus?: () => void;
  placeholder?: string;
  readOnly?: boolean;
  maxLength?: number;
  minLength?: number;
}

/**
 * One prop set per field type. `autoComplete` is typed to THAT field's tokens — each Polaris
 * field narrows it differently (an email field rejects `'url'`), so `type="email"` with a
 * non-email token is a compile error rather than a silently ignored attribute.
 */
export type TextFieldProps =
  | (TextFieldBase & {
      type?: "text";
      autoComplete?: Autocomplete<"text">;
      prefix?: string;
      suffix?: string;
      /** Leading icon, e.g. `"lock"` on a read-only value. Ignored when `multiline`. */
      icon?: PolarisElementProps<"s-text-field">["icon"];
      /** `true` or a row count → `s-text-area`. */
      multiline?: boolean | number;
    })
  | (TextFieldBase & { type: "email"; autoComplete?: Autocomplete<"email"> })
  | (TextFieldBase & { type: "url"; autoComplete?: Autocomplete<"url"> })
  | (TextFieldBase & {
      type: "password";
      autoComplete?: Autocomplete<"password">;
    })
  | (TextFieldBase & { type: "search"; autoComplete?: Autocomplete<"search"> })
  | (Omit<TextFieldBase, "minLength" | "maxLength"> & {
      type: "number";
      autoComplete?: Autocomplete<"number">;
      prefix?: string;
      suffix?: string;
      min?: number;
      max?: number;
      step?: number;
    });

/**
 * Picks the most specific Polaris field for `type`, as Shopify's TextField migration guide
 * asks — an email typed into a general text field loses the email keyboard, autofill and
 * validation. `multiline` switches to a text area.
 */
export function TextField(props: TextFieldProps) {
  const {
    value,
    onValueChange,
    onCommit,
    labelHidden,
    helpText,
    placeholder,
    readOnly,
  } = props;

  // Controlled like a native React input. React only writes a custom element's `value` when
  // the PROP changes, so an edit the parent rejects (a negative number, an invalid hex — the
  // state is left as it was) would otherwise stay on screen. After every render, and again
  // just after each input event once the parent's update has flushed, the element is put
  // back to `value` if it has drifted.
  const fieldRef = useRef<HTMLElement | null>(null);
  const valueRef = useRef(value);
  const resync = () => {
    const field = fieldRef.current as (HTMLElement & { value: string }) | null;
    if (field && field.value !== valueRef.current)
      field.value = valueRef.current;
  };
  useLayoutEffect(() => {
    valueRef.current = value;
    resync();
  });

  const common = {
    ref: (element: HTMLElement | null) => {
      fieldRef.current = element;
    },
    label: props.label,
    error: props.error,
    disabled: props.disabled,
    required: props.required,
    name: props.name,
    id: props.id,
    value,
    placeholder,
    readOnly,
    details: helpText,
    labelAccessibilityVisibility: labelVisibility(labelHidden),
    onInput: onValueChange
      ? (event: Event) => {
          onValueChange(readValue(event));
          // `input` is a discrete event, so React has re-rendered with the new state by the
          // time this microtask runs; only a value the parent did not accept is reverted.
          queueMicrotask(resync);
        }
      : undefined,
    onChange: onCommit
      ? (event: Event) => onCommit(readValue(event))
      : undefined,
    onBlur: props.onBlur,
    onFocus: props.onFocus,
  };

  // `props` is narrowed by `type` in each branch, so every field gets its own token type.
  switch (props.type) {
    case "number":
      return (
        <SPolarisNumberField
          {...common}
          autocomplete={props.autoComplete}
          min={props.min}
          max={props.max}
          step={props.step}
          prefix={props.prefix}
          suffix={props.suffix}
        />
      );
    case "email":
      return (
        <SPolarisEmailField
          {...common}
          autocomplete={props.autoComplete}
          minLength={props.minLength}
          maxLength={props.maxLength}
        />
      );
    case "url":
      return (
        <SPolarisUrlField
          {...common}
          autocomplete={props.autoComplete}
          minLength={props.minLength}
          maxLength={props.maxLength}
        />
      );
    case "password":
      return (
        <SPolarisPasswordField
          {...common}
          autocomplete={props.autoComplete}
          minLength={props.minLength}
          maxLength={props.maxLength}
        />
      );
    case "search":
      return (
        <SPolarisSearchField
          {...common}
          autocomplete={props.autoComplete}
          minLength={props.minLength}
          maxLength={props.maxLength}
        />
      );
    default:
      if (props.multiline) {
        return (
          <SPolarisTextArea
            {...common}
            autocomplete={props.autoComplete}
            minLength={props.minLength}
            maxLength={props.maxLength}
            rows={
              typeof props.multiline === "number" ? props.multiline : undefined
            }
          />
        );
      }
      return (
        <SPolarisTextField
          {...common}
          autocomplete={props.autoComplete}
          minLength={props.minLength}
          maxLength={props.maxLength}
          prefix={props.prefix}
          suffix={props.suffix}
          icon={props.icon}
        />
      );
  }
}

// ── Select ─────────────────────────────────────────────────────────────────────────

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectOptionGroup {
  title: string;
  options: readonly SelectOption[];
}

export interface SelectProps extends BaseFieldProps {
  value: string;
  onValueChange?: (value: string) => void;
  /** Same array shape as Polaris React's `options` — flat, or grouped with `title`. */
  options: readonly (SelectOption | SelectOptionGroup)[];
  placeholder?: string;
}

const isGroup = (o: SelectOption | SelectOptionGroup): o is SelectOptionGroup =>
  "options" in o;

/**
 * Stands in for `value: ""` ("All statuses") on the element. `s-option` treats an empty value as
 * missing and reports the option's LABEL instead, which would then be sent to the API as a filter.
 */
const EMPTY_VALUE = "__empty__";

const renderOption = (o: SelectOption) => (
  <SOption key={o.value} value={o.value || EMPTY_VALUE} disabled={o.disabled}>
    {o.label}
  </SOption>
);

/**
 * Controlled like a native React `<select>`: after every render the element shows `value`.
 * React only writes a custom element's property when the prop CHANGES, so a pick the parent
 * rejects (e.g. a cancelled leave-confirmation) would otherwise stay on screen while state
 * still holds the old value. The parent re-renders to trigger the resync.
 */
export function Select({
  value,
  options,
  onValueChange,
  labelHidden,
  helpText,
  ...rest
}: SelectProps) {
  const ref = useRef<PolarisElement<"s-select">>(null);
  // Without an empty option, "" means "nothing chosen" and must stay "" so the placeholder shows.
  const hasEmptyOption = options
    .flatMap((o) => (isGroup(o) ? o.options : [o]))
    .some((o) => o.value === "");
  const elementValue = value === "" && hasEmptyOption ? EMPTY_VALUE : value;
  useLayoutEffect(() => {
    if (ref.current && ref.current.value !== elementValue)
      ref.current.value = elementValue;
  });

  return (
    <SPolarisSelect
      ref={ref}
      {...rest}
      value={elementValue}
      details={helpText}
      labelAccessibilityVisibility={labelVisibility(labelHidden)}
      onChange={
        onValueChange
          ? (event) => {
              const picked = event.currentTarget.value;
              onValueChange(picked === EMPTY_VALUE ? "" : picked);
            }
          : undefined
      }
    >
      {options.map((o) =>
        isGroup(o) ? (
          <SOptionGroup key={o.title} label={o.title}>
            {o.options.map(renderOption)}
          </SOptionGroup>
        ) : (
          renderOption(o)
        ),
      )}
    </SPolarisSelect>
  );
}

// ── Choice list (radio group / checkbox group) ─────────────────────────────────────

export interface ChoiceListChoice {
  label: ReactNode;
  value: string;
  helpText?: ReactNode;
  disabled?: boolean;
}

export interface ChoiceListProps extends Omit<BaseFieldProps, "required"> {
  choices: ChoiceListChoice[];
  selected: string[];
  onValueChange?: (selected: string[]) => void;
  /** Checkbox behaviour; the default is a radio group. */
  allowMultiple?: boolean;
}

export function ChoiceList({
  name,
  choices,
  selected,
  onValueChange,
  allowMultiple,
  labelHidden,
  helpText,
  ...rest
}: ChoiceListProps) {
  // s-choice-list warns without a name (it is the form field key), so fall back to a
  // unique one when the caller has no form field to name it after.
  const fallbackName = useId();
  return (
    <SPolarisChoiceList
      {...rest}
      name={name ?? fallbackName}
      multiple={allowMultiple}
      values={selected}
      details={helpText}
      labelAccessibilityVisibility={labelVisibility(labelHidden)}
      onChange={
        onValueChange
          ? (event: PolarisEvent<"s-choice-list">) =>
              onValueChange([...event.currentTarget.values])
          : undefined
      }
    >
      {choices.map((choice) => (
        <SChoice
          key={choice.value}
          value={choice.value}
          disabled={choice.disabled}
        >
          {choice.label}
          {choice.helpText ? (
            <span slot="details">{choice.helpText}</span>
          ) : null}
        </SChoice>
      ))}
    </SPolarisChoiceList>
  );
}

// ── Checkbox & switch ──────────────────────────────────────────────────────────────

export interface ToggleFieldProps extends BaseFieldProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

export function Checkbox({
  onCheckedChange,
  labelHidden,
  helpText,
  ...rest
}: ToggleFieldProps) {
  return (
    <SPolarisCheckbox
      {...rest}
      details={helpText}
      labelAccessibilityVisibility={labelVisibility(labelHidden)}
      onChange={
        onCheckedChange
          ? (event) => onCheckedChange(event.currentTarget.checked)
          : undefined
      }
    />
  );
}

/** For settings that apply immediately. Use Checkbox when the value is saved with a form. */
export function Switch({
  onCheckedChange,
  labelHidden,
  helpText,
  ...rest
}: ToggleFieldProps) {
  return (
    <SPolarisSwitch
      {...rest}
      details={helpText}
      labelAccessibilityVisibility={labelVisibility(labelHidden)}
      onChange={
        onCheckedChange
          ? (event) => onCheckedChange(event.currentTarget.checked)
          : undefined
      }
    />
  );
}
