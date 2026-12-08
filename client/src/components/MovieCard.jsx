import React from "react";
import { useNavigate } from "react-router-dom";
import { StarIcon } from "lucide-react";
import timeFormat from "./../lib/timeFormate";
import { useAppContext } from "./../context/AppContext";

const MovieCard = ({ movie }) => {
  const navigate = useNavigate();
  const { image_base_url } = useAppContext();

  const goToMovie = () => {
    navigate(`/movies/${movie._id}`);
    scrollTo(0, 0);
  };

  return (
    <div className="flex flex-col justify-between p-3 bg-white/[0.04] border border-white/10 rounded-2xl hover:-translate-y-1 hover:border-primary/50 transition duration-300 w-full max-w-xs sm:max-w-sm md:max-w-[400px] mx-auto h-full gap-2">
      <div className="relative overflow-hidden rounded-xl">
        <img
          onClick={goToMovie}
          src={image_base_url + movie.backdrop_path}
          alt={movie.title}
          className="h-40 sm:h-48 md:h-56 w-full object-cover object-center cursor-pointer hover:scale-105 transition duration-300"
        />
        <span className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/75 backdrop-blur-sm text-xs text-gray-200 border border-white/10">
          <StarIcon className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
          {movie.vote_average?.toFixed(1)}
        </span>
      </div>

      <div>
        <p className="font-semibold mt-1 text-sm sm:text-base text-white truncate">
          {movie.title}
        </p>

        <p className="text-xs text-gray-400 mt-1 leading-tight truncate">
          {new Date(movie.release_date).getFullYear()} •{" "}
          {movie.genres
            ?.slice(0, 2)
            .map((genre) => genre.name)
            .join(" | ")}{" "}
          • {timeFormat(movie.runtime)}
        </p>
      </div>

      <button
        onClick={goToMovie}
        className="w-full mt-2 py-2 text-xs sm:text-sm bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer"
      >
        Book Tickets
      </button>
    </div>
  );
};

export default MovieCard;
