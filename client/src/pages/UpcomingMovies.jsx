import React, { useEffect, useState } from "react";
import axios from "axios";
import { StarIcon } from "lucide-react";
import { useAppContext } from "./../context/AppContext";
import Loading from "./../components/Loading";
import SearchField from "./../components/SearchField";
import PageHeader, { EmptyState, MOVIE_GRID, PAGE_PADDING } from "./../components/PageHeader";
import { fullDate } from "../lib/dateFormat.js";

const getDaysUntil = (dateStr) => {
  const diffMs = new Date(dateStr).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Out today";
  if (days === 1) return "Out tomorrow";
  return `In ${days} days`;
};

const UpcomingCard = ({ movie, imageBaseUrl }) => {
  const imgPath = movie.poster_path || movie.backdrop_path;

  return (
    <article>
      <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-white/5">
        {imgPath ? (
          <img src={imageBaseUrl + imgPath} alt="" loading="lazy" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-4 text-center text-sm text-gray-500">
            No poster yet
          </div>
        )}
        <span className="absolute top-2 left-2 px-2 py-0.5 theme-dark rounded-md bg-black/75 text-xs text-gray-100">
          {getDaysUntil(movie.release_date)}
        </span>
      </div>

      <h2 className="font-marquee mt-3 text-xl sm:text-2xl font-bold leading-[0.95] text-white text-balance">
        {movie.title}
      </h2>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5 text-sm text-gray-400">
        <span>{fullDate(movie.release_date)}</span>
        {movie.vote_average > 0 && (
          <span className="flex items-center gap-1 text-gray-300">
            <StarIcon className="w-3.5 h-3.5 text-tier-gold fill-tier-gold" aria-hidden="true" />
            <span className="tabular-nums">{movie.vote_average.toFixed(1)}</span>
            <span className="sr-only">rating</span>
          </span>
        )}
      </div>
      {movie.overview && (
        <p className="mt-2 text-sm text-gray-400 leading-relaxed line-clamp-3">{movie.overview}</p>
      )}
    </article>
  );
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
  const upcomingOnly = movies.filter((movie) => new Date(movie.release_date) >= today);

  const trimmed = search.trim().toLowerCase();
  const filteredMovies = trimmed
    ? upcomingOnly.filter((m) => m.title?.toLowerCase().includes(trimmed))
    : upcomingOnly;

  return (
    <div className={PAGE_PADDING}>
      <PageHeader
        title="Coming soon"
        summary={
          loading
            ? "Loading release dates"
            : `${upcomingOnly.length} ${upcomingOnly.length === 1 ? "film" : "films"} on the way to theaters`
        }
      >
        <SearchField
          value={search}
          onChange={setSearch}
          label="Search upcoming movies"
          placeholder="Search by title"
        />
      </PageHeader>

      {loading ? (
        <Loading variant="cards" />
      ) : filteredMovies.length === 0 ? (
        search.trim() ? (
          <EmptyState
            title={`No upcoming films match "${search.trim()}"`}
            actionLabel="Clear search"
            onAction={() => setSearch("")}
          />
        ) : (
          <EmptyState
            title="No release dates announced"
            body="New releases show up here as soon as their dates are confirmed."
          />
        )
      ) : (
        <div className={MOVIE_GRID}>
          {filteredMovies.map((movie) => (
            <UpcomingCard key={movie.id} movie={movie} imageBaseUrl={image_base_url} />
          ))}
        </div>
      )}
    </div>
  );
};

export default UpcomingMovies;
