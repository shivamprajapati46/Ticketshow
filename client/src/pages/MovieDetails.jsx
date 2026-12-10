import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Heart, StarIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import timeFormat from "./../lib/timeFormate";
import { fullDate } from "./../lib/dateFormat";
import MovieCard from "./../components/MovieCard";
import Loading from "./../components/Loading";
import AudienceReviews from "./../components/AudienceReviews";
import { useAppContext } from "./../context/AppContext";

const CAST_LIMIT = 10;
const RELATED_LIMIT = 5;

const languageName = (code) => {
  if (!code) return null;
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code);
  } catch {
    return code.toUpperCase();
  }
};

const MovieDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [show, setShow] = useState(null);
  const { shows, axios, getToken, user, fetchFavoriteMovies, favoriteMovies, image_base_url } =
    useAppContext();

  const getShow = async () => {
    try {
      const { data } = await axios.get(`/shows/${id}`);
      if (data.success) {
        setShow(data);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleFavorite = async () => {
    try {
      if (!user) return toast.error("Log in to save favorites");

      const { data } = await axios.post(
        "/users/update-favorite",
        { movieId: show.movie._id },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );

      if (data.success) {
        await fetchFavoriteMovies();
        toast.success(data.message);
      }
    } catch (error) {
      console.log("Favorite Error:", error);
    }
  };

  const goTo = (path) => {
    navigate(path);
    scrollTo(0, 0);
  };

  const bookSeats = () => {
    const dates = Object.keys(show.dateTime || {});
    if (dates.length === 0) {
      return toast.error("No showtimes are scheduled for this film yet");
    }
    goTo(`/movies/${id}/${dates[0]}`);
  };

  useEffect(() => {
    getShow();
  }, [id]);

  if (!show) {
    return <Loading />;
  }

  const { movie } = show;
  const isFavorite = Boolean(favoriteMovies.find((fav) => fav._id === id));
  const showtimeCount = Object.values(show.dateTime || {}).reduce((sum, times) => sum + times.length, 0);
  const language = languageName(movie.original_language);
  const relatedMovies = shows.filter((item) => item._id !== id).slice(0, RELATED_LIMIT);

  return (
    <div className="pb-24">
      {/* Backdrop, dimmed like a screen before the film starts */}
      <div className="relative h-[46vh] min-h-[300px] max-h-[520px] overflow-hidden">
        {movie.backdrop_path && (
          <img
            src={image_base_url + movie.backdrop_path}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-60"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-house via-house/60 to-house/30" />
      </div>

      <div className="relative -mt-40 sm:-mt-48 px-4 sm:px-8 md:px-16 lg:px-36">
        <div className="flex flex-col md:flex-row gap-8 md:gap-12">
          <img
            src={image_base_url + movie.poster_path}
            alt={`${movie.title} poster`}
            className="w-44 sm:w-56 md:w-64 aspect-[2/3] rounded-lg object-cover shadow-2xl shadow-black/60 shrink-0"
          />

          <div className="flex flex-col md:pt-24 min-w-0">
            <h1 className="font-marquee text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[0.9] text-on-accent text-balance">
              {movie.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-4 text-gray-300">
              {movie.vote_average > 0 && (
                <span className="flex items-center gap-1.5">
                  <StarIcon className="w-4 h-4 text-tier-gold fill-tier-gold" aria-hidden="true" />
                  <span className="tabular-nums">{movie.vote_average.toFixed(1)}</span>
                  <span className="text-gray-400">rating</span>
                </span>
              )}
              {movie.runtime > 0 && <span>{timeFormat(movie.runtime)}</span>}
              {movie.genres?.length > 0 && <span>{movie.genres.map((g) => g.name).join(", ")}</span>}
              {language && <span>{language}</span>}
              {movie.release_date && <span>Released {fullDate(movie.release_date)}</span>}
            </div>

            {movie.overview && (
              <p className="mt-5 max-w-2xl text-gray-300 leading-relaxed">{movie.overview}</p>
            )}

            <div className="flex flex-wrap items-center gap-3 mt-8">
              <button
                type="button"
                onClick={bookSeats}
                className="px-8 py-3 rounded-full bg-primary hover:bg-primary-dull text-on-accent font-medium transition cursor-pointer active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
              >
                Book seats
              </button>
              <button
                type="button"
                onClick={handleFavorite}
                aria-pressed={isFavorite}
                aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                className="w-12 h-12 flex items-center justify-center rounded-full border border-white/15 hover:border-white/40 transition-colors cursor-pointer active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
              >
                <Heart
                  className={`w-5 h-5 ${isFavorite ? "fill-rose-500 text-rose-500" : "text-gray-200"}`}
                  aria-hidden="true"
                />
              </button>
              {showtimeCount > 0 && (
                <span className="text-sm text-gray-400">
                  {showtimeCount} {showtimeCount === 1 ? "showtime" : "showtimes"} available
                </span>
              )}
            </div>
          </div>
        </div>

        {movie.casts?.length > 0 && (
          <section className="mt-20">
            <h2 className="font-marquee text-3xl sm:text-4xl font-bold text-white">Cast</h2>
            <ul className="mt-6 grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-x-4 gap-y-6">
              {movie.casts.slice(0, CAST_LIMIT).map((cast) => (
                <li key={cast.name} className="flex flex-col items-center text-center">
                  <img
                    src={image_base_url + cast.profile_path}
                    alt=""
                    loading="lazy"
                    className="w-20 h-20 rounded-full object-cover bg-white/5"
                  />
                  <p className="mt-2.5 text-sm text-gray-200 leading-snug">{cast.name}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <AudienceReviews movieId={movie._id} />

        {relatedMovies.length > 0 && (
          <section className="mt-20">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
              <h2 className="font-marquee text-3xl sm:text-4xl font-bold text-white">Also showing</h2>
              <button
                type="button"
                onClick={() => goTo("/movies")}
                className="py-2 text-sm text-gray-300 underline underline-offset-4 decoration-white/30 hover:decoration-white cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
              >
                See all movies
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-10">
              {relatedMovies.map((related) => (
                <MovieCard key={related._id} movie={related} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default MovieDetails;
