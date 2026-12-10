import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import MovieCard from "./../components/MovieCard";
import SearchField from "./../components/SearchField";
import PageHeader, { EmptyState, MOVIE_GRID, PAGE_PADDING } from "./../components/PageHeader";
import { useAppContext } from "./../context/AppContext";

const ReleaseMovies = () => {
  const navigate = useNavigate();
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

  if (shows.length === 0) {
    return (
      <div className={`${PAGE_PADDING} flex items-center justify-center`}>
        <EmptyState
          title="No releases in theaters yet"
          body="Check upcoming releases to see what's on the way."
          actionLabel="See upcoming releases"
          onAction={() => {
            navigate("/upcoming");
            scrollTo(0, 0);
          }}
        />
      </div>
    );
  }

  return (
    <div className={PAGE_PADDING}>
      <PageHeader
        title="New releases"
        summary={`${shows.length} ${shows.length === 1 ? "film" : "films"} now in theaters`}
      >
        <SearchField
          value={search}
          onChange={setSearch}
          label="Search new releases"
          placeholder="Search by title or genre"
        />
      </PageHeader>

      {filteredShows.length === 0 ? (
        <EmptyState
          title={`No releases match "${search.trim()}"`}
          actionLabel="Clear search"
          onAction={() => setSearch("")}
        />
      ) : (
        <div className={MOVIE_GRID}>
          {filteredShows.map((movie) => (
            <MovieCard movie={movie} key={movie._id} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ReleaseMovies;
