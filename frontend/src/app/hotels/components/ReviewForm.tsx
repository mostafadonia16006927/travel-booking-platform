
'use client';

import { useState, type FormEvent } from 'react';

type ReviewFormProps = {
  initialRating?: number;
  initialComment?: string;
  submitLabel?: string;
  saving?: boolean;
  disabled?: boolean;
  onSubmit: (data: {
    rating: number;
    comment: string;
  }) => Promise<void>;
  onCancel?: () => void;
};

export default function ReviewForm({
  initialRating = 5,
  initialComment = '',
  submitLabel = 'Submit review',
  saving = false,
  disabled = false,
  onSubmit,
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState(initialRating);
  const [comment, setComment] = useState(initialComment);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setError('Please select a rating between 1 and 5.');
      return;
    }

    if (comment.length > 1000) {
      setError('Your comment cannot exceed 1000 characters.');
      return;
    }

    try {
      await onSubmit({
        rating,
        comment: comment.trim(),
      });
    } catch {
      setError('Could not submit your review. Please try again.');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <fieldset disabled={saving || disabled}>
        <legend className="mb-2 text-sm font-medium text-gray-700">
          Your rating
        </legend>

        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`Rate ${value} out of 5`}
              aria-pressed={rating === value}
              className={`text-3xl transition ${
                value <= rating
                  ? 'text-yellow-400'
                  : 'text-gray-300'
              }`}
            >
              ★
            </button>
          ))}

          <span className="ml-2 text-sm text-gray-600">
            {rating} / 5
          </span>
        </div>

        <label className="mt-4 block text-sm font-medium text-gray-700">
          Your comment (optional)
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            maxLength={1000}
            rows={4}
            placeholder="Share your experience at this hotel..."
            className="mt-2 block w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <p className="mt-1 text-right text-xs text-gray-500">
          {comment.length} / 1000 characters
        </p>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving || disabled}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
