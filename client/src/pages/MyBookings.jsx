import { formatINR } from "../lib/currency";
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BellRingIcon, CheckCircle2Icon, Clock3Icon, HistoryIcon, QrCodeIcon, StarIcon, XCircleIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import Loading from "./../components/Loading";
import EntryPass from "./../components/EntryPass";
import ReviewDialog from "./../components/ReviewDialog";
import { alertPermission, requestBookingAlerts } from "./../lib/bookingAlerts";
import PageHeader, { EmptyState, PAGE_PADDING } from "./../components/PageHeader";
import { dateFormate } from "./../lib/dateFormat";
import { getTierForSeat } from "./../lib/seatTiers";
import { useAppContext } from "./../context/AppContext";

// Matches the server's hold. Older bookings have no paymentExpiresAt.
const HOLD_MINUTES = 10;
const paymentDeadline = (item) =>
  item.paymentExpiresAt
    ? new Date(item.paymentExpiresAt).getTime()
    : new Date(item.createdAt).getTime() + HOLD_MINUTES * 60 * 1000;

const formatCountdown = (ms) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

// Re-renders once a second, only while something is counting down
const useNow = (active) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
};

// Every status pairs an icon and a word with its color, so it never relies on color alone.
const getBookingStatus = (item, now) => {
  const showDate = item.show?.showDateTime ? new Date(item.show.showDateTime) : null;
  const isShowPassed = showDate ? showDate < new Date() : false;

  if (isShowPassed) {
    return item.isPaid
      ? { label: "Watched", Icon: HistoryIcon, className: "text-gray-400", canPay: false }
      : { label: "Expired", Icon: XCircleIcon, className: "text-gray-500", canPay: false };
  }

  if (item.isPaid) {
    return { label: "Paid", Icon: CheckCircle2Icon, className: "text-emerald-400", canPay: false };
  }

  const msLeft = paymentDeadline(item) - now;
  if (msLeft <= 0) {
    return { label: "Hold expired", Icon: XCircleIcon, className: "text-gray-500", canPay: false };
  }
  return {
    label: `Pay within ${formatCountdown(msLeft)}`,
    Icon: Clock3Icon,
    className: "text-amber-300 tabular-nums",
    canPay: true,
    urgent: msLeft < 60 * 1000,
  };
};

// Matches the server: a film can be reviewed once the show (start + runtime) is over
const showHasEnded = (item) => {
  const start = item.show?.showDateTime ? new Date(item.show.showDateTime).getTime() : null;
  if (!start) return false;
  const runtime = Number(item.show?.movie?.runtime) || 150;
  return start + runtime * 60 * 1000 < Date.now();
};

