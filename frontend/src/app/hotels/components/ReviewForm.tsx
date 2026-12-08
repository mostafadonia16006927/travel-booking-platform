'use client';

import { useEffect, useState, type FormEvent } from 'react';

type ReviewFormProps = {
  initialRating?: number;
  initialComment?: string;
  submitLabel?: string;
  onSubmit: (values: { rating: number; comment: string }) => Promise<void>;
  onCancel?: () => void;
};

export default function ReviewForm({
  initialRating = 5,
  initialComment = '',
  submitLabel = 'Submit review',
  onSubmit,
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState(initialRating);
  const [comment, setComment] = useState(initialComment);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setRating(initialRating);
    setComment(initialComment);
  }, [initialRating, initialComment]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating < 1 || rating > 5) {
      setError('Choose a rating from 1 to 5.');
      return;
    }
    if (comment.length > 1000) {
      setError('Your comment must be 1,000 characters or fewer.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSubmit({ rating, comment: comment.trim() });
    } catch (err) {
      const e = err as { response?: { data?: { message?: string | string[] } }; message?: string };
      const message = e.response?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || e.message || 'Could not save your review.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900">{submitLabel}</h3>
      <label className="mt-4 block text-sm font-medium text-gray-700">
        Rating
        <select
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="mt-1 block w-full rounded-lg border border-gray-300 p-2.5"
        >
          {[5, 4, 3, 2, 1].map((value) => (
            <option key={value} value={value}>{value} / 5</option>
          ))}
        </select>
      </label>
      <label className="mt-4 block text-sm font-medium text-gray-700">
        Comment (optional)
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          rows={4}
          placeholder="Share your experience..."
          className="mt-1 block w-full rounded-lg border border-gray-300 p-3"
        />
      </label>
      <p className="mt-1 text-right text-xs text-gray-500">{comment.length}/1000</p>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-lg border border-gray-300 px-5 py-2.5 font-semibold text-gray-700">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
