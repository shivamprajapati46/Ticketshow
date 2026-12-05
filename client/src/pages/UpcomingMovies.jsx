import React, { useEffect, useState } from "react";
import axios from "axios";
import { CalendarIcon } from "lucide-react";
import { useAppContext } from "./../context/AppContext";
import Loading from "./../components/Loading";
import { fullDate } from "../lib/dateFormat.js";
import BlureCircle from "./../components/BlureCircle";

const UpcomingMovies = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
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
  const filteredMovies = movies.filter((movie) => {
    const releaseDate = new Date(movie.release_date);
    return releaseDate >= today;
  });

  return (
    <div className="min-h-screen px-4 sm:px-6 lg:px-36 lg:py-32 py-24 bg-[#09090B] relative overflow-hidden">
      <BlureCircle top="200px" left="0px" />
      <BlureCircle bottom="150px" right="100px" />

      <h1 className="text-xl sm:text-2xl font-semibold my-6">Upcoming Movies</h1>

      {loading ? (
        <Loading variant="cards" />
      ) : filteredMovies.length === 0 ? (
        <p className="text-gray-400 text-center py-20">
          No upcoming movies found right now.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredMovies.map((movie) => {
            const imgPath = movie.backdrop_path || movie.poster_path;
            return (
              <div
                key={movie.id}
                className="flex flex-col bg-gray-800/80 border border-white/10 rounded-2xl overflow-hidden hover:-translate-y-1 hover:border-primary/40 transition duration-300"
              >
                <div className="relative aspect-video w-full bg-gray-900 overflow-hidden">
                  {imgPath ? (
                    <img
                      src={image_base_url + imgPath}
                      alt={movie.title}
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
                      No Image
                    </div>
                  )}
                </div>

                <div className="p-4 flex flex-col flex-1 justify-between gap-2">
                  <div>
                    <h2 className="font-semibold text-base text-white truncate">
                      {movie.title}
                    </h2>

                    <p className="flex items-center gap-1.5 text-xs text-primary mt-1">
                      <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{fullDate(movie.release_date)}</span>
                    </p>

                    <p className="text-xs text-gray-300 mt-2.5 leading-relaxed line-clamp-3">
                      {movie.overview || "No description available."}
                    </p>
                  </div>

                  <div className="pt-2 mt-1 border-t border-white/10 flex items-center justify-between text-[11px] text-gray-400">
                    <span className="px-2.5 py-0.5 rounded-full bg-primary/15 text-primary font-medium">
                      Coming Soon
                    </span>
                    {movie.popularity && (
                      <span>Popularity: {Math.round(movie.popularity)}</span>
                    )}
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