const TicketCard = ({ item, imageBaseUrl, isNew, onShowPass, review, onRate, now }) => {
  const status = getBookingStatus(item, now);
  const canReview = item.isPaid && showHasEnded(item);
  const movie = item.show?.movie;

  return (
    <li
      className={`relative flex rounded-xl bg-white/[0.04] border ${
        isNew ? "ticket-issued border-emerald-400/40" : "border-white/10"
      }`}
    >
      {/* Main part of the ticket */}
      <div className="flex gap-4 p-4 min-w-0 flex-1">
        <img
          src={imageBaseUrl + (movie?.poster_path || movie?.backdrop_path)}
          alt=""
          className="w-16 sm:w-20 aspect-[2/3] rounded-md object-cover shrink-0 bg-white/5"
        />
        <div className="min-w-0">
          <h2 className="font-marquee text-2xl sm:text-3xl font-bold leading-[0.95] text-white text-balance">
            {movie?.title}
          </h2>
          {item.show?.showDateTime && (
            <p className="mt-2 text-sm text-gray-300">{dateFormate(item.show.showDateTime)}</p>
          )}
          {item.bookedSeats?.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 mt-3" aria-label="Seats">
              {item.bookedSeats.map((seat) => {
                const tier = getTierForSeat(seat);
                return (
                  <li
                    key={seat}
                    className={`px-2 py-0.5 rounded-t-md rounded-b-sm border text-xs font-medium tabular-nums ${tier.border} ${tier.text}`}
                    title={`${tier.name} seat`}
                  >
                    {seat}
                    <span className="sr-only"> {tier.name}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Stub, torn off along the perforation */}
      <div className="relative flex flex-col items-end justify-between gap-3 w-32 sm:w-36 shrink-0 p-4 border-l border-dashed border-white/15">
        <span className="absolute -left-2 -top-px w-4 h-2 rounded-b-full bg-house border-x border-b border-white/10" aria-hidden="true" />
        <span className="absolute -left-2 -bottom-px w-4 h-2 rounded-t-full bg-house border-x border-t border-white/10" aria-hidden="true" />

        <p className="font-marquee text-3xl font-bold leading-none text-white tabular-nums">
          {formatINR(item.amount)}
        </p>
        <p
          className={`flex items-center gap-1.5 text-sm whitespace-nowrap ${status.urgent ? "text-red-400" : status.className}`}
          title={status.canPay ? "Seats are held until then. After that they go back on sale." : undefined}
        >
          <status.Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
          {status.label}
        </p>
        {canReview && (
          <button
            type="button"
            onClick={() => onRate(item)}
            aria-label={review ? `You rated this ${review.rating} out of 5. Edit your review` : undefined}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full border border-white/20 text-white text-sm font-medium whitespace-nowrap tabular-nums hover:bg-white/10 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
          >
            <StarIcon
              className={`w-4 h-4 ${review ? "fill-amber-400 text-amber-400" : ""}`}
              aria-hidden="true"
            />
            {review ? `${review.rating}/5` : "Rate film"}
          </button>
        )}
        {status.label === "Paid" && item.entryCode && (
          <button
            type="button"
            onClick={() => onShowPass(item)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full border border-white/20 text-white text-sm font-medium hover:bg-white/10 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
          >
            <QrCodeIcon className="w-4 h-4" aria-hidden="true" />
            Entry QR
          </button>
        )}
        {status.canPay && item.paymentLink && (
          <a
            href={item.paymentLink}
            className="px-4 py-2 rounded-full bg-primary hover:bg-primary-dull text-on-accent text-sm font-medium transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
          >
            Pay now
          </a>
        )}

        {isNew && (
          <span
            className="ticket-stamp absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded border-2 bg-surface border-emerald-400 text-emerald-400 font-marquee text-xl font-extrabold pointer-events-none"
            aria-hidden="true"
          >
            PAID
          </span>
        )}
      </div>
    </li>
  );
};

const MyBookings = () => {
  const { axios, getToken, user, image_base_url } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [justPaidId, setJustPaidId] = useState(null);
  const [passBooking, setPassBooking] = useState(null);
  const [reviewsByBooking, setReviewsByBooking] = useState({});
  const [reviewBooking, setReviewBooking] = useState(null);
  const [alertsState, setAlertsState] = useState(alertPermission);
  const hasPendingHold = bookings.some((b) => !b.isPaid && paymentDeadline(b) > Date.now());
  const now = useNow(hasPendingHold);

  const turnOnAlerts = async () => {
    const result = await requestBookingAlerts();
    setAlertsState(result);
    if (result === "granted") toast.success("Booking alerts are on");
    else if (result === "denied") toast.error("Alerts are blocked. Allow them in your browser's site settings.");
  };

  const getMyBookings = async () => {
    try {
      const headers = { Authorization: `Bearer ${await getToken()}` };
      const [{ data }, reviewsRes] = await Promise.all([
        axios.get("/users/bookings", { headers }),
        axios.get("/reviews/mine", { headers }).catch(() => null),
      ]);
      if (data.success) {
        setBookings(data.bookings);
      }
      if (reviewsRes?.data?.success) {
        setReviewsByBooking(
          Object.fromEntries(reviewsRes.data.reviews.map((r) => [String(r.booking), r])),
        );
      }
    } catch (error) {
      console.log(error);
    } finally {
      setIsLoading(false);
    }
  };

  const verifyAndLoad = async () => {
    const sessionId = searchParams.get("session_id");
    if (sessionId) {
      try {
        const { data } = await axios.post(
          "/bookings/verify-payment",
          { sessionId },
          { headers: { Authorization: `Bearer ${await getToken()}` } },
        );
        if (data.success) {
          setJustPaidId(data.booking?._id ?? null);
          toast.success("Payment received");
        } else if (data.message) {
          toast.error(data.message);
        }
      } catch (err) {
        console.error("Verify payment error:", err);
      } finally {
        setSearchParams({});
      }
    }
    await getMyBookings();
  };

  useEffect(() => {
    if (user) {
      verifyAndLoad();
    }
  }, [user]);

  // The review notification links here with ?review=<bookingId>
  const reviewParam = searchParams.get("review");
  useEffect(() => {
    if (!reviewParam || isLoading) return;
    const target = bookings.find((b) => b._id === reviewParam);
    if (target) setReviewBooking(target);
    setSearchParams({}, { replace: true });
  }, [reviewParam, isLoading, bookings, setSearchParams]);

  const submitReview = async (payload) => {
    try {
      const { data } = await axios.post("/reviews", payload, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      if (!data.success) throw new Error(data.message);
      setReviewsByBooking((prev) => ({ ...prev, [payload.bookingId]: data.review }));
      toast.success("Thanks! Your review is posted");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't post your review. Try again.");
      return false;
    }
  };

  if (isLoading) {
    return <Loading />;
  }

  // The ticket that was just paid for goes to the top so the confirmation is seen.
  const orderedBookings = justPaidId
    ? [...bookings].sort((a, b) => (a._id === justPaidId ? -1 : b._id === justPaidId ? 1 : 0))
    : bookings;
  const justPaid = bookings.find((item) => item._id === justPaidId);

  return (
    <div className={PAGE_PADDING}>
      <div className="max-w-4xl mx-auto">
        <PageHeader
          title="My bookings"
          summary={
            bookings.length > 0
              ? `${bookings.length} ${bookings.length === 1 ? "booking" : "bookings"}`
              : null
          }
        />

        {justPaid && (
          <p role="status" className="-mt-4 mb-8 flex items-start gap-2 text-emerald-300">
            <CheckCircle2Icon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              You're booked for {justPaid.show?.movie?.title}. Your ticket is on its way to
              {user?.email ? ` ${user.email}` : " your email"}. Show the entry QR at the theatre.
            </span>
          </p>
        )}

        {justPaid && alertsState === "default" && (
          <div className="-mt-4 mb-8 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <BellRingIcon className="w-5 h-5 shrink-0 text-gray-300" aria-hidden="true" />
            <p className="flex-1 min-w-[12rem] text-sm text-gray-300">
              Get an alert on this device when your booking status changes.
            </p>
            <button
              type="button"
              onClick={turnOnAlerts}
              className="px-4 py-2 rounded-full bg-primary hover:bg-primary-dull text-on-accent text-sm font-medium transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
            >
              Turn on alerts
            </button>
          </div>
        )}

        {reviewBooking && (
          <ReviewDialog
            booking={reviewBooking}
            existing={reviewsByBooking[reviewBooking._id]}
            onSubmit={submitReview}
            onClose={() => setReviewBooking(null)}
          />
        )}

        {passBooking && <EntryPass booking={passBooking} onClose={() => setPassBooking(null)} />}

        {bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            body="Pick a film, choose your seats, and your tickets will appear here."
            actionLabel="Browse movies"
            onAction={() => {
              navigate("/movies");
              scrollTo(0, 0);
            }}
          />
        ) : (
          <ul className="flex flex-col gap-4">
            {orderedBookings.map((item) => (
              <TicketCard
                key={item._id}
                item={item}
                imageBaseUrl={image_base_url}
                isNew={item._id === justPaidId}
                onShowPass={setPassBooking}
                review={reviewsByBooking[item._id]}
                onRate={setReviewBooking}
                now={now}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default MyBookings;
