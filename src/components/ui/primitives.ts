import type { ReactElement, RefAttributes } from "react";
import { createPolarisComponent as c } from "./internal/createPolarisComponent";
import type { PolarisComponentProps, PolarisElement } from "./internal/types";

/**
 * One wrapper per Polaris web component, 1:1 with the `s-*` tag and typed from its real
 * element class. Props and event names are exactly the ones in the Polaris docs
 * (https://shopify.dev/docs/api/app-home/polaris-web-components) — this layer only adds
 * types and one import path (see internal/createPolarisComponent.tsx).
 *
 * Form fields also come in friendlier forms (`onValueChange`, `options`, …) in ./fields.tsx;
 * the raw ones below stay available for anything those do not cover.
 */

// ── Layout & structure ─────────────────────────────────────────────────────────────
export const SPage = c("s-page", "Page");
export const SSection = c("s-section", "Section");
export const SBox = c("s-box", "Box");
export const SStack = c("s-stack", "Stack");
export const SGrid = c("s-grid", "Grid");
export const SGridItem = c("s-grid-item", "GridItem");
export const SDivider = c("s-divider", "Divider");
export const SQueryContainer = c("s-query-container", "QueryContainer");
export const SScrollBox = c("s-scroll-box", "ScrollBox");

// ── Typography ─────────────────────────────────────────────────────────────────────
export const SHeading = c("s-heading", "Heading");
export const SParagraph = c("s-paragraph", "Paragraph");
export const SText = c("s-text", "Text");
export const SOrderedList = c("s-ordered-list", "OrderedList");
export const SUnorderedList = c("s-unordered-list", "UnorderedList");
export const SListItem = c("s-list-item", "ListItem");

// ── Actions ────────────────────────────────────────────────────────────────────────
export const SButton = c("s-button", "Button");
export const SButtonGroup = c("s-button-group", "ButtonGroup");
export const SPressButton = c("s-press-button", "PressButton");
export const SLink = c("s-link", "Link");
export const SClickable = c("s-clickable", "Clickable");
export const SMenu = c("s-menu", "Menu");

// ── Feedback & status ──────────────────────────────────────────────────────────────
export const SBadge = c("s-badge", "Badge");
export const SBanner = c("s-banner", "Banner");
export const SSpinner = c("s-spinner", "Spinner");
export const SProgress = c("s-progress", "Progress");
export const SEmptyState = c("s-empty-state", "EmptyState");
export const SChip = c("s-chip", "Chip");
export const SClickableChip = c("s-clickable-chip", "ClickableChip");

// ── Media ──────────────────────────────────────────────────────────────────────────
export const SIcon = c("s-icon", "Icon");
export const SImage = c("s-image", "Image");
export const SThumbnail = c("s-thumbnail", "Thumbnail");
export const SAvatar = c("s-avatar", "Avatar");

// ── Overlays ───────────────────────────────────────────────────────────────────────
export const SPolarisModal = c("s-modal", "PolarisModal");
export const SPopover = c("s-popover", "Popover");
export const STooltip = c("s-tooltip", "Tooltip");

// ── Tables ─────────────────────────────────────────────────────────────────────────
export const STable = c("s-table", "Table");
export const STableHeaderRow = c("s-table-header-row", "TableHeaderRow");
export const STableHeader = c("s-table-header", "TableHeader");
export const STableBody = c("s-table-body", "TableBody");
export const STableRow = c("s-table-row", "TableRow");
export const STableCell = c("s-table-cell", "TableCell");

// ── Raw form controls (see ./fields.tsx for the value-first versions) ──────────────
export const SPolarisTextField = c("s-text-field", "PolarisTextField");
export const SPolarisTextArea = c("s-text-area", "PolarisTextArea");
export const SPolarisNumberField = c("s-number-field", "PolarisNumberField");
export const SPolarisMoneyField = c("s-money-field", "PolarisMoneyField");
export const SPolarisEmailField = c("s-email-field", "PolarisEmailField");
export const SPolarisUrlField = c("s-url-field", "PolarisUrlField");
export const SPolarisPasswordField = c(
  "s-password-field",
  "PolarisPasswordField",
);
export const SPolarisSearchField = c("s-search-field", "PolarisSearchField");
export const SPolarisColorField = c("s-color-field", "PolarisColorField");
export const SPolarisDateField = c("s-date-field", "PolarisDateField");
export const SPolarisSelect = c("s-select", "PolarisSelect");
export const SOption = c("s-option", "Option");
export const SOptionGroup = c("s-option-group", "OptionGroup");
export const SPolarisChoiceList = c("s-choice-list", "PolarisChoiceList");
export const SChoice = c("s-choice", "Choice");
export const SPolarisCheckbox = c("s-checkbox", "PolarisCheckbox");
export const SPolarisSwitch = c("s-switch", "PolarisSwitch");
export const SColorPicker = c("s-color-picker", "ColorPicker");
/**
 * `visibleMonths` is spelled out on top of the generated props. `s-date-picker` is declared
 * in the global HTMLElementTagNameMap by more than one Shopify package (the checkout/admin
 * extension typings declare their own, without it), and which declaration wins depends on
 * the order a type checker reads files in — so an editor can reject a prop the build accepts.
 */
export const DatePicker = c("s-date-picker", "DatePicker") as unknown as (
  props: PolarisComponentProps<"s-date-picker"> & {
    /** Months shown side by side; `'auto'` lets the picker decide from its width. */
    visibleMonths?: "auto" | "1" | "2";
  } & RefAttributes<PolarisElement<"s-date-picker">>,
) => ReactElement | null;

export const DropZone = c("s-drop-zone", "DropZone");
