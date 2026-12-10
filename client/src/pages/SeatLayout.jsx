import { CURRENCY } from "../lib/currency";
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import toast from "react-hot-toast";
import Loading from "./../components/Loading";
import isoTimeFormate from "./../lib/isoTimeFormate";
import { useAppContext } from "./../context/AppContext";
import { SEAT_TIERS, getSeatPrice, getTierForSeat, getTierPrice, tierRowRange } from "./../lib/seatTiers";

// Matches the server's MIN_TICKET_PRICE_INR (Stripe's lowest allowed payment, with margin)
const MIN_ONLINE_TOTAL = 60;
const MAX_SIDEBAR_DATES = 4;

const newIdempotencyKey = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
const SEATS_PER_ROW = 9;
const MAX_SEATS = 5;

const formatDay = (date, options) => new Date(date).toLocaleDateString("en-US", options);

const SeatLayout = () => {
  const { id, date } = useParams();
  const [selectedDate, setSelectedDate] = useState(date);
  const [dateStartIdx, setDateStartIdx] = useState(0);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedTime, setSelectedTime] = useState(null);
  const [show, setShow] = useState(null);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [isStartingPayment, setIsStartingPayment] = useState(false);
  // One key per Pay attempt: a double tap or a retry of the same seats reuses it,
  // so the server returns the booking it already made instead of a second one.
  const payAttempt = useRef({ selection: "", key: "" });
  // State updates only land on the next render, so fast repeat clicks check this ref
  const requestInFlight = useRef(false);

  const navigate = useNavigate();
  const { axios, getToken, user } = useAppContext();
  const currency = CURRENCY;

  const totalAmount = selectedTime
    ? selectedSeats.reduce((sum, seatId) => sum + getSeatPrice(selectedTime, seatId), 0)
    : 0;
  const belowMinimum = selectedSeats.length > 0 && totalAmount < MIN_ONLINE_TOTAL;

  const getShow = async () => {
    try {
      const { data } = await axios.get(`/shows/${id}`);
      if (data.success) {
        setShow(data);
      }
    } catch (error) {
      console.error("Show load error:", error);
    }
  };

  const handleSeatClick = (seatId) => {
    if (!selectedTime) {
      return toast("Choose a showtime first");
    }
    if (occupiedSeats.includes(seatId)) {
      return toast("That seat is already booked");
    }
    if (!selectedSeats.includes(seatId) && selectedSeats.length >= MAX_SEATS) {
      return toast(`You can book up to ${MAX_SEATS} seats at a time`);
    }
    setSelectedSeats((prev) =>
      prev.includes(seatId) ? prev.filter((seat) => seat !== seatId) : [...prev, seatId],
    );
  };

  const getOccupiedSeats = async () => {
    try {
      const token = await getToken();
      const { data } = await axios.get(`/bookings/seats/${selectedTime.showId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (data.success) {
        setOccupiedSeats(data.occupiedSeats);
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error("Couldn't load booked seats. Refresh to try again.");
    }
  };

  const bookTickets = async () => {
    if (requestInFlight.current) return;
    if (!user) return toast.error("Log in to book seats");
    if (!selectedTime || !selectedSeats.length) return toast.error("Choose a showtime and at least one seat");

    const selection = `${selectedTime.showId}:${[...selectedSeats].sort().join(",")}`;
    if (payAttempt.current.selection !== selection) {
      payAttempt.current = { selection, key: newIdempotencyKey() };
    }

    requestInFlight.current = true;
    setIsStartingPayment(true);
    try {
      const { data } = await axios.post(
        "/bookings/create",
        { showId: selectedTime.showId, selectedSeats, idempotencyKey: payAttempt.current.key },
        {
          headers: {
            Authorization: `Bearer ${await getToken()}`,
          },
        },
      );

      if (data.success) {
        window.location.href = data.url;
        return; // keep the button locked while the payment page loads
      }
      toast.error(data.message);
      // These seats failed for good (taken, show started), so the next try is a new attempt
      payAttempt.current = { selection: "", key: "" };
      getOccupiedSeats();
    } catch (error) {
      // A network error may have reached the server, so the same key is kept for the retry
      toast.error(error.response?.data?.message || "Couldn't start payment. Please try again.");
    }
    requestInFlight.current = false;
    setIsStartingPayment(false);
  };

  const chooseDate = (d) => {
    setSelectedDate(d);
    setSelectedTime(null);
    setSelectedSeats([]);
    setOccupiedSeats([]);
    navigate(`/movies/${id}/${d}`, { replace: true });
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

  if (!show) {
    return <Loading />;
  }

  const allDates = Object.keys(show.dateTime || {});
  const visibleDates = allDates.slice(dateStartIdx, dateStartIdx + MAX_SIDEBAR_DATES);
  const timingsForDate = show.dateTime?.[selectedDate] || [];
  const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam";

  const renderSeat = (seatId, tier) => {
    const isOccupied = occupiedSeats.includes(seatId);
    const isSelected = selectedSeats.includes(seatId);
    const price = selectedTime ? `, ${currency}${getSeatPrice(selectedTime, seatId)}` : "";
    const status = isOccupied ? ", booked" : "";

    let stateClasses = `bg-transparent ${tier.border} text-gray-300 ${tier.hover} cursor-pointer`;
    if (isOccupied) {
      stateClasses = "bg-white/[0.04] border-transparent text-gray-600 line-through cursor-not-allowed";
    } else if (isSelected) {
      stateClasses = `seat-picked ${tier.selected} text-house font-semibold cursor-pointer`;
    }

    return (
      <button
        key={seatId}
        type="button"
        disabled={isOccupied}
        aria-pressed={isSelected}
        aria-label={`Seat ${seatId}, ${tier.name}${price}${status}`}
        onClick={() => handleSeatClick(seatId)}
        className={`w-7 h-8 sm:w-9 sm:h-9 rounded-t-lg rounded-b-sm border text-xs tabular-nums transition-colors ${stateClasses} ${focusRing}`}
      >
        {seatId}
      </button>
    );
  };

  return (
    <div className="flex flex-col lg:flex-row items-start gap-8 lg:gap-12 px-4 sm:px-8 md:px-16 lg:px-24 xl:px-36 pt-28 pb-24">
      {/* Showtime picker */}
      <aside className="w-full lg:w-80 shrink-0 lg:sticky lg:top-28">
        <p className="text-sm text-gray-400">Booking seats for</p>
        <h1 className="font-marquee text-4xl sm:text-5xl font-bold leading-[0.95] text-white text-balance mt-1">
          {show.movie?.title}
        </h1>

        <section className="mt-8" aria-labelledby="date-heading">
          <div className="flex items-center justify-between">
            <h2 id="date-heading" className="text-base font-medium text-white">
              Date
            </h2>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={dateStartIdx <= 0}
                onClick={() => setDateStartIdx((i) => Math.max(0, i - 1))}
                className={`w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed transition-colors ${focusRing}`}
                aria-label="Earlier dates"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={dateStartIdx + MAX_SIDEBAR_DATES >= allDates.length}
                onClick={() =>
                  setDateStartIdx((i) => Math.min(allDates.length - MAX_SIDEBAR_DATES, i + 1))
                }
                className={`w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed transition-colors ${focusRing}`}
                aria-label="Later dates"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 mt-3">
            {visibleDates.map((d) => {
              const isSelected = selectedDate === d;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => chooseDate(d)}
                  className={`flex flex-col items-center py-2.5 rounded-lg border cursor-pointer transition-colors ${focusRing} ${
                    isSelected
                      ? "bg-primary border-primary text-on-accent"
                      : "border-white/10 text-gray-300 hover:border-white/30"
                  }`}
                >
                  <span className="text-xs">{formatDay(d, { weekday: "short" })}</span>
                  <span className="font-marquee text-2xl font-bold leading-none mt-0.5">
                    {new Date(d).getDate()}
                  </span>
                  <span className="text-xs">{formatDay(d, { month: "short" })}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-8" aria-labelledby="time-heading">
          <h2 id="time-heading" className="text-base font-medium text-white">
            Showtime
          </h2>
          {timingsForDate.length === 0 ? (
            <p className="mt-3 text-sm text-gray-400">No showtimes on this date. Try another day.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 mt-3">
              {timingsForDate.map((item) => {
                const isActive = selectedTime?.showId === item.showId;
                return (
                  <button
                    key={item.showId}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setSelectedTime(item);
                      setSelectedSeats([]);
                    }}
                    className={`flex flex-col items-center py-2.5 rounded-lg border cursor-pointer transition-colors ${focusRing} ${
                      isActive
                        ? "bg-primary border-primary text-on-accent"
                        : "border-white/10 text-gray-200 hover:border-white/30"
                    }`}
                  >
                    <span className="text-sm font-medium tabular-nums">{isoTimeFormate(item.time)}</span>
                    {item.showPrice && (
                      <span className={`text-xs ${isActive ? "text-on-accent/80" : "text-gray-400"}`}>
                        from {currency}
                        {Math.round(item.showPrice)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </aside>

      {/* Auditorium */}
      <section className="flex-1 w-full min-w-0" aria-label="Seat map">
        <div className="relative max-w-xl mx-auto">
          <div className="h-2 rounded-[50%] bg-beam/80 shadow-[0_0_40px_6px_rgba(238,241,246,0.25)]" />
          <p className="mt-3 text-center text-xs text-gray-500">Screen</p>
        </div>

        <div className={`mt-8 flex flex-col items-center gap-6 transition-opacity ${selectedTime ? "" : "opacity-50"}`}>
          {SEAT_TIERS.map((tier) => (
            <div key={tier.id} className="flex flex-col items-center gap-1.5">
              <p className="mb-1 text-sm">
                <span className={`font-marquee text-lg font-bold ${tier.text}`}>{tier.name}</span>
                <span className="text-gray-400">
                  {" "}
                  rows {tierRowRange(tier)}
                  {selectedTime && `, ${currency}${getTierPrice(selectedTime, tier)} a seat`}
                </span>
              </p>
              {tier.rows.map((row) => (
                <div key={row} className="flex items-center gap-1 sm:gap-1.5">
                  <span className="w-4 text-xs text-gray-500 text-right mr-1" aria-hidden="true">
                    {row}
                  </span>
                  {Array.from({ length: SEATS_PER_ROW }, (_, i) => renderSeat(`${row}${i + 1}`, tier))}
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 mt-8 text-sm text-gray-400">
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-t-md rounded-b-sm border border-gray-400/60" aria-hidden="true" />
            Available
          </span>
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-t-md rounded-b-sm bg-gray-300" aria-hidden="true" />
            Your pick
          </span>
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-t-md rounded-b-sm bg-white/10" aria-hidden="true" />
            Booked
          </span>
        </div>

        {/* Summary */}
        <div className="mt-10 max-w-xl mx-auto border-t border-white/10 pt-6">
          {selectedSeats.length > 0 ? (
            <ul className="flex flex-col gap-1.5 text-sm" aria-live="polite">
              {selectedSeats.map((seatId) => {
                const tier = getTierForSeat(seatId);
                return (
                  <li key={seatId} className="flex justify-between gap-4">
                    <span className="text-gray-200">
                      Seat {seatId} <span className={tier.text}>{tier.name}</span>
                    </span>
                    <span className="tabular-nums text-gray-300">
                      {currency}
                      {getSeatPrice(selectedTime, seatId)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-gray-400" aria-live="polite">
              {selectedTime
                ? `Pick up to ${MAX_SEATS} seats on the map.`
                : "Choose a showtime to see which seats are free."}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 mt-6">
            <p className="text-gray-300">
              Total{" "}
              <span className="font-marquee text-3xl font-bold text-white tabular-nums ml-1">
                {currency}
                {totalAmount}
              </span>
            </p>
            <button
              type="button"
              onClick={bookTickets}
              disabled={selectedSeats.length === 0 || belowMinimum || isStartingPayment}
              aria-busy={isStartingPayment}
              className={`px-8 py-3 rounded-full bg-primary hover:bg-primary-dull text-on-accent font-medium transition cursor-pointer active:scale-[0.97] disabled:bg-white/10 disabled:text-gray-500 disabled:cursor-not-allowed disabled:active:scale-100 ${focusRing}`}
            >
              {isStartingPayment
                ? "Opening payment…"
                : selectedSeats.length > 1
                  ? `Pay for ${selectedSeats.length} seats`
                  : "Pay for seat"}
            </button>
          </div>
          {belowMinimum ? (
            <p className="mt-3 text-sm text-amber-300" role="status">
              Online payment needs a total of at least {currency}
              {MIN_ONLINE_TOTAL}. Add another seat to continue.
            </p>
          ) : (
            <p className="mt-3 text-xs text-gray-500">
              Seats are held for 10 minutes while you pay.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

export default SeatLayout;
