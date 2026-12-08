
'use client';

export type ReviewItem = {
  _id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  userId?: string | {
    _id?: string;
    id?: string;
    name?: string;
  };
  bookingId?: string | {
    _id?: string;
  };
};

type ReviewListProps = {
  reviews: ReviewItem[];
  currentUserId?: string;
  onEdit: (review: ReviewItem) => void;
  onDelete: (reviewId: string) => void;
  deletingId?: string | null;
};

function getUserId(value: ReviewItem['userId']): string {
  if (typeof value === 'string') {
    return value;
  }

  return value?._id || value?.id || '';
}

function getReviewerName(value: ReviewItem['userId']): string {
  if (value && typeof value === 'object' && value.name) {
    return value.name;
  }

  return 'Guest';
}

export default function ReviewList({
  reviews,
  currentUserId,
  onEdit,
  onDelete,
  deletingId = null,
}: ReviewListProps) {
  if (reviews.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
        <h3 className="text-lg font-semibold text-gray-900">
          No reviews yet
        </h3>

        <p className="mt-2 text-sm text-gray-600">
          Be the first guest to share your experience at this hotel.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => {
        const isOwner =
          Boolean(currentUserId) &&
          getUserId(review.userId) === currentUserId;

        const safeRating = Math.max(
          0,
          Math.min(5, Math.round(Number(review.rating) || 0)),
        );

        const reviewDate = review.createdAt
          ? new Date(review.createdAt)
          : null;

        const formattedDate =
          reviewDate && !Number.isNaN(reviewDate.getTime())
            ? reviewDate.toLocaleDateString()
            : 'Date unavailable';

        return (
          <article
            key={review._id}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-gray-900">
                  {getReviewerName(review.userId)}
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  {formattedDate}
                </p>
              </div>

              <div
                className="flex items-center gap-2"
                aria-label={`${safeRating} out of 5 stars`}
              >
                <span className="text-yellow-500">
                  {'★'.repeat(safeRating)}
                  {'☆'.repeat(5 - safeRating)}
                </span>

                <span className="text-sm font-semibold text-gray-700">
                  {safeRating}/5
                </span>
              </div>
            </div>

            {review.comment ? (
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                {review.comment}
              </p>
            ) : (
              <p className="mt-4 text-sm italic text-gray-500">
                No written comment.
              </p>
            )}

            {isOwner && (
              <div className="mt-4 flex gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => onEdit(review)}
                  className="text-sm font-semibold text-blue-700 hover:text-blue-900"
                >
                  Edit review
                </button>

                <button
                  type="button"
                  onClick={() => onDelete(review._id)}
                  disabled={deletingId === review._id}
                  className="text-sm font-semibold text-red-700 hover:text-red-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingId === review._id
                    ? 'Deleting...'
                    : 'Delete review'}
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
