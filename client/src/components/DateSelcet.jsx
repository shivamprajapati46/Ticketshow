import React, { useState } from "react";
import BlureCircle from "./BlureCircle";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const MAX_VISIBLE_DATES = 5;

const DateSelcet = ({ dateTime, id }) => {
  const navigate = useNavigate();
  const dates = Object.keys(dateTime || {});
  const [selected, setSelected] = useState(null);
  const [startIdx, setStartIdx] = useState(0);

  const visibleDates = dates.slice(startIdx, startIdx + MAX_VISIBLE_DATES);

  const onBookHandler = () => {
    if (!selected) {
      toast.error("Please select a date");
      return;
    }
    navigate(`/movies/${id}/${selected}`);
    scrollTo(0, 0);
  };

  return (
    <div id="dateSelect" className="pt-20">
      <div className="flex flex-col items-center text-center">
        <p className="text-xl font-semibold text-white">Choose Date</p>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          {selected
            ? `Selected: ${new Date(selected).toLocaleDateString("en-US", {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}`
            : "Pick a date to book your seats"}
        </p>
      </div>

      <div className="max-w-lg mx-auto mt-4 flex items-center justify-center gap-3 relative p-5 sm:p-6 bg-primary/10 border border-primary/20 rounded-2xl overflow-hidden">
        <BlureCircle top="-100px" left="-100px" />
        <BlureCircle top="100px" right="0px" />

        <button
          type="button"
          disabled={startIdx <= 0}
          onClick={() => setStartIdx((i) => Math.max(0, i - 1))}
          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition shrink-0"
          aria-label="Previous dates"
        >
          <ChevronLeftIcon className="w-4 h-4" />
        </button>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {visibleDates.map((date) => {
            const isSelected = selected === date;
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelected(date)}
                className={`flex flex-col items-center justify-center w-14 h-14 rounded-lg text-sm leading-tight cursor-pointer transition-all duration-200 ${
                  isSelected
                    ? "bg-primary text-white shadow-md shadow-primary/40"
                    : "bg-[#14151c] border border-primary/60 text-gray-200 hover:border-primary"
                }`}
              >
                <span className="font-semibold">
                  {new Date(date).getDate()}
                </span>
                <span className="text-[11px] uppercase text-gray-300">
                  {new Date(date).toLocaleDateString("en-US", {
                    month: "short",
                  })}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={startIdx + MAX_VISIBLE_DATES >= dates.length}
          onClick={() =>
            setStartIdx((i) =>
              Math.min(dates.length - MAX_VISIBLE_DATES, i + 1),
            )
          }
          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition shrink-0"
          aria-label="Next dates"
        >
          <ChevronRightIcon className="w-4 h-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={onBookHandler}
        className="mt-5 mx-auto block bg-primary hover:bg-primary-dull text-white px-8 py-2.5 rounded-full text-sm font-medium transition-all cursor-pointer shadow-md shadow-primary/30 active:scale-95"
      >
        Book Now
      </button>
    </div>
  );
};

export default DateSelcet;
