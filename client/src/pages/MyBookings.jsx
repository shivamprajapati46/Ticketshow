import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2Icon, Clock3Icon, HistoryIcon, XCircleIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import Loading from "./../components/Loading";
import PageHeader, { EmptyState, PAGE_PADDING } from "./../components/PageHeader";
import { dateFormate } from "./../lib/dateFormat";
import { getTierForSeat } from "./../lib/seatTiers";
import { useAppContext } from "./../context/AppContext";

// Every status pairs an icon and a word with its color, so it never relies on color alone.
const getBookingStatus = (item) => {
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

  return { label: "Payment pending", Icon: Clock3Icon, className: "text-amber-300", canPay: true };
};

const TicketCard = ({ item, currency, imageBaseUrl, isNew }) => {
  const status = getBookingStatus(item);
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
          {currency}
          {item.amount}
        </p>
        <p className={`flex items-center gap-1.5 text-sm ${status.className}`}>
          <status.Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
          {status.label}
        </p>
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
            className="ticket-stamp absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded border-2 border-emerald-400 text-emerald-400 font-marquee text-xl font-extrabold pointer-events-none"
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
  const currency = import.meta.env.VITE_CURRENCY || "$";
  const { axios, getToken, user, image_base_url } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [justPaidId, setJustPaidId] = useState(null);

  const getMyBookings = async () => {
    try {
      const { data } = await axios.get("/users/bookings", {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      if (data.success) {
        setBookings(data.bookings);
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
              {user?.email ? ` ${user.email}` : " your email"}.
            </span>
          </p>
        )}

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
                currency={currency}
                imageBaseUrl={image_base_url}
                isNew={item._id === justPaidId}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default MyBookings;
