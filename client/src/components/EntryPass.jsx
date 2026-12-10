import { useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { XIcon } from "lucide-react";
import { dateFormate } from "../lib/dateFormat";

// Full-screen pass shown at the theatre door. The QR always sits on white so
// scanners read it in both themes and on dim phone screens.
const EntryPass = ({ booking, onClose }) => {
  const closeRef = useRef(null);
  const movie = booking.show?.movie;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="entry-pass-title"
        className="relative w-full max-w-sm rounded-2xl bg-surface border border-white/10 p-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close entry pass"
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <XIcon className="w-5 h-5" />
        </button>

        <h2 id="entry-pass-title" className="font-marquee text-3xl font-bold leading-none text-white text-balance pr-8">
          {movie?.title}
        </h2>
        {booking.show?.showDateTime && (
          <p className="mt-2 text-sm text-gray-300">{dateFormate(booking.show.showDateTime)}</p>
        )}

        <div className="mt-5 mx-auto w-fit rounded-xl bg-[#FFFFFF] p-4">
          <QRCodeSVG
            value={booking.entryCode}
            size={220}
            level="M"
            bgColor="#FFFFFF"
            fgColor="#0B0C10"
            title={`Entry QR code for ${movie?.title || "your booking"}`}
          />
        </div>

        <p className="mt-4 text-sm text-gray-300">
          Seats <span className="font-semibold text-white tabular-nums">{booking.bookedSeats?.join(", ")}</span>
        </p>
        <p className="mt-1 text-xs text-gray-400 tabular-nums">
          Booking {booking._id.slice(-8).toUpperCase()}
        </p>
        <p className="mt-4 text-sm text-gray-300 text-pretty">
          Show this code at the theatre entrance. It works once, for this show only.
        </p>
      </div>
    </div>
  );
};

export default EntryPass;
