import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
import {
  SButton,
  SParagraph,
  SPolarisModal,
  SStack,
  SText,
  STooltip,
} from "./primitives";
import type { PolarisElement, PolarisElementProps } from "./internal/types";

// ── Modal ──────────────────────────────────────────────────────────────────────────

export interface ModalAction {
  content: string;
  onAction?: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** Critical tone — deletes, discards. */
  destructive?: boolean;
}

export interface ModalProps {
  open: boolean;
  /** Fired when the merchant dismisses it (close button, Escape, backdrop). */
  onClose: () => void;
  title: string;
  size?: PolarisElementProps<"s-modal">["size"];
  primaryAction?: ModalAction;
  secondaryActions?: ModalAction[];
  children?: ReactNode;
  id?: string;
}

/**
 * `s-modal` with the controlled `open` API Polaris React had. The web component is opened
 * with commands or `showOverlay()`, not a prop; this keeps the app's `open` state as the
 * source of truth and mirrors it onto the element, so existing call sites migrate without
 * rewriting their state.
 */
export function Modal({
  open,
  onClose,
  title,
  size,
  primaryAction,
  secondaryActions = [],
  children,
  id,
}: ModalProps) {
  const ref = useRef<PolarisElement<"s-modal">>(null);
  // Mirrors `open` as of the last effect. `hide` fires for EVERY close — including the one
  // this effect triggers when the parent sets open=false — but `onClose` must mean "the
  // merchant dismissed it", as it did in Polaris React. A hide while this is already false
  // is our own echo, so it is not reported.
  const openRef = useRef(open);
  // Counts dismissals. `s-modal` hides itself before `onClose` runs, so a parent that refuses to
  // close (an uninstall in progress) leaves `open` true with nothing on screen. Bumping this
  // together with `onClose` re-runs the effect in the same render: still open → shown again.
  const [dismissals, setDismissals] = useState(0);
  const generatedId = useId();
  const modalId = id ?? `modal-${generatedId.replace(/:/g, "")}`;

  useEffect(() => {
    openRef.current = open;
    // polaris-2.js loads synchronously in index.html, so the element is already defined here.
    if (open) ref.current?.showOverlay();
    else ref.current?.hideOverlay();
  }, [open, dismissals]);

  const handleHide = () => {
    if (!openRef.current) return;
    openRef.current = false;
    onClose();
    setDismissals((count) => count + 1);
  };

  return (
    <SPolarisModal
      ref={ref}
      id={modalId}
      heading={title}
      size={size}
      onHide={handleHide}
    >
      {children}

      {primaryAction && (
        <SButton
          slot="primary-action"
          variant="primary"
          tone={primaryAction.destructive ? "critical" : "auto"}
          loading={primaryAction.loading}
          disabled={primaryAction.disabled}
          onClick={primaryAction.onAction}
        >
          {primaryAction.content}
        </SButton>
      )}

      {secondaryActions.map((action) => (
        <SButton
          key={action.content}
          slot="secondary-actions"
          tone={action.destructive ? "critical" : "auto"}
          loading={action.loading}
          disabled={action.disabled}
          onClick={action.onAction}
        >
          {action.content}
        </SButton>
      ))}
    </SPolarisModal>
  );
}

// ── Discard confirmation ───────────────────────────────────────────────────────────

export interface DiscardChangesModalProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** "Discard all unsaved changes?" — asked before a save bar or window Discard resets a form. */
export function DiscardChangesModal({
  open,
  onConfirm,
  onCancel,
}: DiscardChangesModalProps) {
  return (
    <Modal
      open={open}
      // Escape / the close button dismiss it without either button, which is a cancel.
      onClose={onCancel}
      title="Discard all unsaved changes"
      primaryAction={{
        content: "Discard changes",
        destructive: true,
        onAction: onConfirm,
      }}
      secondaryActions={[{ content: "Continue editing", onAction: onCancel }]}
    >
      <SParagraph>
        If you discard changes, you’ll delete any edits you made since you last
        saved.
      </SParagraph>
    </Modal>
  );
}

// ── Pagination ─────────────────────────────────────────────────────────────────────

export interface PaginationProps {
  page: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

/** "‹ Page 2 of 5 ›" under a server-paginated table. */
export function Pagination({
  page,
  totalPages,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
}: PaginationProps) {
  return (
    <SStack
      direction="inline"
      alignItems="center"
      justifyContent="center"
      gap="small"
      padding="base"
    >
      <SButton
        icon="chevron-left"
        accessibilityLabel="Previous page"
        disabled={!hasPrevious}
        onClick={onPrevious}
      />
      <SText>{`Page ${page} of ${totalPages || 1}`}</SText>
      <SButton
        icon="chevron-right"
        accessibilityLabel="Next page"
        disabled={!hasNext}
        onClick={onNext}
      />
    </SStack>
  );
}

// ── Icon button with tooltip ───────────────────────────────────────────────────────

export interface IconButtonProps {
  icon: NonNullable<PolarisElementProps<"s-button">["icon"]>;
  /** Tooltip text AND the accessible name — an icon-only button needs both. */
  label: string;
  onClick?: () => void;
  tone?: PolarisElementProps<"s-button">["tone"];
  variant?: PolarisElementProps<"s-button">["variant"];
  disabled?: boolean;
  loading?: boolean;
}

/**
 * Icon-only button with its tooltip wired up. `interestFor` links the two by id, so the id
 * is generated here rather than left for each call site to invent and keep unique.
 */
export function IconButton({
  icon,
  label,
  onClick,
  tone,
  variant,
  disabled,
  loading,
}: IconButtonProps) {
  const tooltipId = `tip-${useId().replace(/:/g, "")}`;
  return (
    <>
      <SButton
        icon={icon}
        accessibilityLabel={label}
        interestFor={tooltipId}
        tone={tone}
        variant={variant}
        disabled={disabled}
        loading={loading}
        onClick={onClick}
      />
      <STooltip id={tooltipId}>{label}</STooltip>
    </>
  );
}
