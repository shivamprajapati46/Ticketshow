import { useEffect, useState } from "react";
import { StarIcon } from "lucide-react";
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
