import React from "react";
import { useNavigate } from "react-router-dom";
import { StarIcon } from "lucide-react";
import timeFormat from "./../lib/timeFormate";
import { useAppContext } from "./../context/AppContext";

// Poster-first card: the whole card opens the film, so there's no per-card button
// competing with the page's main action.
const MovieCard = ({ movie }) => {
  const navigate = useNavigate();
  const { image_base_url } = useAppContext();

  const year = movie.release_date ? new Date(movie.release_date).getFullYear() : null;
  const genres = movie.genres?.slice(0, 2).map((genre) => genre.name).join(", ");

  const goToMovie = () => {
    navigate(`/movies/${movie._id}`);
    scrollTo(0, 0);
  };

  return (
    <button
      type="button"
      onClick={goToMovie}
      className="group w-full text-left cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-beam"
    >
      <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-white/5">
        <img
          src={image_base_url + (movie.poster_path || movie.backdrop_path)}
          alt=""
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {movie.vote_average > 0 && (
          <span className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 theme-dark rounded-md bg-black/70 text-xs text-gray-100">
            <StarIcon className="w-3.5 h-3.5 text-tier-gold fill-tier-gold" aria-hidden="true" />
            <span className="tabular-nums">{movie.vote_average.toFixed(1)}</span>
            <span className="sr-only">rating</span>
          </span>
        )}
      </div>

      <h3 className="font-marquee mt-3 text-xl sm:text-2xl font-bold leading-[0.95] text-white text-balance group-hover:text-beam">
        {movie.title}
      </h3>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5 text-sm text-gray-400">
        {year && <span>{year}</span>}
        {genres && <span>{genres}</span>}
        {movie.runtime > 0 && <span>{timeFormat(movie.runtime)}</span>}
      </div>
    </button>
  );
};

export default MovieCard;
