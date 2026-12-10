import { CURRENCY } from "../../lib/currency";
import React, { useEffect, useState } from "react";
import Loading from "./../../components/Loading";
import Title from "./../../components/admin/Title";
import {
  StarIcon,
  CheckIcon,
  DeleteIcon,
  SearchIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react";
import { KConverter } from "./../../lib/KConverter";
import { useAppContext } from "./../../context/AppContext";
import { toast } from "react-hot-toast";

// Rupee presets; must stay at or above MIN_TICKET_PRICE (online payment minimum)
const MIN_TICKET_PRICE = 60;
const PRESET_PRICES = [150, 200, 250, 300];
const PRESET_TIMES = ["10:00", "13:30", "17:00", "20:30", "22:45"];

const formatDateISO = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
};

const AddShows = () => {
  const currency = CURRENCY;
  const { axios, getToken, user, image_base_url } = useAppContext();

  const [nowPlayingMovies, setNowPlayingMovies] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMovies, setLoadingMovies] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [dateTimeSelection, setDateTimeSelection] = useState({});
  const [dateTimeInput, setDateTimeInput] = useState("");
  const [quickTimes, setQuickTimes] = useState(["13:30", "17:00", "20:30"]);
  const [silverPrice, setSilverPrice] = useState("15");
  const [goldPrice, setGoldPrice] = useState("20");
  const [platinumPrice, setPlatinumPrice] = useState("25");
  const [addingShow, setAddingShow] = useState(false);

  const applyBasePricePreset = (base) => {
    setSilverPrice(String(base));
    setGoldPrice(String(Math.round(base * 1.3)));
    setPlatinumPrice(String(Math.round(base * 1.6)));
  };

  const fetchNowPlayingMovies = async (targetPage = page) => {
    try {
      setLoadingMovies(true);
      const { data } = await axios.get("/shows/now-playing", {
        params: { page: targetPage, limit: 10 },
        headers: {
          accept: "application/json",
          Authorization: `Bearer ${await getToken()}`,
        },
      });
      if (data.success) {
        setNowPlayingMovies(data.movies);
        setTotalPages(data.totalPages || 1);
      }
    } catch (error) {
      console.error("Error fetching movies:", error);
      toast.error("Failed to load movies");
    } finally {
      setLoadingMovies(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNowPlayingMovies(page);
    }
  }, [user, page]);

  const filteredMovies = nowPlayingMovies.filter((m) =>
    m.title?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const toggleQuickTime = (time) => {
    setQuickTimes((prev) =>
      prev.includes(time) ? prev.filter((t) => t !== time) : [...prev, time],
    );
  };

  const applyQuickRange = (startOffset, numDays) => {
    if (quickTimes.length === 0) {
      return toast.error("Select at least one quick time slot first");
    }
    setDateTimeSelection((prev) => {
      const updated = { ...prev };
      for (let i = startOffset; i < startOffset + numDays; i++) {
        const date = formatDateISO(i);
        const existing = updated[date] || [];
        updated[date] = Array.from(new Set([...existing, ...quickTimes])).sort();
      }
      return updated;
    });
  };

  const handleDateTimeAdd = () => {
    if (!dateTimeInput) return;
    const [date, time] = dateTimeInput.split("T");
    if (!date || !time) return;

    setDateTimeSelection((prev) => {
      const times = prev[date] || [];
      if (!times.includes(time)) {
        return { ...prev, [date]: [...times, time].sort() };
      }
      return prev;
    });
  };

  const handleRemoveTime = (date, time) => {
    setDateTimeSelection((prev) => {
      const filteredTimes = prev[date].filter((t) => t !== time);
      if (filteredTimes.length === 0) {
        const { [date]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [date]: filteredTimes };
    });
  };

  const totalSlots = Object.values(dateTimeSelection).reduce(
    (sum, times) => sum + times.length,
    0,
  );

  const handleSubmit = async () => {
    if (
      !selectedMovie ||
      Object.keys(dateTimeSelection).length === 0 ||
      !silverPrice ||
      !goldPrice ||
      !platinumPrice
    ) {
      return toast.error("Select 1 movie, at least 1 showtime, and all tier prices");
    }
    if ([silverPrice, goldPrice, platinumPrice].some((p) => Number(p) < MIN_TICKET_PRICE)) {
      return toast.error(`Seat prices must be at least ${currency}${MIN_TICKET_PRICE}`);
    }

    try {
      setAddingShow(true);
      const showsInput = Object.entries(dateTimeSelection).map(([date, time]) => ({
        date,
        time,
      }));

      const payload = {
        movieId: String(selectedMovie),
        showsInput,
        showPrice: Number(silverPrice),
        tierPrices: {
          silver: Number(silverPrice),
          gold: Number(goldPrice),
          platinum: Number(platinumPrice),
        },
      };

      const { data } = await axios.post("/shows/add", payload, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        toast.success(data.message);
        setSelectedMovie(null);
        setDateTimeSelection({});
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error("Submission error:", error);
      toast.error("An error occurred. Please try again.");
    } finally {
      setAddingShow(false);
    }
  };

  if (loadingMovies && nowPlayingMovies.length === 0) {
    return <Loading />;
  }

  return (
    <>
      <Title text1="Add" text2="Shows" />

      {/* Header + Search */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 max-w-5xl">
        <p className="text-lg font-medium">Now Playing Movies</p>

        <div className="relative">
          <SearchIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search on this page..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-3 py-1.5 rounded-md bg-white/5 border border-gray-600 text-sm outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Movie Grid (10 per page, single select) */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 max-w-5xl">
        {filteredMovies.map((movie) => {
          const isSelected = selectedMovie === movie.id;
          return (
            <div
              key={movie.id}
              onClick={() =>
                setSelectedMovie((prev) => (prev === movie.id ? null : movie.id))
              }
              className={`relative rounded-lg overflow-hidden cursor-pointer border transition duration-200 ${
                isSelected
                  ? "border-primary ring-2 ring-primary/60 -translate-y-1"
                  : "border-white/10 hover:border-white/30"
              }`}
            >
              <div className="relative">
                <img
                  src={image_base_url + movie.poster_path}
                  alt={movie.title}
                  className="w-full h-56 object-cover brightness-90"
                />
                <div className="text-xs flex items-center justify-between p-2 bg-black/75 w-full absolute bottom-0 left-0">
                  <p className="flex items-center gap-1 text-gray-200">
                    <StarIcon className="w-3.5 h-3.5 text-primary fill-primary" />
                    {movie.vote_average.toFixed(1)}
                  </p>
                  <p className="text-gray-300">
                    {KConverter(movie.vote_count)} Votes
                  </p>
                </div>
                {isSelected && (
                  <div className="absolute top-2 right-2 flex items-center justify-center bg-primary h-6 w-6 rounded shadow">
                    <CheckIcon className="w-4 h-4 text-on-accent" strokeWidth={2.5} />
                  </div>
                )}
              </div>
              <div className="p-2 bg-white/5">
                <p className="font-medium text-sm truncate">{movie.title}</p>
                <p className="text-gray-400 text-xs mt-0.5">{movie.release_date}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Controls */}
      <div className="mt-5 flex items-center justify-between max-w-5xl">
        <button
          type="button"
          disabled={page <= 1 || loadingMovies}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="flex items-center gap-1 px-4 py-2 rounded-md bg-white/10 hover:bg-white/20 text-sm disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          Previous
        </button>

        <div className="flex items-center gap-1.5">
          {Array.from({ length: 5 }, (_, i) => {
            const start = Math.max(1, page - 2);
            const pageNum = start + i;
            if (pageNum > Math.min(totalPages, 500)) return null;
            return (
              <button
                key={pageNum}
                type="button"
                disabled={loadingMovies}
                onClick={() => setPage(pageNum)}
                className={`w-8 h-8 rounded-md text-sm font-medium cursor-pointer transition ${
                  page === pageNum
                    ? "bg-primary text-on-accent"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                {pageNum}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={page >= Math.min(totalPages, 500) || loadingMovies}
          onClick={() => setPage((p) => Math.min(Math.min(totalPages, 500), p + 1))}
          className="flex items-center gap-1 px-4 py-2 rounded-md bg-white/10 hover:bg-white/20 text-sm disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition"
        >
          Next
          <ChevronRightIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Tiered Show Prices */}
      <div className="mt-8 max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <label className="text-sm font-medium">
            Seat Tier Prices (Silver, Gold, Platinum)
          </label>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">Presets:</span>
            {PRESET_PRICES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyBasePricePreset(p)}
                className={`px-3 py-1 rounded text-xs border cursor-pointer transition ${
                  Number(silverPrice) === p
                    ? "bg-primary border-primary text-on-accent"
                    : "border-gray-600 text-gray-300 hover:border-primary"
                }`}
              >
                {currency}{p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-3 rounded-lg border border-gray-600/80 bg-white/[0.02]">
            <label className="block text-xs text-gray-400 mb-1.5">
              Silver (Rows A–C)
            </label>
            <div className="flex items-center gap-2">
              <span className="text-gray-400 text-sm">{currency}</span>
              <input
                min={MIN_TICKET_PRICE}
                type="number"
                value={silverPrice}
                onChange={(e) => setSilverPrice(e.target.value)}
                className="outline-none bg-transparent w-full text-sm font-medium"
              />
            </div>
          </div>

          <div className="p-3 rounded-lg border border-gray-600/80 bg-white/[0.02]">
            <label className="block text-xs text-gray-400 mb-1.5">
              Gold (Rows D–G)
            </label>
            <div className="flex items-center gap-2">
              <span className="text-gray-400 text-sm">{currency}</span>
              <input
                min={MIN_TICKET_PRICE}
                type="number"
                value={goldPrice}
                onChange={(e) => setGoldPrice(e.target.value)}
                className="outline-none bg-transparent w-full text-sm font-medium"
              />
            </div>
          </div>

          <div className="p-3 rounded-lg border border-gray-600/80 bg-white/[0.02]">
            <label className="block text-xs text-gray-400 mb-1.5">
              Platinum (Rows H–J)
            </label>
            <div className="flex items-center gap-2">
              <span className="text-gray-400 text-sm">{currency}</span>
              <input
                min={MIN_TICKET_PRICE}
                type="number"
                value={platinumPrice}
                onChange={(e) => setPlatinumPrice(e.target.value)}
                className="outline-none bg-transparent w-full text-sm font-medium"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Schedule Generator */}
      <div className="mt-6 p-4 rounded-lg bg-primary/10 border border-primary/20 max-w-5xl">
        <p className="text-sm font-medium mb-3">Quick Schedule Generator</p>

        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="text-xs text-gray-400 mr-1">Time Slots:</span>
          {PRESET_TIMES.map((time) => {
            const active = quickTimes.includes(time);
            return (
              <button
                key={time}
                type="button"
                onClick={() => toggleQuickTime(time)}
                className={`px-3 py-1 rounded text-xs border cursor-pointer transition ${
                  active
                    ? "bg-primary border-primary text-on-accent"
                    : "border-gray-600 text-gray-300 hover:border-primary"
                }`}
              >
                {time}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-400 mr-1">Apply to:</span>
          <button
            type="button"
            onClick={() => applyQuickRange(0, 1)}
            className="px-3 py-1.5 rounded bg-white/10 hover:bg-primary/40 text-xs cursor-pointer transition"
          >
            + Today
          </button>
          <button
            type="button"
            onClick={() => applyQuickRange(1, 1)}
            className="px-3 py-1.5 rounded bg-white/10 hover:bg-primary/40 text-xs cursor-pointer transition"
          >
            + Tomorrow
          </button>
          <button
            type="button"
            onClick={() => applyQuickRange(0, 3)}
            className="px-3 py-1.5 rounded bg-white/10 hover:bg-primary/40 text-xs cursor-pointer transition"
          >
            + Next 3 Days
          </button>
        </div>
      </div>

      {/* Manual Date & Time Input */}
      <div className="mt-6 max-w-5xl">
        <label className="block text-sm font-medium mb-2">
          Or Add Custom Date and Time
        </label>
        <div className="inline-flex gap-3 border border-gray-600 p-1 pl-3 rounded-lg">
          <input
            type="datetime-local"
            value={dateTimeInput}
            onChange={(e) => setDateTimeInput(e.target.value)}
            className="outline-none rounded-md bg-transparent text-sm"
          />
          <button
            type="button"
            onClick={handleDateTimeAdd}
            className="bg-primary/80 text-on-accent px-3 py-2 text-sm rounded-lg hover:bg-primary cursor-pointer"
          >
            Add Time
          </button>
        </div>
      </div>

      {/* Selected Dates & Times Preview */}
      {Object.keys(dateTimeSelection).length > 0 && (
        <div className="mt-6 max-w-5xl">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-medium">
              Selected Dates & Times ({totalSlots} slots)
            </h2>
            <button
              type="button"
              onClick={() => setDateTimeSelection({})}
              className="text-xs text-red-400 hover:underline cursor-pointer"
            >
              Clear All Times
            </button>
          </div>
          <ul className="space-y-3">
            {Object.entries(dateTimeSelection)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([date, times]) => (
                <li key={date}>
                  <div className="font-medium text-sm">{date}</div>
                  <div className="flex flex-wrap gap-2 mt-1 text-sm">
                    {times.map((time) => (
                      <div
                        key={time}
                        className="border border-primary px-2 py-1 flex items-center rounded"
                      >
                        <span>{time}</span>
                        <DeleteIcon
                          onClick={() => handleRemoveTime(date, time)}
                          width={15}
                          className="ml-2 text-red-500 hover:text-red-700 cursor-pointer"
                        />
                      </div>
                    ))}
                  </div>
                </li>
              ))}
          </ul>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={addingShow}
        className="bg-primary text-on-accent px-8 py-2.5 mt-6 rounded hover:bg-primary/90 transition-all cursor-pointer disabled:opacity-60 font-medium"
      >
        {addingShow
          ? "Adding Shows..."
          : totalSlots > 0
            ? `Add ${totalSlots} Show${totalSlots > 1 ? "s" : ""}`
            : "Add Show"}
      </button>
    </>
  );
};

export default AddShows;
