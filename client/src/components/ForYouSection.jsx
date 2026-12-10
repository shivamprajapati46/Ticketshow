import { useCallback, useEffect, useState } from "react";
import { CheckIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import MovieCard from "./MovieCard";
import { MOVIE_GRID } from "./PageHeader";

const daysUntil = (date) => Math.max(0, Math.ceil((new Date(date) - Date.now()) / 86400000));

const releaseLabel = (date) => {
  const days = daysUntil(date);
  if (days === 0) return "Out today";
  if (days === 1) return "Out tomorrow";
  if (days < 30) return `In ${days} days`;
  return new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

// Recommendations built from the genres someone picks plus their bookings,
// favourites and searches. Logged-out visitors get a prompt instead.
const ForYouSection = () => {
  const { axios, user, getToken, openAuthModal, image_base_url } = useAppContext();
  const [data, setData] = useState(null);
  const [chosen, setChosen] = useState([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await axios.get("/recommendations", {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      if (data.success) {
        setData(data);
        setChosen(data.preferredGenres || []);
      }
    } catch {
      setData(null);
    }
  }, [axios, getToken]);

  useEffect(() => {
    if (user) load();
    else setData(null);
  }, [user, load]);

  const toggleGenre = async (id) => {
    const next = chosen.includes(id) ? chosen.filter((g) => g !== id) : [...chosen, id];
    setChosen(next);
    setSaving(true);
    try {
      await axios.put(
        "/recommendations/genres",
        { genres: next },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );
      await load();
    } catch {
      setChosen(chosen);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <section className="px-4 sm:px-8 md:px-16 lg:px-36 py-12">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <div>
            <h2 className="font-marquee text-3xl font-bold text-white">Picked for you</h2>
            <p className="mt-1 text-gray-300">
              Log in and we'll suggest films from the genres you like and what you book.
            </p>
          </div>
          <button
            type="button"
            onClick={openAuthModal}
            className="px-5 py-2.5 rounded-full bg-primary hover:bg-primary-dull text-on-accent font-medium transition cursor-pointer"
          >
            Log in for picks
          </button>
        </div>
      </section>
    );
  }

  if (!data) return null;

  return (
    <section className="px-4 sm:px-8 md:px-16 lg:px-36 py-20" aria-labelledby="for-you-heading">
      <h2 id="for-you-heading" className="font-marquee text-4xl sm:text-5xl font-bold text-white">
        Picked for you
      </h2>
      <p className="mt-2 text-gray-300 text-pretty" aria-live="polite">
        {data.reason}
      </p>

      <fieldset className="mt-6">
        <legend className="text-sm text-gray-400">
          Genres you like {saving && <span className="text-gray-500">(updating…)</span>}
        </legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {data.genres.map((genre) => {
            const on = chosen.includes(genre.id);
            return (
              <button
                key={genre.id}
                type="button"
                aria-pressed={on}
                disabled={saving}
                onClick={() => toggleGenre(genre.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-sm transition cursor-pointer disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam ${
                  on
                    ? "bg-primary border-primary text-on-accent"
                    : "border-white/15 text-gray-300 hover:border-white/40 hover:text-white"
                }`}
              >
                {on && <CheckIcon className="w-3.5 h-3.5" aria-hidden="true" />}
                {genre.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      {data.nowShowing.length > 0 && (
        <>
          <h3 className="mt-12 mb-6 font-marquee text-2xl sm:text-3xl font-bold text-white">
            Showing now
          </h3>
          <div className={MOVIE_GRID}>
            {data.nowShowing.map((movie) => (
              <MovieCard key={movie._id} movie={movie} />
            ))}
          </div>
        </>
      )}

      {data.comingSoon.length > 0 && (
        <>
          <h3 className="mt-14 mb-6 font-marquee text-2xl sm:text-3xl font-bold text-white">
            Coming soon you might like
          </h3>
          <ul className={MOVIE_GRID}>
            {data.comingSoon.map((movie) => (
              <li key={movie.id}>
                <img
                  src={image_base_url + movie.poster_path}
                  alt=""
                  loading="lazy"
                  className="w-full aspect-[2/3] rounded-lg object-cover bg-white/5"
                />
                <p className="mt-3 font-marquee text-xl font-bold leading-tight text-white text-balance">
                  {movie.title}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-gray-400">
                  <span>{releaseLabel(movie.release_date)}</span>
                  {movie.genres?.length > 0 && (
                    <span>{movie.genres.slice(0, 2).map((g) => g.name).join(", ")}</span>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};

export default ForYouSection;
