import {
  Pagination,
  SButton,
  SEmptyState,
  SParagraph,
  SSection,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
} from "../../../components/ui";
import type { StateData } from "../index.tsx";
import { useMemo } from "react";
import type { UseStateData } from "../hooks/use-state-data.ts";
import { apiFetch } from "../../../lib/api-client";
import { formatDateTime } from "../util";

export function ReviewStatisticsData({
  formState,
}: {
  formState: UseStateData<StateData>;
}) {
  const { reviewData, loadError, currentPage } = formState.state;

  const paginationInfo = useMemo(() => {
    const totalPage = formState?.state?.reviewData?.totalPage;
    const currentPage = formState?.state?.currentPage;
    const hasNext = !!(totalPage && totalPage > currentPage);
    const hasPrevious = currentPage !== 1;

    const pagination: Record<string, any> = {};

    if (hasNext) {
      pagination.hasNext = true;
      pagination.onNext = () => {
        apiFetch("admin/api/review", { query: { page: currentPage + 1 } }).then(
          (res) => {
            formState.addChange({
              reviewData: res,
              currentPage: currentPage + 1,
            });
          },
        );
      };
    } else {
      pagination.hasNext = false;
      pagination.onNext = () => {};
    }

    if (hasPrevious) {
      pagination.hasPrevious = true;
      pagination.onPrevious = () => {
        apiFetch("admin/api/review", { query: { page: currentPage - 1 } }).then(
          (res) => {
            formState.addChange({
              reviewData: res,
              currentPage: currentPage - 1,
            });
          },
        );
      };
    } else {
      pagination.hasPrevious = false;
      pagination.onPrevious = () => {};
    }

    return pagination;
  }, [formState]);

  return (
    <SSection padding="none" accessibilityLabel="Reviews">
      <STable loading={!reviewData && !loadError}>
        <STableHeaderRow>
          <STableHeader listSlot="primary">Store</STableHeader>
          <STableHeader>Email</STableHeader>
          <STableHeader format="numeric">Initial Banner Review</STableHeader>
          <STableHeader format="numeric">Banner Clicked</STableHeader>
          <STableHeader>Last Showed At</STableHeader>
          <STableHeader>Feedback Message</STableHeader>
          <STableHeader>Action</STableHeader>
        </STableHeaderRow>
        <STableBody>
          {reviewData?.data.map((review) => (
            <STableRow key={review.storeId}>
              <STableCell>{review.Store.domain}</STableCell>
              <STableCell>{review?.merchantEmail || "N/A"}</STableCell>
              <STableCell>{review?.initialBannerReview || "N/A"}</STableCell>
              <STableCell>{review?.firstBannerClickCount || "N/A"}</STableCell>
              {/* Always one cell, even with no date: a skipped cell shifts every later column left. */}
              <STableCell>
                {formatDateTime(review?.lastShowedAt, "N/A")}
              </STableCell>
              <STableCell>{review?.feedbackMessage || "N/A"}</STableCell>
              <STableCell>
                <SButton
                  onClick={() => {
                    formState.addChange({ storeId: review.storeId });
                    formState.addChange({ showModal: true });
                  }}
                >
                  Details
                </SButton>
              </STableCell>
            </STableRow>
          ))}
        </STableBody>
      </STable>
      {reviewData?.data.length === 0 && (
        <SEmptyState heading="No reviews yet">
          <SParagraph slot="subheading">
            Stores that have seen the review banner will show here
          </SParagraph>
        </SEmptyState>
      )}
      <Pagination
        page={currentPage}
        totalPages={reviewData?.totalPage}
        hasPrevious={paginationInfo.hasPrevious}
        hasNext={paginationInfo.hasNext}
        onPrevious={paginationInfo.onPrevious}
        onNext={paginationInfo.onNext}
      />
    </SSection>
  );
}
