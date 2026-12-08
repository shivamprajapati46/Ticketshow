import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArmchairIcon,
  CalendarIcon,
  ClockIcon,
  CreditCardIcon,
  TicketIcon,
} from "lucide-react";
import { toast } from "react-hot-toast";
import Loading from "./../components/Loading";
import BlureCircle from "./../components/BlureCircle";
import timeFormat from "./../lib/timeFormate";
import { dateFormate } from "./../lib/dateFormat";
import { useAppContext } from "./../context/AppContext";

const getBookingStatus = (item) => {
  const showDate = item.show?.showDateTime
    ? new Date(item.show.showDateTime)
    : null;
  const isShowPassed = showDate ? showDate < new Date() : false;

  if (isShowPassed) {
    return item.isPaid
      ? {
          label: "Completed",
          badgeClass:
            "bg-primary/15 border-primary/35 text-violet-300",
          canPay: false,
        }
      : {
          label: "Expired",
          badgeClass:
            "bg-white/5 border-white/15 text-gray-400",
          canPay: false,
        };
  }

  if (item.isPaid) {
    return {
      label: "Paid",
      badgeClass:
        "bg-green-500/15 border-green-500/35 text-green-400",
      canPay: false,
    };
  }

  return {
    label: "Payment Pending",
    badgeClass:
      "bg-amber-500/15 border-amber-500/35 text-amber-300",
    canPay: true,
  };
};

const MyBookings = () => {
  const currency = import.meta.env.VITE_CURRENCY || "$";
  const { axios, getToken, user, image_base_url } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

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
          toast.success("Payment successful!");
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

  return !isLoading ? (
    <div className="relative px-4 sm:px-6 lg:px-36 lg:py-32 py-24 min-h-screen overflow-hidden">
      <BlureCircle top="120px" left="-60px" />
      <BlureCircle bottom="80px" right="-60px" />

      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-medium">
            <TicketIcon className="w-3.5 h-3.5" />
            Your Tickets
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white mt-2">
            My Bookings
          </h1>
        </div>

        {bookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 rounded-2xl bg-white/[0.02] border border-white/10 text-center px-4">
            <TicketIcon className="w-12 h-12 text-primary/60 mb-3" />
            <h2 className="text-xl font-semibold text-white">
              No bookings yet
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              Explore now showing movies and book your favorite seats.
            </p>
            <button
              type="button"
              onClick={() => {
                navigate("/movies");
                scrollTo(0, 0);
              }}
              className="mt-5 px-7 py-2.5 rounded-full bg-primary hover:bg-primary-dull text-white text-sm font-medium transition cursor-pointer shadow-lg shadow-primary/30"
            >
              Explore Movies
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {bookings.map((item) => {
              const status = getBookingStatus(item);
              return (
                <div
                  key={item._id}
                  className="flex items-stretch justify-between gap-4 bg-white/[0.03] border border-white/10 hover:border-primary/45 rounded-2xl p-3.5 transition duration-200"
                >
                  {/* Left: Small Poster + Details + Seats */}
                  <div className="flex gap-3.5 min-w-0 flex-1">
                    <img
                      src={
                        image_base_url +
                        (item.show?.movie?.poster_path ||
                          item.show?.movie?.backdrop_path)
                      }
                      alt={item.show?.movie?.title || "Movie"}
                      className="w-20 h-24 rounded-xl object-cover shrink-0 bg-[#12131c]"
                    />

                    <div className="flex flex-col justify-between min-w-0">
                      <div>
                        <h2 className="text-sm sm:text-base font-semibold text-white truncate">
                          {item.show?.movie?.title}
                        </h2>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-400 mt-1">
                          <span className="flex items-center gap-1">
                            <ClockIcon className="w-3 h-3 text-primary" />
                            {timeFormat(item.show?.movie?.runtime)}
                          </span>
                          <span className="flex items-center gap-1">
                            <CalendarIcon className="w-3 h-3 text-primary" />
                            {dateFormate(item.show?.showDateTime)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 mt-2">
                        <ArmchairIcon className="w-3.5 h-3.5 text-primary mr-0.5 shrink-0" />
                        {(item.bookedSeats || []).map((seat) => (
                          <span
                            key={seat}
                            className="px-2 py-0.5 rounded bg-primary/15 border border-primary/35 text-violet-200 text-[11px] font-medium"
                          >
                            {seat}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Price + Dynamic Status + Pay Now */}
                  <div className="flex flex-col items-end justify-between border-l border-white/10 pl-3.5 shrink-0">
                    <div className="flex flex-col items-end gap-1.5">
                      <p className="text-lg sm:text-xl font-bold text-white">
                        {currency} {item.amount}
                      </p>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${status.badgeClass}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    {status.canPay && item.paymentLink && (
                      <a
                        href={item.paymentLink}
                        className="flex items-center gap-1 bg-primary hover:bg-primary-dull px-3.5 py-1.5 text-[11px] rounded-full font-medium cursor-pointer transition shadow-md shadow-primary/30"
                      >
                        <CreditCardIcon className="w-3 h-3" />
                        Pay Now
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  ) : (
    <Loading />
  );
};

export default MyBookings;
