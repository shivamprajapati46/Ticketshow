import React from "react";
import { useNavigate } from "react-router-dom";
import { StarIcon } from "lucide-react";
import { useAppContext } from "./../context/AppContext";
import timeFormat from "./../lib/timeFormate";

const LISTING_LIMIT = 6;

const ListingRow = ({ movie, imageBaseUrl, onOpen }) => {
  const year = movie.release_date ? new Date(movie.release_date).getFullYear() : null;
  const genres = movie.genres?.slice(0, 2).map((g) => g.name).join(", ");

  return (
    <li className="group flex items-center gap-4 sm:gap-5 py-4 border-t border-white/10">
      <button
        type="button"
        onClick={onOpen}
        className="shrink-0 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
        aria-label={`${movie.title} details`}
      >
        <img
          src={imageBaseUrl + (movie.poster_path || movie.backdrop_path)}
          alt=""
          loading="lazy"
          className="w-16 h-24 sm:w-20 sm:h-[120px] rounded-md object-cover bg-white/5"
        />
      </button>

      <div className="min-w-0 flex-1">
        <h3 className="font-marquee text-2xl sm:text-3xl font-bold leading-[0.95] text-white text-balance">
          {movie.title}
        </h3>
        <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-2 text-sm text-gray-400">
          {year && <span>{year}</span>}
          {genres && <span>{genres}</span>}
          {movie.runtime > 0 && <span>{timeFormat(movie.runtime)}</span>}
          {movie.vote_average > 0 && (
            <span className="flex items-center gap-1 text-gray-300">
              <StarIcon className="w-3.5 h-3.5 text-tier-gold fill-tier-gold" aria-hidden="true" />
              <span className="tabular-nums">{movie.vote_average.toFixed(1)}</span>
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="shrink-0 px-4 sm:px-5 py-2 rounded-full border border-white/15 text-sm text-gray-200 hover:bg-primary hover:border-primary hover:text-on-accent transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
      >
        Book seats
      </button>
    </li>
  );
};

const FeaturedSection = () => {
  const navigate = useNavigate();
  const { shows, image_base_url } = useAppContext();

  const goTo = (path) => {
    navigate(path);
    scrollTo(0, 0);
  };

  const listings = shows.slice(0, LISTING_LIMIT);

  return (
    <section className="px-4 sm:px-8 md:px-16 lg:px-36 py-20">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
        <h2 className="font-marquee text-4xl sm:text-5xl font-bold text-white">Now showing</h2>
        <button
          type="button"
          onClick={() => goTo("/movies")}
          className="py-2 text-sm text-gray-300 underline underline-offset-4 decoration-white/30 hover:decoration-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam rounded"
        >
          See all {shows.length > 0 ? shows.length : ""} movies
        </button>
      </div>

      {listings.length > 0 ? (
        <ul className="grid grid-cols-1 lg:grid-cols-2 gap-x-12">
          {listings.map((movie) => (
            <ListingRow
              key={movie._id}
              movie={movie}
              imageBaseUrl={image_base_url}
              onOpen={() => goTo(`/movies/${movie._id}`)}
            />
          ))}
        </ul>
      ) : (
        <div className="border-t border-white/10 py-10 text-gray-400">
          No shows are scheduled yet. Check{" "}
          <button
            type="button"
            onClick={() => goTo("/upcoming")}
            className="text-white underline underline-offset-4 cursor-pointer"
          >
            upcoming releases
          </button>{" "}
          to see what's coming.
        </div>
      )}
    </section>
  );
};

export default FeaturedSection;
