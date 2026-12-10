import { CURRENCY } from "../../lib/currency";
import React, { useEffect, useState } from "react";
import {
  PlayCircleIcon,
  ChartLineIcon,
  UserIcon,
  ArmchairIcon,
  RotateCcwIcon,
} from "lucide-react";
import { FaRupeeSign } from "react-icons/fa";
import Loading from "./../../components/Loading";
import Title from "./../../components/admin/Title";
import BlureCircle from "./../../components/BlureCircle";
import { dateFormate } from "./../../lib/dateFormat";
import { useAppContext } from "./../../context/AppContext";
import { toast } from "react-hot-toast";

const Dashboard = () => {
  const { axios, getToken, user, image_base_url } = useAppContext();
  const currency = CURRENCY;

  const [analytics, setAnalytics] = useState({
    summary: {
      totalMovies: 0,
      totalShows: 0,
      totalBookings: 0,
      totalBookedSeats: 0,
      totalRemainingSeats: 0,
      totalCapacity: 0,
      totalRevenue: 0,
      totalUsers: 0,
    },
    movies: [],
    movieBreakdown: [],
    showBreakdown: [],
  });

  const [movieId, setMovieId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async (filters = { movieId, startDate, endDate }) => {
    try {
      const params = {};
      if (filters.movieId) params.movieId = filters.movieId;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const { data } = await axios.get("/admin/analytics", {
        params,
        headers: {
          accept: "application/json",
          Authorization: `Bearer ${await getToken()}`,
        },
      });

      if (data.success) {
        setAnalytics(data);
        setLoading(false);
      } else {
        toast.error(data.message || "Failed to load analytics");
      }
    } catch (error) {
      toast.error("Error fetching dashboard analytics");
      console.error(error);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchAnalytics({ movieId, startDate, endDate });
    }
  }, [user, movieId, startDate, endDate]);

  const handleResetFilters = () => {
    setMovieId("");
    setStartDate("");
    setEndDate("");
  };

  const { summary, movies, movieBreakdown, showBreakdown } = analytics;

  const dashboardCards = [
    {
      title: "Total Bookings",
      value: summary.totalBookings,
      icon: ChartLineIcon,
    },
    {
      title: "Total Revenue",
      value: `${currency}${summary.totalRevenue.toLocaleString("en-IN")}`,
      icon: FaRupeeSign,
    },
    {
      title: "Booked / Remaining",
      value: `${summary.totalBookedSeats} / ${summary.totalRemainingSeats}`,
      icon: ArmchairIcon,
    },
    {
      title: "Total Shows",
      value: summary.totalShows,
      icon: PlayCircleIcon,
    },
    {
      title: "Total Users",
      value: summary.totalUsers,
      icon: UserIcon,
    },
  ];

  return !loading ? (
    <>
      <Title text1="Admin" text2="Dashboard" />

      {/* KPI Summary Cards */}
      <div className="relative flex flex-wrap gap-4 mt-6">
        <BlureCircle top="-100px" left="0" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 w-full">
          {dashboardCards.map((card, index) => (
            <div
              key={index}
              className="flex items-center justify-between px-4 py-3 bg-primary/10 border border-primary/20 rounded-md"
            >
              <div>
                <h1 className="text-xs text-gray-300">{card.title}</h1>
                <p className="text-xl font-medium mt-1">{card.value}</p>
              </div>
              <card.icon className="w-6 h-6 text-primary" />
            </div>
          ))}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="mt-8 p-4 rounded-lg bg-primary/10 border border-primary/20 flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1 min-w-48">
          <label className="text-xs text-gray-300">Filter by Movie</label>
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
            onClick={handleResetFilters}
            className="flex items-center gap-1.5 px-4 py-2 rounded bg-white/10 hover:bg-white/20 text-sm transition cursor-pointer"
          >
            <RotateCcwIcon className="w-4 h-4" />
            Reset
          </button>
        )}
      </div>

      {/* Per-Movie Revenue & Seat Evaluation */}
      <p className="mt-8 text-lg font-medium">Per-Movie Revenue & Seats</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse rounded-md overflow-hidden text-nowrap">
          <thead>
            <tr className="bg-primary/20 text-left text-white text-sm">
              <th className="p-3 pl-4 font-medium">Movie</th>
              <th className="p-3 font-medium">Shows</th>
              <th className="p-3 font-medium">Booked Seats</th>
              <th className="p-3 font-medium">Remaining Seats</th>
              <th className="p-3 font-medium">Occupancy</th>
              <th className="p-3 font-medium">Revenue</th>
            </tr>
          </thead>
          <tbody className="text-sm font-light">
            {movieBreakdown.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-4 text-center text-gray-400">
                  No movie data found for selected filters.
                </td>
              </tr>
            ) : (
              movieBreakdown.map((movie) => (
                <tr
                  key={movie.movieId}
                  onClick={() =>
                    setMovieId((prev) =>
                      prev === movie.movieId ? "" : movie.movieId,
                    )
                  }
                  title="Click to filter showtimes for this movie"
                  className={`border-b border-primary/10 bg-primary/5 even:bg-primary/10 hover:bg-primary/20 transition cursor-pointer ${
                    movieId === movie.movieId ? "ring-1 ring-primary" : ""
                  }`}
                >
                  <td className="p-3 pl-4 flex items-center gap-3">
                    {movie.poster_path && (
                      <img
                        src={image_base_url + movie.poster_path}
                        alt={movie.title}
                        className="w-9 h-12 object-cover rounded"
                      />
                    )}
                    <span className="font-medium">{movie.title}</span>
                  </td>
                  <td className="p-3">{movie.totalShows}</td>
                  <td className="p-3 text-green-400 font-medium">
                    {movie.bookedSeats} / {movie.totalCapacity}
                  </td>
                  <td className="p-3 text-amber-300 font-medium">
                    {movie.remainingSeats}
                  </td>
                  <td className="p-3 min-w-36">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${movie.occupancyPercent}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-300">
                        {movie.occupancyPercent}%
                      </span>
                    </div>
                  </td>
                  <td className="p-3 font-medium">
                    {currency}
                    {movie.revenue.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Per-Showtime Revenue & Seat Evaluation */}
      <p className="mt-10 text-lg font-medium">Per-Showtime Revenue & Seats</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse rounded-md overflow-hidden text-nowrap">
          <thead>
            <tr className="bg-primary/20 text-left text-white text-sm">
              <th className="p-3 pl-4 font-medium">Movie</th>
              <th className="p-3 font-medium">Show Date & Time</th>
              <th className="p-3 font-medium">Ticket Price</th>
              <th className="p-3 font-medium">Booked Seats</th>
              <th className="p-3 font-medium">Remaining Seats</th>
              <th className="p-3 font-medium">Occupancy</th>
              <th className="p-3 font-medium">Show Revenue</th>
            </tr>
          </thead>
          <tbody className="text-sm font-light">
            {showBreakdown.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-4 text-center text-gray-400">
                  No showtimes found for selected filters.
                </td>
              </tr>
            ) : (
              showBreakdown.map((show) => (
                <tr
                  key={show.showId}
                  className="border-b border-primary/10 bg-primary/5 even:bg-primary/10"
                >
                  <td className="p-3 pl-4 font-medium">{show.movieTitle}</td>
                  <td className="p-3">{dateFormate(show.showDateTime)}</td>
                  <td className="p-3">
                    {currency}
                    {show.showPrice}
                  </td>
                  <td className="p-3 text-green-400 font-medium">
                    {show.bookedSeatsCount} / {show.totalSeats}
                  </td>
                  <td className="p-3 text-amber-300 font-medium">
                    {show.remainingSeatsCount}
                  </td>
                  <td className="p-3 min-w-36">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${show.occupancyPercent}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-300">
                        {show.occupancyPercent}%
                      </span>
                    </div>
                  </td>
                  <td className="p-3 font-medium">
                    {currency}
                    {show.revenue.toLocaleString("en-IN")}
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

export default Dashboard;
