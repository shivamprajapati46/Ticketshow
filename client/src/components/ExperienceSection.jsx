import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRightIcon, FilmIcon, SparklesIcon, TicketIcon } from "lucide-react";
import BlureCircle from "./BlureCircle";

const Sparkle = ({ className = "" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={`w-5 h-5 ${className}`}
  >
    <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
  </svg>
);

const ExperienceSection = () => {
  const navigate = useNavigate();

  return (
    <section className="relative px-6 md:px-16 lg:px-24 xl:px-40 py-24 overflow-hidden">
      <BlureCircle top="10%" left="-80px" />
      <BlureCircle bottom="0%" right="-80px" />

      {/* Decorative 4-point sparkles */}
      <Sparkle className="hidden sm:block absolute top-16 left-16 text-primary/70 animate-pulse" />
      <Sparkle className="hidden sm:block absolute bottom-28 left-24 text-violet-400/60" />
      <Sparkle className="hidden sm:block absolute bottom-24 right-20 text-indigo-400/60 animate-pulse" />

      <div className="relative max-w-4xl mx-auto flex flex-col items-center text-center">
        {/* Decorative dashed connector lines (desktop) */}
        <svg
          viewBox="0 0 800 320"
          fill="none"
          className="hidden md:block absolute inset-0 w-full h-full pointer-events-none"
        >
          <path
            d="M 105 155 L 105 225 Q 105 250 130 250 L 205 250"
            stroke="rgba(167, 139, 250, 0.45)"
            strokeWidth="2.5"
            strokeDasharray="6 6"
          />
          <path
            d="M 655 155 L 725 155 Q 750 155 750 130 L 750 85 Q 750 65 775 65"
            stroke="rgba(167, 139, 250, 0.45)"
            strokeWidth="2.5"
            strokeDasharray="6 6"
          />
        </svg>

        {/* Line 1: book [→] [Gradient Capsule + Ticket/Popcorn] */}
        <div className="relative flex flex-wrap items-center justify-center gap-3 sm:gap-5">
          <span className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white">
            book
          </span>

          <span className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/40">
            <ArrowRightIcon className="w-6 h-6 sm:w-7 sm:h-7" />
          </span>

          <div className="relative flex items-center h-14 sm:h-18 px-3 sm:px-4 rounded-full bg-gradient-to-r from-primary via-violet-500 to-indigo-500 p-1 shadow-xl shadow-primary/25">
            <div className="w-12 sm:w-16 h-full" />
            <div className="flex items-center gap-2 bg-[#14151c]/90 backdrop-blur-md border border-white/15 rounded-full px-3 sm:px-4 h-11 sm:h-14 shadow-inner">
              <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-primary">
                <TicketIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <span className="text-lg sm:text-2xl">🍿</span>
            </div>
          </div>
        </div>

        {/* Line 2: [Node] [Glass Pill] a seat [Slider Pill] */}
        <div className="relative flex flex-wrap items-center justify-center gap-3 sm:gap-5 mt-3 sm:mt-4">
          <div className="relative flex items-center">
            <span className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-primary/25 border border-primary/50 flex items-center justify-center">
              <span className="w-3 h-3 rounded-full bg-primary ring-4 ring-primary/30" />
            </span>
            <span className="-ml-5 w-16 sm:w-20 h-9 sm:h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg">
              <span className="w-6 h-0.5 rounded-full bg-white/80" />
            </span>
          </div>

          <span className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white">
            a seat
          </span>

          <div className="w-28 sm:w-36 h-10 sm:h-12 rounded-full border-2 border-white/30 bg-white/[0.03] flex items-center justify-between px-3">
            <span className="w-full h-0.5 bg-white/30 relative flex items-center justify-center">
              <span className="w-4 h-4 rounded-full bg-primary shadow-md shadow-primary/60" />
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-violet-400 shrink-0 ml-2" />
          </div>
        </div>

        {/* Line 3: [Overlapping Circles + Film Pill] together */}
        <div className="relative flex flex-wrap items-center justify-center gap-4 sm:gap-5 mt-3 sm:mt-4">
          <div className="relative flex items-center">
            <span className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-primary to-violet-400 opacity-90" />
            <span className="-ml-6 w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-indigo-500/40 backdrop-blur-sm border border-indigo-400/30" />
            <span className="absolute left-1/2 -translate-x-1/2 px-4 sm:px-5 h-9 sm:h-11 rounded-full bg-[#14151c]/95 border border-white/20 flex items-center justify-center shadow-lg">
              <FilmIcon className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
            </span>
          </div>

          <span className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white">
            together
          </span>
        </div>

        {/* Subtitle */}
        <p className="mt-10 max-w-md text-sm sm:text-base text-gray-400 leading-relaxed">
          TicketShow connects movie lovers to live tiered seating, instant
          email confirmations, and effortless checkout — faster.{" "}
          <SparklesIcon className="inline w-4 h-4 text-primary ml-0.5" />
        </p>

        {/* CTAs */}
        <div className="mt-7 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => {
              navigate("/movies");
              scrollTo(0, 0);
            }}
            className="px-8 py-3 rounded-full bg-primary hover:bg-primary-dull text-white text-sm font-medium transition cursor-pointer shadow-lg shadow-primary/30 active:scale-95"
          >
            Book a Show Now
          </button>


        </div>
      </div>
    </section>
  );
};

export default ExperienceSection;
