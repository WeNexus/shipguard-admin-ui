import { useCallback, useEffect, useId, useState } from "react";
import type { ReactNode } from "react";
import {
  Collapsible,
  IconButton,
  Modal,
  SBadge,
  SBanner,
  SButton,
  SDivider,
  SHeading,
  SIcon,
  SParagraph,
  SSpinner,
  SStack,
  SText,
  STooltip,
  Select,
  TextField,
} from "../../../components/ui";
import { apiFetch } from "../../../lib/api-client";
import {
  CATEGORY_SELECT_OPTIONS,
  FEATURE_REQUESTS_PATH,
  PRIVACY_SELECT_OPTIONS,
  STATUS_SELECT_OPTIONS,
  TEAM_AUTHOR,
  errorText,
  formatDate,
  storeLabel,
  timeAgo,
  userLabel,
} from "../types";
import type {
  AdminFeatureRequest,
  AdminFeatureRequestComment,
  AdminFeatureRequestDetail,
  AdminStoreSummary,
  FeatureRequestCategory,
  FeatureRequestPrivacy,
  FeatureRequestStatus,
} from "../types";
import { AttachmentGallery, CommentBubble } from "./comment-bubble";

interface EditForm {
  title: string;
  description: string;
  category: FeatureRequestCategory;
  status: FeatureRequestStatus;
  privacy: FeatureRequestPrivacy;
}

const toForm = (row: AdminFeatureRequest): EditForm => ({
  title: row.title,
  description: row.description,
  category: row.category,
  status: row.status,
  privacy: row.privacy,
});

// PATCH only what changed, so the backend's audit log `fields` names what was actually edited.
const changedFields = (row: AdminFeatureRequest, form: EditForm) => {
  const patch: Partial<EditForm> = {};
  if (form.title.trim() !== row.title) patch.title = form.title.trim();
  if (form.description.trim() !== row.description)
    patch.description = form.description.trim();
  if (form.category !== row.category) patch.category = form.category;
  if (form.status !== row.status) patch.status = form.status;
  if (form.privacy !== row.privacy) patch.privacy = form.privacy;
  return patch;
};

const VISIBLE_COMMENTS = 5;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "?";

const commentAuthor = (comment: AdminFeatureRequestComment) =>
  comment.is_team
    ? TEAM_AUTHOR
    : (userLabel(comment.user) ?? storeLabel(comment.store) ?? "Merchant");

/** Subdued text with a tooltip; `interestFor` finds the tooltip by id, so each needs its own. */
const TextWithTip = ({ children, tip }: { children: string; tip: string }) => {
  const tipId = `tip-${useId().replace(/:/g, "")}`;
  return (
    <>
      <SText color="subdued" fontSize="small" interestFor={tipId}>
        {children}
      </SText>
      <STooltip id={tipId}>{tip}</STooltip>
    </>
  );
};

const StoreChip = ({ store }: { store: AdminStoreSummary | null }) =>
  storeLabel(store) ? (
    <span className="rounded-pui-badge bg-pui-hover px-1.5 py-0.5">
      <TextWithTip tip={store.domain}>{storeLabel(store)}</TextWithTip>
    </span>
  ) : null;

const DetailRow = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-2">
    <SText color="subdued">{label}</SText>
    <div className="min-w-0 break-words">
      <SText fontWeight="semibold">{children}</SText>
    </div>
  </div>
);

