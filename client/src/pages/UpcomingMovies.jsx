import React, { useEffect, useState } from "react";
import axios from "axios";
import { CalendarIcon, SearchIcon, SparklesIcon, StarIcon } from "lucide-react";
import { useAppContext } from "./../context/AppContext";
import Loading from "./../components/Loading";
import { fullDate } from "../lib/dateFormat.js";
import BlureCircle from "./../components/BlureCircle";

const getDaysUntil = (dateStr) => {
  const diffMs = new Date(dateStr).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Releasing Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
};

const UpcomingMovies = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const { image_base_url } = useAppContext();

  useEffect(() => {
    const getUpcomingMovies = async () => {
      try {
        const res = await axios.get("/movies/upcoming");
        setMovies(res.data.movies || []);
      } catch (error) {
        console.error("Error fetching upcoming movies:", error);
      } finally {
        setLoading(false);
      }
    };

    getUpcomingMovies();
  }, []);

  const today = new Date();
  const upcomingOnly = movies.filter((movie) => {
    const releaseDate = new Date(movie.release_date);
    return releaseDate >= today;
  });

  const filteredMovies = search.trim()
    ? upcomingOnly.filter((m) =>
        m.title?.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : upcomingOnly;

  return (
    <div className="min-h-screen px-4 sm:px-6 lg:px-36 lg:py-32 py-24 relative overflow-hidden">
      <BlureCircle top="150px" left="-60px" />
      <BlureCircle bottom="120px" right="-60px" />

      {/* Header + Search */}
      <div className="flex flex-wrap items-end justify-between gap-4 my-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-medium">
            <SparklesIcon className="w-3.5 h-3.5" />
            Releasing Soon
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white mt-2">
            Upcoming Movies
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <SearchIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search upcoming movies..."
            className="w-full pl-10 pr-4 py-2 rounded-full bg-white/5 border border-white/15 focus:border-primary text-sm text-white outline-none transition"
          />
        </div>
      </div>

      {loading ? (
        <Loading variant="cards" />
      ) : filteredMovies.length === 0 ? (
        <div className="py-20 text-center text-gray-400">
          No upcoming movies found{search ? ` for "${search}"` : ""}.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredMovies.map((movie) => {
            const imgPath = movie.backdrop_path || movie.poster_path;
            return (
              <div
                key={movie.id}
                className="group flex flex-col bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden hover:-translate-y-1.5 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 transition duration-300"
              >
                <div className="relative aspect-video w-full bg-[#12131c] overflow-hidden">
                  {imgPath ? (
                    <img
                      src={image_base_url + imgPath}
                      alt={movie.title}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
                      No Image
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c12] via-transparent to-transparent opacity-80" />

                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-primary/85 backdrop-blur-sm text-[11px] font-medium text-white shadow">
                    {getDaysUntil(movie.release_date)}
                  </span>
                </div>

                <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-base text-white truncate">
                      {movie.title}
                    </h2>

                    <p className="flex items-center gap-1.5 text-xs text-violet-300 mt-1.5">
                      <CalendarIcon className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>{fullDate(movie.release_date)}</span>
                    </p>

                    <p className="text-xs text-gray-400 mt-2.5 leading-relaxed line-clamp-3">
                      {movie.overview || "No description available."}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-gray-400">
                    <span className="px-2.5 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-primary font-medium">
                      Coming Soon
                    </span>
                    <span className="flex items-center gap-1 text-gray-300">
                      <StarIcon className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      {movie.vote_average ? movie.vote_average.toFixed(1) : "N/A"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UpcomingMovies;
