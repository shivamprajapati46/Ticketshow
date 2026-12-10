import { CURRENCY } from "../../lib/currency";
import React, { useEffect, useState } from "react";
import { RotateCcwIcon } from "lucide-react";
import Loading from "./../../components/Loading";
import Title from "./../../components/admin/Title";
import { dateFormate } from "./../../lib/dateFormat";
import { useAppContext } from "./../../context/AppContext";

const ListShows = () => {
  const currency = CURRENCY;

  const { axios, getToken, user } = useAppContext();
  const [shows, setShows] = useState([]);
  const [movies, setMovies] = useState([]);
  const [movieId, setMovieId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);

  const getAllShows = async () => {
    try {
      const params = {};
      if (movieId) params.movieId = movieId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const { data } = await axios.get("/admin/analytics", {
        params,
        headers: {
          accept: "application/json",
          Authorization: `Bearer ${await getToken()}`,
        },
      });
      if (data.success) {
        setShows(data.showBreakdown || []);
        setMovies(data.movies || []);
      }
      setLoading(false);
    } catch (error) {
      console.error("Error fetching shows:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      getAllShows();
    }
  }, [user, movieId, startDate, endDate]);

  return !loading ? (
    <>
      <Title text1="List" text2="Shows" />

      {/* Filter Bar */}
      <div className="max-w-5xl mt-6 p-4 rounded-lg bg-primary/10 border border-primary/20 flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1 min-w-48">
          <label className="text-xs text-gray-300">Movie</label>
          <select
            value={movieId}
            onChange={(e) => setMovieId(e.target.value)}
            className="px-3 py-2 rounded bg-surface border border-primary/30 text-sm text-white outline-none"
          >
            <option value="">All Movies</option>
            {movies.map((m) => (
              <option key={m.movieId} value={m.movieId}>
                {m.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-gray-300">From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 rounded bg-surface border border-primary/30 text-sm text-white outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-gray-300">To Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 rounded bg-surface border border-primary/30 text-sm text-white outline-none"
          />
        </div>

        {(movieId || startDate || endDate) && (
          <button
            onClick={() => {
              setMovieId("");
              setStartDate("");
              setEndDate("");
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded bg-white/10 hover:bg-white/20 text-sm transition cursor-pointer"
          >
            <RotateCcwIcon className="w-4 h-4" />
            Reset
          </button>
        )}
      </div>

      <div className="max-w-5xl mt-6 overflow-x-auto">
        <table className="w-full border-collapse rounded-md overflow-hidden text-nowrap">
          <thead>
            <tr className="bg-primary/20 text-left text-white">
              <th className="p-2 font-medium pl-5">Movie Name</th>
              <th className="p-2 font-medium">Show Time</th>
              <th className="p-2 font-medium">Price</th>
              <th className="p-2 font-medium">Booked Seats</th>
              <th className="p-2 font-medium">Remaining Seats</th>
              <th className="p-2 font-medium">Occupancy</th>
              <th className="p-2 font-medium">Earnings</th>
            </tr>
          </thead>
          <tbody className="text-sm font-light">
            {shows.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-4 text-center text-gray-400">
                  No shows found.
                </td>
              </tr>
            ) : (
              shows.map((show) => (
                <tr
                  key={show.showId}
                  className="border-b border-primary/10 bg-primary/5 even:bg-primary/10"
                >
                  <td className="p-2 min-w-45 pl-5 font-medium">
                    {show.movieTitle}
                  </td>
                  <td className="p-2">{dateFormate(show.showDateTime)}</td>
                  <td className="p-2">
                    {currency}
                    {show.showPrice}
                  </td>
                  <td className="p-2 text-green-400 font-medium">
                    {show.bookedSeatsCount} / {show.totalSeats}
                  </td>
                  <td className="p-2 text-amber-300 font-medium">
                    {show.remainingSeatsCount}
                  </td>
                  <td className="p-2">{show.occupancyPercent}%</td>
                  <td className="p-2 font-medium">
                    {currency} {show.revenue.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  ) : (
    <Loading />
  );
};

export default ListShows;
