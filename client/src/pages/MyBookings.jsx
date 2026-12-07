import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import Loading from "./../components/Loading";
import BlureCircle from "./../components/BlureCircle";
import timeFormat from "./../lib/timeFormate";
import { dateFormate } from "./../lib/dateFormat";
import { useAppContext } from "./../context/AppContext";

const MyBookings = () => {
  const currency = import.meta.env.VITE_CURRENCY || "$";
  const { axios, getToken, user, image_base_url } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();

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
    <div className="relative px-6 md:px-16 lg:px-40 pt-30 md:pt-40 min-h-[80vh]">
      <BlureCircle top="100px" left="100px" />
      <div>
        <BlureCircle bottom="0px" left="600px" />
      </div>
      <h1 className="text-lg font-semibold mb-4">My Booking</h1>

      {bookings.length === 0 ? (
        <p className="text-gray-400 py-10">You have no bookings yet.</p>
      ) : (
        bookings.map((item) => (
          <div
            key={item._id}
            className="flex flex-col md:flex-row justify-between bg-primary/8 border border-primary/20 rounded-lg mt-4 p-2 max-w-3xl"
          >
            <div className="flex flex-col md:flex-row">
              <img
                src={image_base_url + item.show?.movie?.poster_path}
                alt={item.show?.movie?.title || "Movie"}
                className="md:max-w-45 aspect-video h-auto object-cover object-bottom rounded"
              />
              <div className="flex flex-col p-4">
                <p className="text-lg font-semibold">
                  {item.show?.movie?.title}
                </p>
                <p className="text-gray-400 text-sm">
                  {timeFormat(item.show?.movie?.runtime)}
                </p>
                <p className="text-gray-400 text-sm mt-auto">
                  {dateFormate(item.show?.showDateTime)}
                </p>
              </div>
            </div>

            <div className="flex flex-col md:items-end md:text-right justify-between p-4 gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-2xl font-semibold">
                  {currency} {item.amount}
                </p>
                {item.isPaid ? (
                  <span className="px-3 py-1 rounded-full bg-green-500/15 border border-green-500/30 text-green-400 text-xs font-medium">
                    Paid
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-medium">
                    Payment Pending
                  </span>
                )}
              </div>

              {!item.isPaid && item.paymentLink && (
                <a
                  href={item.paymentLink}
                  className="bg-primary hover:bg-primary-dull px-4 py-1.5 text-xs rounded-full font-medium cursor-pointer transition"
                >
                  Pay Now
                </a>
              )}

              <div className="text-sm">
                <p>
                  <span className="text-gray-400">Total Tickets: </span>
                  {item.bookedSeats?.length}
                </p>
                <p>
                  <span className="text-gray-400">Seat Number: </span>
                  {item.bookedSeats?.join(", ")}
                </p>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  ) : (
    <Loading />
  );
};

export default MyBookings;
