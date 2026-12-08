'use client';

export type ReviewItem = {
  _id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  userId?: string | { _id?: string };
  bookingId?: string | { _id?: string };
};

type ReviewListProps = {
  reviews: ReviewItem[];
  currentUserId?: string;
  onEdit?: (review: ReviewItem) => void;
  onDelete?: (review: ReviewItem) => void;
  deletingId?: string | null;
};

function idOf(value: ReviewItem['userId']) {
  if (!value) return '';
  return typeof value === 'string' ? value : value._id || '';
}

export default function ReviewList({
  reviews,
  currentUserId,
  onEdit,
  onDelete,
  deletingId,
}: ReviewListProps) {
  if (reviews.length === 0) {
    return <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-600">No reviews yet for this hotel.</div>;
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => {
        const isMine = Boolean(currentUserId && idOf(review.userId) === currentUserId);
        return (
          <article key={review._id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-gray-900">Rating: {review.rating}/5</p>
                <p className="text-xs text-gray-500">
                  {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : 'Date unavailable'}
                </p>
              </div>
              {isMine && (
                <div className="flex gap-2">
                  {onEdit && (
                    <button type="button" onClick={() => onEdit(review)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700">
                      Edit
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(review)}
                      disabled={deletingId === review._id}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 disabled:opacity-50"
                    >
                      {deletingId === review._id ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                </div>
              )}
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">
              {review.comment?.trim() || 'No written comment.'}
            </p>
          </article>
        );
      })}
    </div>
  );
}
