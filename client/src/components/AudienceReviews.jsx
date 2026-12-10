import { useEffect, useState } from "react";
import { SparklesIcon, StarIcon, ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { fullDate } from "../lib/dateFormat";

const Stars = ({ rating }) => (
  <span className="flex" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((value) => (
      <StarIcon
        key={value}
        aria-hidden="true"
        className={`w-4 h-4 ${value <= rating ? "fill-amber-400 text-amber-400" : "text-gray-600"}`}
      />
    ))}
  </span>
);

// Matches the server's MIN_REVIEWS_FOR_SUMMARY
const MIN_REVIEWS_FOR_SUMMARY = 3;

const PhraseList = ({ label, phrases, icon, tone }) => {
  const Icon = icon;
  if (phrases.length === 0) return null;
  return (
    <div>
      <h4 className="sr-only">{label}</h4>
      <ul className="flex flex-wrap gap-2" aria-label={label}>
        {phrases.map((phrase) => (
          <li key={phrase} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs ${tone}`}>
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {phrase}
          </li>
        ))}
      </ul>
    </div>
  );
};

// Overview of the written reviews: AI-written when the server has a Gemini key,
// otherwise a built-in summary (labelled without "AI"). Loads after the reviews,
// so the page never waits on it, and renders nothing if none is available.
const AudienceSummary = ({ movieId }) => {
  const { axios } = useAppContext();
  const [state, setState] = useState({ loading: true, summary: null });

  useEffect(() => {
    let cancelled = false;
    axios
      .get(`/reviews/movie/${movieId}/summary`)
      .then(({ data }) => !cancelled && setState({ loading: false, summary: data.success ? data.summary : null }))
      .catch(() => !cancelled && setState({ loading: false, summary: null }));
    return () => {
      cancelled = true;
    };
  }, [axios, movieId]);

  if (state.loading) {
    return (
      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-5" aria-busy="true">
        <p className="text-sm text-gray-400">Summarizing what audiences said…</p>
        <div className="mt-3 h-3 w-3/4 rounded bg-white/10 motion-safe:animate-pulse" />
        <div className="mt-2 h-3 w-1/2 rounded bg-white/10 motion-safe:animate-pulse" />
      </div>
    );
  }

  const { summary } = state;
  if (!summary) return null;
  const isAi = summary.source === "ai";
  const reviewWord = summary.reviewCount === 1 ? "review" : "reviews";

  return (
    <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold text-white">Audiences say</h3>
        {isAi && (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full border border-white/15 text-xs text-gray-300">
            <SparklesIcon className="w-3.5 h-3.5" aria-hidden="true" />
            AI summary
          </span>
        )}
      </div>
      <p className="mt-2 text-base text-gray-200 leading-relaxed text-pretty max-w-[65ch]">{summary.text}</p>
      <div className="mt-4 flex flex-col gap-2">
        <PhraseList label="What people liked" phrases={summary.liked} icon={ThumbsUpIcon} tone="border-emerald-400/30 text-emerald-300" />
        <PhraseList label="Common complaints" phrases={summary.disliked} icon={ThumbsDownIcon} tone="border-red-400/30 text-red-300" />
      </div>
      <p className="mt-4 text-xs text-gray-500">
        {isAi
          ? `Written by AI from ${summary.reviewCount} ${reviewWord}. It can miss individual opinions.`
          : `Based on ${summary.reviewCount} ${reviewWord}.`}
      </p>
    </div>
  );
};

// Ratings from people who booked through TicketShow. Hidden until someone reviews.
const AudienceReviews = ({ movieId }) => {
  const { axios } = useAppContext();
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    axios
      .get(`/reviews/movie/${movieId}`)
      .then(({ data }) => !cancelled && data.success && setData(data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [axios, movieId]);

  if (!data || data.count === 0) return null;

  return (
    <section className="mt-20" aria-labelledby="audience-heading">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h2 id="audience-heading" className="font-marquee text-3xl sm:text-4xl font-bold text-white">
          From the audience
        </h2>
        <p className="flex items-center gap-1.5 text-gray-300">
          <StarIcon className="w-5 h-5 fill-amber-400 text-amber-400" aria-hidden="true" />
          <span className="font-semibold text-white tabular-nums">{data.average.toFixed(1)}</span>
          <span className="text-sm">
            from {data.count} {data.count === 1 ? "rating" : "ratings"}
          </span>
        </p>
      </div>

      {data.reviews.length >= MIN_REVIEWS_FOR_SUMMARY && <AudienceSummary movieId={movieId} />}

      {data.reviews.length > 0 && (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {data.reviews.map((review) => (
            <li key={review._id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-white">{review.userName}</p>
                <Stars rating={review.rating} />
              </div>
              <p className="mt-2 text-sm text-gray-300 leading-relaxed text-pretty">{review.comment}</p>
              <p className="mt-2 text-xs text-gray-500">{fullDate(review.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default AudienceReviews;
