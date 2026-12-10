import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import MovieCard from "./../components/MovieCard";
import Loading from "./../components/Loading";
import SearchField from "./../components/SearchField";
import PageHeader, { EmptyState, MOVIE_GRID, PAGE_PADDING } from "./../components/PageHeader";
import { useAppContext } from "./../context/AppContext";

const Movies = () => {
  const navigate = useNavigate();
  const { axios, shows, user, getToken } = useAppContext();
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

  // Remember settled searches (not every keystroke) to tune recommendations
  useEffect(() => {
    const trimmed = query.trim();
    if (!user || trimmed.length < 2) return;
    const timer = setTimeout(async () => {
      try {
        await axios.post(
          "/recommendations/search",
          { query: trimmed },
          { headers: { Authorization: `Bearer ${await getToken()}` } },
        );
      } catch {
        // Recommendations still work without this search
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [query, user, axios, getToken]);

  const handleQueryChange = (val) => {
    setQuery(val);
    if (val.trim()) {
      setSearchParams({ search: val });
    } else {
      setSearchParams({});
    }
  };

  if (shows.length === 0) {
    return (
      <div className={`${PAGE_PADDING} flex items-center justify-center`}>
        <EmptyState
          title="No shows scheduled yet"
          body="New showtimes are added regularly. See what's coming to theaters in the meantime."
          actionLabel="See upcoming releases"
          onAction={() => {
            navigate("/upcoming");
            scrollTo(0, 0);
          }}
        />
      </div>
    );
  }

  const trimmedQuery = query.trim();
  const summary =
    trimmedQuery && !searching && !notFound
      ? `${results.length} ${results.length === 1 ? "film matches" : "films match"} "${trimmedQuery}"`
      : `${shows.length} ${shows.length === 1 ? "film" : "films"} with upcoming showtimes`;

  return (
    <div className={PAGE_PADDING}>
      <PageHeader title="Now showing" summary={summary}>
        <SearchField
          value={query}
          onChange={handleQueryChange}
          label="Search movies"
          placeholder="Search by title"
        />
      </PageHeader>

      {searching ? (
        <Loading variant="cards" />
      ) : notFound || results.length === 0 ? (
        <EmptyState
          title={`Nothing showing called "${trimmedQuery}"`}
          body="Check the spelling, or clear the search to see every film."
          actionLabel="Clear search"
          onAction={() => handleQueryChange("")}
        />
      ) : (
        <div className={MOVIE_GRID}>
          {results.map((movie) => (
            <MovieCard movie={movie} key={movie._id} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Movies;
