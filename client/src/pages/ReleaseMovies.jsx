import React, { useState } from "react";
import { SearchIcon, SparklesIcon, XIcon } from "lucide-react";
import MovieCard from "./../components/MovieCard";
import BlureCircle from "./../components/BlureCircle";
import { useAppContext } from "./../context/AppContext";

const ReleaseMovies = () => {
  const { shows } = useAppContext();
  const [search, setSearch] = useState("");

  const trimmed = search.trim().toLowerCase();
  const filteredShows = trimmed
    ? shows.filter(
        (m) =>
          m.title?.toLowerCase().includes(trimmed) ||
          m.genres?.some((g) => g.name?.toLowerCase().includes(trimmed)),
      )
    : shows;

  return shows.length > 0 ? (
    <div className="relative px-4 sm:px-6 lg:px-36 lg:py-32 py-24 overflow-hidden min-h-screen">
      <BlureCircle top="150px" left="-60px" />
      <BlureCircle bottom="120px" right="-60px" />

      <div className="flex flex-wrap items-end justify-between gap-4 my-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-medium">
            <SparklesIcon className="w-3.5 h-3.5" />
            Fresh In Cinemas
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white mt-2">
            Release Movies in Theater
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <SearchIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search released movies..."
            className="w-full pl-10 pr-9 py-2 rounded-full bg-white/5 border border-white/15 focus:border-primary text-sm text-white outline-none transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <XIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {filteredShows.length === 0 ? (
        <div className="py-20 text-center text-gray-400">
          No released movies found for "{search}".
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredShows.map((movie) => (
            <MovieCard movie={movie} key={movie._id} />
          ))}
        </div>
      )}
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center h-screen">
      <h1 className="text-3xl font-bold text-center">No movies Available</h1>
    </div>
  );
};

export default ReleaseMovies;
