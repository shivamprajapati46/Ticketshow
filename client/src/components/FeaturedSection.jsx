import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, SparklesIcon } from "lucide-react";
import BlureCircle from "./BlureCircle";
import MovieCard from "./MovieCard";
import { useAppContext } from "./../context/AppContext";

const FeaturedSection = () => {
  const navigate = useNavigate();
  const { shows } = useAppContext();

  const goToMovies = () => {
    navigate("/movies");
    scrollTo(0, 0);
  };

  return (
    <section className="relative px-4 sm:px-6 lg:px-36 py-16 overflow-hidden">
      <BlureCircle top="0" right="-80px" />

      <div className="flex flex-wrap items-end justify-between gap-4 pb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-medium">
            <SparklesIcon className="w-3.5 h-3.5" />
            Now In Theaters
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold text-white mt-2">
            Now Showing
          </h2>
        </div>

        <button
          type="button"
          onClick={goToMovies}
          className="group flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 hover:border-primary/50 text-sm text-gray-200 transition cursor-pointer"
        >
          View All
          <ArrowRight className="group-hover:translate-x-0.5 transition w-4 h-4 text-primary" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {shows.slice(0, 4).map((movie) => (
          <MovieCard key={movie._id} movie={movie} />
        ))}
      </div>

      <div className="flex justify-center mt-12">
        <button
          type="button"
          onClick={goToMovies}
          className="flex items-center gap-2 px-8 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer shadow-lg shadow-primary/30 active:scale-95"
        >
          Show More Movies
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};

export default FeaturedSection;
