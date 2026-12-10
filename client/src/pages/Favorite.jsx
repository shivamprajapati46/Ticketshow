import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import MovieCard from "./../components/MovieCard";
import SearchField from "./../components/SearchField";
import PageHeader, { EmptyState, MOVIE_GRID, PAGE_PADDING } from "./../components/PageHeader";
import { useAppContext } from "./../context/AppContext";

const Favorite = () => {
  const navigate = useNavigate();
  const { favoriteMovies } = useAppContext();
  const [search, setSearch] = useState("");

  const trimmed = search.trim().toLowerCase();
  const filteredFavorites = trimmed
    ? favoriteMovies.filter(
        (m) =>
          m.title?.toLowerCase().includes(trimmed) ||
          m.genres?.some((g) => g.name?.toLowerCase().includes(trimmed)),
      )
    : favoriteMovies;

  if (favoriteMovies.length === 0) {
    return (
      <div className={`${PAGE_PADDING} flex items-center justify-center`}>
        <EmptyState
          title="No favorites yet"
          body="Tap the heart on any film's page to keep it here."
          actionLabel="Browse movies"
          onAction={() => {
            navigate("/movies");
            scrollTo(0, 0);
          }}
        />
      </div>
    );
  }

  return (
    <div className={PAGE_PADDING}>
      <PageHeader
        title="Favorites"
        summary={`${favoriteMovies.length} saved ${favoriteMovies.length === 1 ? "film" : "films"}`}
      >
        <SearchField
          value={search}
          onChange={setSearch}
          label="Search favorites"
          placeholder="Search by title or genre"
        />
      </PageHeader>

      {filteredFavorites.length === 0 ? (
        <EmptyState
          title={`No favorites match "${search.trim()}"`}
          actionLabel="Clear search"
          onAction={() => setSearch("")}
        />
      ) : (
        <div className={MOVIE_GRID}>
          {filteredFavorites.map((movie) => (
            <MovieCard movie={movie} key={movie._id} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Favorite;