/** Edit, moderate and reply to one request. Opens when `id` is set. */
export function FeatureRequestDetailModal({
  id,
  onClose,
  onChanged,
}: {
  id: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [detail, setDetail] = useState<AdminFeatureRequestDetail | null>(null);
  const [form, setForm] = useState<EditForm | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reply, setReply] = useState("");
  const [posting, setPosting] = useState(false);
  const [removingCommentId, setRemovingCommentId] = useState<string | null>(
    null,
  );
  const [showAllComments, setShowAllComments] = useState(false);
  const [votersOpen, setVotersOpen] = useState(false);

  const load = useCallback(async (requestId: string, signal: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const row = await apiFetch<AdminFeatureRequestDetail>(
        `${FEATURE_REQUESTS_PATH}/${requestId}`,
        { signal },
      );
      if (signal.aborted) return;
      setDetail(row);
      setForm(toForm(row));
    } catch (e) {
      if (!signal.aborted) setError(errorText(e, "Could not load the request"));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setDetail(null);
    setForm(null);
    setConfirmDelete(false);
    setReply("");
    setShowAllComments(false);
    setVotersOpen(false);
    if (!id) return;
    const controller = new AbortController();
    void load(id, controller.signal);
    return () => controller.abort();
  }, [id, load]);

  const patch = detail && form ? changedFields(detail, form) : {};
  const dirty = Object.keys(patch).length > 0;
  const canSave = dirty && !!form?.title.trim() && !!form?.description.trim();
  const busy = saving || posting || removingCommentId !== null;

  const discard = () => {
    if (detail) setForm(toForm(detail));
  };

  const hiddenCount =
    detail && !showAllComments
      ? Math.max(0, detail.comments.length - VISIBLE_COMMENTS)
      : 0;
  const visibleComments = detail ? detail.comments.slice(hiddenCount) : [];

  const save = async () => {
    if (!detail || !canSave || busy) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await apiFetch<AdminFeatureRequest>(
        `${FEATURE_REQUESTS_PATH}/${detail.id}`,
        { method: "PATCH", body: patch },
      );
      setDetail((prev) => (prev ? { ...prev, ...updated } : prev));
      setForm(toForm(updated));
      onChanged();
    } catch (e) {
      setError(errorText(e, "Could not save the request"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!detail || busy) return;
    setSaving(true);
    setError(null);
    try {
      await apiFetch(`${FEATURE_REQUESTS_PATH}/${detail.id}`, {
        method: "DELETE",
      });
      onChanged();
      onClose();
    } catch (e) {
      setError(errorText(e, "Could not delete the request"));
    } finally {
      setSaving(false);
    }
  };

  const postReply = async () => {
    if (!detail || !reply.trim() || busy) return;
    setPosting(true);
    setError(null);
    try {
      const comment = await apiFetch<AdminFeatureRequestComment>(
        `${FEATURE_REQUESTS_PATH}/${detail.id}/comments`,
        { method: "POST", body: { body: reply.trim() } },
      );
      const next = {
        ...detail,
        comments: [...detail.comments, comment],
        comment_count: detail.comment_count + 1,
      };
      setDetail(next);
      onChanged();
      setReply("");
    } catch (e) {
      setError(errorText(e, "Could not post the reply"));
    } finally {
      setPosting(false);
    }
  };

  // Soft delete: the comment stays here, dimmed, but merchants stop seeing it.
  const removeComment = async (commentId: string) => {
    if (!detail || busy) return;
    setRemovingCommentId(commentId);
    setError(null);
    try {
      await apiFetch(
        `${FEATURE_REQUESTS_PATH}/${detail.id}/comments/${commentId}`,
        { method: "DELETE" },
      );
      const deletedAt = new Date().toISOString();
      const next = {
        ...detail,
        comments: detail.comments.map((comment) =>
          comment.id === commentId
            ? { ...comment, deleted: true, deleted_at: deletedAt }
            : comment,
        ),
        comment_count: Math.max(0, detail.comment_count - 1),
      };
      setDetail(next);
      onChanged();
    } catch (e) {
      setError(errorText(e, "Could not delete the comment"));
    } finally {
      setRemovingCommentId(null);
    }
  };

  return (
    <Modal open={!!id} onClose={onClose} size="large" title="Feature request">
      {error ? (
        <div className="pb-4">
          <SBanner tone="critical">{error}</SBanner>
        </div>
      ) : null}

      {loading || !detail || !form ? (
        <div className="flex min-h-60 items-center justify-center">
          {loading ? (
            <SSpinner size="large" accessibilityLabel="Loading" />
          ) : null}
        </div>
      ) : (
        // Cancels s-modal's own body padding (20px sides, 16px bottom), so the footer below
        // reaches the modal's edges.
        <div className="-mx-5 -mb-4">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_260px]">
            <div className="flex min-w-0 flex-col gap-4 px-5 pb-4">
              <TextField
                label="Title"
                autoComplete="off"
                maxLength={120}
                value={form.title}
                onValueChange={(title) => setForm({ ...form, title })}
              />
              <TextField
                label="Description"
                autoComplete="off"
                multiline={4}
                maxLength={2000}
                value={form.description}
                onValueChange={(description) =>
                  setForm({ ...form, description })
                }
              />
              {detail.attachments.length > 0 ? (
                <div>
                  <SParagraph>Attachments</SParagraph>
                  <AttachmentGallery urls={detail.attachments} />
                </div>
              ) : null}

              <SDivider />

              <SStack gap="small">
                <SStack direction="inline" gap="small-200" alignItems="center">
                  <SHeading>Conversation</SHeading>
                  <SBadge>{String(detail.comment_count)}</SBadge>
                </SStack>

                {hiddenCount > 0 ? (
                  <div>
                    <SButton
                      variant="tertiary"
                      icon="chevron-up"
                      onClick={() => setShowAllComments(true)}
                    >
                      {`Show ${hiddenCount} earlier ${hiddenCount === 1 ? "comment" : "comments"}`}
                    </SButton>
                  </div>
                ) : null}

                {detail.comments.length === 0 ? (
                  <SParagraph color="subdued">No comments yet.</SParagraph>
                ) : (
                  <div className="flex flex-col gap-4">
                    {visibleComments.map((comment) => (
                      <CommentBubble
                        key={comment.id}
                        avatarText={initials(commentAuthor(comment))}
                        isTeam={comment.is_team}
                        body={comment.body}
                        attachments={comment.attachments}
                        dimmed={comment.deleted}
                        header={
                          <>
                            <SText fontWeight="semibold">
                              {commentAuthor(comment)}
                            </SText>
                            {comment.is_team ? (
                              <SBadge tone="info">Team</SBadge>
                            ) : (
                              <StoreChip store={comment.store} />
                            )}
                            {comment.deleted ? <SBadge>Deleted</SBadge> : null}
                            <TextWithTip tip={formatDate(comment.created_at)}>
                              {timeAgo(comment.created_at)}
                            </TextWithTip>
                          </>
                        }
                        actions={
                          comment.deleted ? null : (
                            <IconButton
                              variant="tertiary"
                              tone="critical"
                              icon="delete"
                              label="Delete comment"
                              loading={removingCommentId === comment.id}
                              disabled={busy}
                              onClick={() => removeComment(comment.id)}
                            />
                          )
                        }
                      />
                    ))}
                  </div>
                )}

                <TextField
                  label={`Reply as the ${TEAM_AUTHOR}`}
                  labelHidden
                  placeholder="Write a reply..."
                  autoComplete="off"
                  multiline={3}
                  maxLength={1000}
                  value={reply}
                  onValueChange={setReply}
                />
                <div className="flex justify-end">
                  <SButton
                    onClick={postReply}
                    loading={posting}
                    disabled={!reply.trim() || busy}
                  >
                    Post reply
                  </SButton>
                </div>
              </SStack>
            </div>

            <div className="flex min-w-0 flex-col gap-4 border-t border-pui-border-subdued px-5 pb-4 pt-4 md:border-l md:border-t-0 md:pt-0">
              <Select
                label="Status"
                options={STATUS_SELECT_OPTIONS}
                value={form.status}
                onValueChange={(status) =>
                  setForm({ ...form, status: status as FeatureRequestStatus })
                }
              />
              <Select
                label="Category"
                options={CATEGORY_SELECT_OPTIONS}
                value={form.category}
                onValueChange={(category) =>
                  setForm({
                    ...form,
                    category: category as FeatureRequestCategory,
                  })
                }
              />

              <SDivider />

              <Select
                label="Privacy"
                options={PRIVACY_SELECT_OPTIONS.filter(
                  ({ value }) =>
                    value !== "REQUEST_OWNER_ONLY" || detail.store !== null,
                )}
                value={form.privacy}
                onValueChange={(privacy) =>
                  setForm({
                    ...form,
                    privacy: privacy as FeatureRequestPrivacy,
                  })
                }
                disabled={saving}
                helpText={
                  form.privacy === "ALL" && detail.privacy !== "ALL"
                    ? "Every store will be able to read this request and its existing comments."
                    : form.privacy === "REQUEST_OWNER_ONLY"
                      ? "The submitting store and ShipGuard admins can read this request and its comments."
                      : undefined
                }
              />

              <SDivider />

              <SStack gap="small-200">
                <SHeading>Details</SHeading>
                <DetailRow label="Store">
                  {detail.is_team
                    ? TEAM_AUTHOR
                    : (storeLabel(detail.store) ?? "—")}
                </DetailRow>
                <DetailRow label="Submitted by">
                  {userLabel(detail.user) ?? "—"}
                </DetailRow>
                <DetailRow label="Votes">
                  {detail.vote_count > 0 ? (
                    // A plain button: s-button cannot say whether its section is expanded.
                    <button
                      type="button"
                      aria-expanded={votersOpen}
                      aria-controls="feature-request-voters"
                      onClick={() => setVotersOpen((open) => !open)}
                      className="inline-flex items-center gap-0.5 rounded-pui-badge text-pui-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-pui-focus"
                    >
                      {detail.vote_count}
                      <SIcon
                        type={votersOpen ? "chevron-up" : "chevron-down"}
                        size="small"
                      />
                    </button>
                  ) : (
                    "0"
                  )}
                </DetailRow>
                <Collapsible id="feature-request-voters" open={votersOpen}>
                  <div className="flex flex-col gap-2 rounded-pui-control bg-pui-surface-subdued p-2">
                    {detail.votes.map((vote) => (
                      <div key={vote.id} className="flex flex-col">
                        <SText fontWeight="semibold">
                          {storeLabel(vote.store) ?? "Unknown store"}
                        </SText>
                        <SText color="subdued" fontSize="small">
                          {`${userLabel(vote.user) ?? "—"} · ${formatDate(vote.created_at)}`}
                        </SText>
                      </div>
                    ))}
                  </div>
                </Collapsible>
                <DetailRow label="Comments">{detail.comment_count}</DetailRow>
                <DetailRow label="Created">
                  {formatDate(detail.created_at)}
                </DetailRow>
                <DetailRow label="Status changed">
                  {formatDate(detail.status_changed_at)}
                </DetailRow>
              </SStack>
            </div>
          </div>

          <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-pui-border-subdued bg-pui-surface px-5 py-3">
            {confirmDelete ? (
              <div className="flex flex-wrap items-center gap-2">
                <SText tone="critical">
                  Delete with all votes and comments?
                </SText>
                <SButton
                  variant="primary"
                  tone="critical"
                  onClick={remove}
                  loading={saving}
                  disabled={busy}
                >
                  Yes, delete
                </SButton>
                <SButton
                  onClick={() => setConfirmDelete(false)}
                  disabled={saving}
                >
                  Cancel
                </SButton>
              </div>
            ) : (
              <SButton
                variant="tertiary"
                tone="critical"
                icon="delete"
                onClick={() => setConfirmDelete(true)}
                disabled={busy}
              >
                Delete request
              </SButton>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {dirty ? <SBadge tone="caution">Unsaved changes</SBadge> : null}
              <SButton onClick={discard} disabled={!dirty || saving}>
                Discard
              </SButton>
              <SButton
                variant="primary"
                onClick={save}
                loading={saving}
                disabled={!canSave || busy}
              >
                Save changes
              </SButton>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
