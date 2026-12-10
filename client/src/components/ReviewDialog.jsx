import { useEffect, useId, useRef, useState } from "react";
import { StarIcon, XIcon } from "lucide-react";

const RATING_WORDS = ["", "Poor", "Fair", "Good", "Great", "Loved it"];
const MAX_COMMENT = 500;

// Rating form for a film the person has watched. Stars are real radio buttons,
// so arrow keys and screen readers work without extra code.
const ReviewDialog = ({ booking, existing, onSubmit, onClose }) => {
  const [rating, setRating] = useState(existing?.rating || 0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState(existing?.comment || "");
  const [saving, setSaving] = useState(false);
  const firstStarRef = useRef(null);
  const ids = useId();
  const movie = booking.show?.movie;
  const shown = hovered || rating;

  useEffect(() => {
    firstStarRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating || saving) return;
    setSaving(true);
    const ok = await onSubmit({ bookingId: booking._id, rating, comment: comment.trim() });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${ids}-title`}
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl bg-surface border border-white/10 p-6"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <XIcon className="w-5 h-5" />
        </button>

        <h2 id={`${ids}-title`} className="font-marquee text-3xl font-bold leading-none text-white text-balance pr-8">
          Rate {movie?.title || "this film"}
        </h2>

        <fieldset className="mt-5">
          <legend className="text-sm text-gray-300">Your rating</legend>
          <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHovered(0)}>
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                onMouseEnter={() => setHovered(value)}
                className="relative cursor-pointer p-1 rounded-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-beam"
              >
                <input
                  ref={value === 1 ? firstStarRef : undefined}
                  type="radio"
                  name={`${ids}-rating`}
                  value={value}
                  checked={rating === value}
                  onChange={() => setRating(value)}
                  className="sr-only"
                />
                <StarIcon
                  aria-hidden="true"
                  className={`w-8 h-8 transition-colors ${
                    value <= shown ? "fill-amber-400 text-amber-400" : "text-gray-600"
                  }`}
                />
                <span className="sr-only">
                  {value} {value === 1 ? "star" : "stars"}, {RATING_WORDS[value]}
                </span>
              </label>
            ))}
            <span className="ml-2 text-sm text-gray-300 min-w-[4.5rem]" aria-hidden="true">
              {RATING_WORDS[shown]}
            </span>
          </div>
        </fieldset>

        <label htmlFor={`${ids}-comment`} className="block mt-5 text-sm text-gray-300">
          What did you think? <span className="text-gray-500">(optional)</span>
        </label>
        <textarea
          id={`${ids}-comment`}
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
          rows={4}
          placeholder="The story, the cast, the sound…"
          className="mt-2 w-full rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-beam/60 resize-none"
        />
        <p className="mt-1 text-right text-xs text-gray-500 tabular-nums">
          {comment.length}/{MAX_COMMENT}
        </p>

        <button
          type="submit"
          disabled={!rating || saving}
          className="mt-4 w-full py-2.5 rounded-full bg-primary hover:bg-primary-dull text-on-accent font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? "Posting…" : existing ? "Update review" : "Post review"}
        </button>
        {!rating && <p className="mt-2 text-center text-xs text-gray-400">Pick a star rating to post.</p>}
      </form>
    </div>
  );
};

export default ReviewDialog;
