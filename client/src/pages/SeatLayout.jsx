import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import Loading from "./../components/Loading";
import isoTimeFormate from "./../lib/isoTimeFormate";
import BlureCircle from "./../components/BlureCircle";
import { useAppContext } from "./../context/AppContext";

const MAX_SIDEBAR_DATES = 3;

const SeatLayout = () => {
  const groupRows = [
    ["A", "B"],
    ["C", "D"],
    ["E", "F"],
    ["G", "H"],
    ["I", "J"],
  ];

  const { id, date } = useParams();
  const [selectedDate, setSelectedDate] = useState(date);
  const [dateStartIdx, setDateStartIdx] = useState(0);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedTime, setSelectedTime] = useState(null);
  const [show, setShow] = useState(null);
  const [occupiedSeats, setOccupiedSeats] = useState([]);

  const navigate = useNavigate();
  const { axios, getToken, user } = useAppContext();
  const currency = import.meta.env.VITE_CURRENCY || "$";

  const getSeatPrice = (showItem, seatId) => {
    const basePrice = showItem?.showPrice || 0;
    const tiers = showItem?.tierPrices;
    const row = seatId.charAt(0).toUpperCase();
    if (["A", "B", "C"].includes(row)) {
      return Math.round(tiers?.silver ?? basePrice);
    }
    if (["D", "E", "F", "G"].includes(row)) {
      return Math.round(tiers?.gold ?? basePrice * 1.3);
    }
    return Math.round(tiers?.platinum ?? basePrice * 1.6);
  };

  const totalAmount = selectedTime
    ? selectedSeats.reduce(
        (sum, s) => sum + getSeatPrice(selectedTime, s),
        0,
      )
    : 0;

  const getShow = async () => {
    try {
      const { data } = await axios.get(`/shows/${id}`);
      if (data.success) {
        setShow(data);
      }
    } catch (error) {}
  };

  const handleSeatClick = (seatId) => {
    if (!selectedTime) {
      return toast("Please select time first");
    }
    if (!selectedSeats.includes(seatId) && selectedSeats.length > 4) {
      return toast("You can only select 5 seats");
    }
    if (occupiedSeats.includes(seatId)) {
      return toast("This seat is already booked");
    }
    setSelectedSeats((prev) =>
      prev.includes(seatId)
        ? prev.filter((seat) => seat !== seatId)
        : [...prev, seatId],
    );
  };

  const renderSeats = (row, count = 9) => {
    return (
      <div
        key={row}
        className="flex items-center justify-center gap-1 sm:gap-1.5 mt-1.5"
      >
        <span className="w-3.5 text-[10px] text-gray-500 font-medium text-right mr-0.5">
          {row}
        </span>
        {Array.from({ length: count }, (_, i) => {
          const seatId = `${row}${i + 1}`;
          const isOccupied = occupiedSeats.includes(seatId);
          const isSelected = selectedSeats.includes(seatId);
          return (
            <button
              key={seatId}
              type="button"
              disabled={isOccupied}
              onClick={() => handleSeatClick(seatId)}
              className={`h-7 w-7 sm:h-8 sm:w-8 rounded-md border text-[10px] font-medium transition-all duration-150 ${
                isOccupied
                  ? "bg-purple-900/50 border-purple-400/35 text-purple-200/50 cursor-not-allowed line-through"
                  : isSelected
                    ? "bg-primary border-primary text-white shadow-md shadow-primary/40 scale-105 cursor-pointer"
                    : "bg-[#13141c] border-primary/45 text-gray-200 hover:border-primary hover:bg-primary/20 cursor-pointer"
              }`}
            >
              {seatId}
            </button>
          );
        })}
      </div>
    );
  };

  const getOccupiedSeats = async () => {
    try {
      const token = await getToken();
      const { data } = await axios.get(
        `/bookings/seats/${selectedTime.showId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (data.success) {
        setOccupiedSeats(data.occupiedSeats);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error("Cannot load booked seats");
    }
  };

  const bookTickets = async () => {
    try {
      if (!user) return toast.error("Please login to proceed");
      if (!selectedTime || !selectedSeats.length)
        return toast.error("Please select a time and seats");

      const { data } = await axios.post(
        "/bookings/create",
        { showId: selectedTime.showId, selectedSeats },
        {
          headers: {
            Authorization: `Bearer ${await getToken()}`,
          },
        },
      );

      if (data.success) {
        window.location.href = data.url;
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  useEffect(() => {
    setSelectedDate(date);
    setSelectedTime(null);
    setSelectedSeats([]);
    setOccupiedSeats([]);
  }, [date]);

  useEffect(() => {
    getShow();
  }, [id]);

  useEffect(() => {
    if (selectedTime) {
      getOccupiedSeats();
    }
  }, [selectedTime]);

  const allDates = Object.keys(show?.dateTime || {});
  const visibleDates = allDates.slice(
    dateStartIdx,
    dateStartIdx + MAX_SIDEBAR_DATES,
  );
  const timingsForDate = show?.dateTime?.[selectedDate] || [];

  return show ? (
    <div className="flex flex-col md:flex-row items-start gap-6 lg:gap-8 px-4 md:px-10 lg:px-16 xl:px-24 py-28 md:pt-36">
      {/* Left Sidebar (scrolls naturally with the seat chart) */}
      <div className="w-full md:w-72 shrink-0 bg-primary/10 border border-primary/20 rounded-2xl py-6 h-fit shadow-xl backdrop-blur-sm">
        {/* Choose Date */}
        <div className="px-5 pb-5 border-b border-primary/20">
          <div className="flex items-center justify-between">
            <p className="text-base font-semibold text-white">Choose Date</p>
            {selectedDate && (
              <span className="text-[11px] text-primary font-medium">
                {new Date(selectedDate).toLocaleDateString("en-US", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 mt-4">
            <button
              type="button"
              disabled={dateStartIdx <= 0}
              onClick={() => setDateStartIdx((i) => Math.max(0, i - 1))}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition shrink-0"
              aria-label="Previous dates"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-2.5 flex-1">
              {visibleDates.map((d) => {
                const isSelected = selectedDate === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setSelectedDate(d);
                      setSelectedTime(null);
                      setSelectedSeats([]);
                      setOccupiedSeats([]);
                      navigate(`/movies/${id}/${d}`, { replace: true });
                    }}
                    className={`flex flex-col items-center justify-center w-14 h-14 rounded-lg text-sm leading-tight cursor-pointer transition-all duration-200 ${
                      isSelected
                        ? "bg-primary text-white shadow-md shadow-primary/40"
                        : "bg-[#14151c] border border-primary/60 text-gray-200 hover:border-primary"
                    }`}
                  >
                    <span className="font-semibold">
                      {new Date(d).getDate()}
                    </span>
                    <span className="text-[10px] uppercase text-gray-300">
                      {new Date(d).toLocaleDateString("en-US", {
                        month: "short",
                      })}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={dateStartIdx + MAX_SIDEBAR_DATES >= allDates.length}
              onClick={() =>
                setDateStartIdx((i) =>
                  Math.min(allDates.length - MAX_SIDEBAR_DATES, i + 1),
                )
              }
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition shrink-0"
              aria-label="Next dates"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Select Time */}
        <div className="px-5 pt-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-base font-semibold text-white">Select Time</p>
            <span className="text-xs text-gray-400">
              {timingsForDate.length} show{timingsForDate.length !== 1 ? "s" : ""}
            </span>
          </div>

          {timingsForDate.length === 0 ? (
            <p className="text-xs text-gray-400 py-2">
              No timings available for this date.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {timingsForDate.map((item) => {
                const isActive = selectedTime?.showId === item.showId;
                return (
                  <button
                    key={item.showId}
                    type="button"
                    onClick={() => {
                      setSelectedTime(item);
                      setSelectedSeats([]);
                    }}
                    className={`flex flex-col items-start gap-1 px-3 py-2.5 rounded-xl border text-left cursor-pointer transition-all duration-200 ${
                      isActive
                        ? "bg-primary border-primary text-white shadow-md shadow-primary/35"
                        : "bg-[#14151c] border-primary/40 text-gray-200 hover:border-primary hover:bg-primary/10"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <ClockIcon className="w-3.5 h-3.5 shrink-0" />
                      {isoTimeFormate(item.time)}
                    </span>
                    {item.showPrice && (
                      <span
                        className={`text-[10px] ${
                          isActive ? "text-white/80" : "text-gray-400"
                        }`}
                      >
                        From {currency}
                        {Math.round(item.showPrice)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Seat Chart */}
      <div className="relative flex-1 w-full flex flex-col items-center bg-white/[0.02] border border-white/10 rounded-2xl p-5 sm:p-8 overflow-hidden">
        <BlureCircle top="-100" left="-100" />
        <BlureCircle bottom="0" right="0" />

        <h1 className="text-2xl font-semibold text-white">Select Your Seat</h1>

        {/* Glowing Curved Cinema Screen */}
        <div className="w-full max-w-md mt-6 flex flex-col items-center">
          <svg viewBox="0 0 400 36" className="w-full h-8 overflow-visible">
            <defs>
              <linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="rgba(124,58,237,0.1)" />
                <stop offset="50%" stopColor="#7C3AED" />
                <stop offset="100%" stopColor="rgba(124,58,237,0.1)" />
              </linearGradient>
            </defs>
            <path
              d="M 20 28 Q 200 2 380 28"
              fill="none"
              stroke="url(#screenGrad)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Seat Legend */}
        <div className="flex flex-wrap items-center justify-center gap-5 mt-5 text-xs text-gray-300">
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-[#13141c] border border-primary/50" />
            Available
          </span>
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-primary shadow-sm shadow-primary/40" />
            Selected
          </span>
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-purple-900/50 border border-purple-400/35" />
            Booked
          </span>
        </div>

        {selectedTime?.showPrice && (
          <div className="flex flex-wrap justify-center gap-2.5 text-xs text-gray-300 mt-4">
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">
              Silver (A–C): {currency}
              {Math.round(selectedTime.tierPrices?.silver ?? selectedTime.showPrice)}
            </span>
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">
              Gold (D–G): {currency}
              {Math.round(selectedTime.tierPrices?.gold ?? selectedTime.showPrice * 1.3)}
            </span>
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10">
              Platinum (H–J): {currency}
              {Math.round(selectedTime.tierPrices?.platinum ?? selectedTime.showPrice * 1.6)}
            </span>
          </div>
        )}

        {/* Full-Width Seat Chart (no horizontal scrollbar) */}
        <div className="w-full mt-8 flex flex-col items-center text-xs text-gray-300">
          <div className="grid grid-cols-1 gap-1.5 mb-5">
            {groupRows[0].map((row) => renderSeats(row))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
            {groupRows.slice(1).map((group, idx) => (
              <div key={idx} className="space-y-1.5">
                {group.map((row) => renderSeats(row))}
              </div>
            ))}
          </div>
        </div>

        {/* Summary & Centered Checkout */}
        <div className="mt-8 pt-6 border-t border-white/10 w-full flex flex-col items-center justify-center gap-4 text-center">
          <div className="text-sm text-gray-300">
            {selectedSeats.length > 0 ? (
              <>
                <p>
                  Selected:{" "}
                  <span className="font-semibold text-white">
                    {selectedSeats.join(", ")}
                  </span>
                </p>
                {selectedTime?.showPrice && (
                  <p className="text-xs text-gray-400 mt-1">
                    Total Amount:{" "}
                    <span className="text-primary font-semibold text-base">
                      {currency}
                      {totalAmount}
                    </span>
                  </p>
                )}
              </>
            ) : (
              <p className="text-gray-400">
                Select a showtime and pick up to 5 seats
              </p>
            )}
          </div>

          <button
            onClick={bookTickets}
            className="mx-auto flex items-center justify-center gap-2 px-9 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer shadow-lg shadow-primary/30 active:scale-95"
          >
            Proceed to Checkout
            <ArrowRightIcon strokeWidth={2.5} className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  ) : (
    <div>
      <Loading />
    </div>
  );
};

export default SeatLayout;
