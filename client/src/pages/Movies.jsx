import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SearchIcon, SparklesIcon, XIcon } from "lucide-react";
import MovieCard from "./../components/MovieCard";
import BlureCircle from "./../components/BlureCircle";
import Loading from "./../components/Loading";
import { useAppContext } from "./../context/AppContext";

const Movies = () => {
  const { axios, shows } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("search") || "");
  const [results, setResults] = useState(shows);
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setQuery(searchParams.get("search") || "");
  }, [searchParams]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(shows);
      setNotFound(false);
      setSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const { data } = await axios.get("/shows/search", {
          params: { q: trimmed },
        });
        if (data.success) {
          setResults(data.shows || []);
          setNotFound(!data.found);
        }
      } catch (err) {
        console.error("Movie search error:", err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, shows, axios]);

  const handleQueryChange = (val) => {
    setQuery(val);
    if (val.trim()) {
      setSearchParams({ search: val });
    } else {
      setSearchParams({});
    }
  };

  return shows.length > 0 ? (
    <div className="relative px-4 sm:px-6 lg:px-36 lg:py-32 py-24 overflow-hidden min-h-screen">
      <BlureCircle top="150px" left="-60px" />
      <BlureCircle bottom="120px" right="-60px" />

      <div className="flex flex-wrap items-end justify-between gap-4 my-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-medium">
            <SparklesIcon className="w-3.5 h-3.5" />
            Now In Theaters
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white mt-2">
            Now Showing
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <SearchIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Search movie by name..."
            className="w-full pl-10 pr-9 py-2 rounded-full bg-white/5 border border-white/15 focus:border-primary text-sm text-white outline-none transition"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <XIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {searching ? (
        <Loading variant="cards" />
      ) : notFound || results.length === 0 ? (
        <div className="py-20 text-center text-gray-400">
          Movie not found for "{query}".
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {results.map((movie) => (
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

export default Movies;
