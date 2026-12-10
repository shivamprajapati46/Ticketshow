import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { StarIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import timeFormat from "../lib/timeFormate";
import { SEAT_TIERS, tierRowRange } from "../lib/seatTiers";

const SEATS_PER_SIDE = 7;
const ROW_STAGGER_MS = 90;

const SeatMap = () => {
  const [focusedTier, setFocusedTier] = useState(null);
  let rowIndex = 0;

  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-6 sm:gap-10">
      <div aria-hidden="true" className="flex flex-col gap-4">
        {SEAT_TIERS.map((tier) => {
          const dimmed = focusedTier && focusedTier !== tier.id;
          return (
            <div
              key={tier.id}
              className={`flex flex-col gap-1.5 transition-opacity duration-300 ${dimmed ? "opacity-20" : "opacity-100"}`}
            >
              {tier.rows.map((row) => {
                const delay = rowIndex++ * ROW_STAGGER_MS + 300;
                return (
                  <div
                    key={row}
                    className="seat-row flex items-center gap-3"
                    style={{ animationDelay: `${delay}ms` }}
                  >
                    <span className="w-3 text-xs text-gray-500 tabular-nums">{row}</span>
                    <div className="flex gap-1">
                      {Array.from({ length: SEATS_PER_SIDE }).map((_, i) => (
                        <span key={i} className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-t-[4px] rounded-b-[1px] ${tier.swatch}`} />
                      ))}
                    </div>
                    <div className="flex gap-1 ml-2 sm:ml-3">
                      {Array.from({ length: SEATS_PER_SIDE }).map((_, i) => (
                        <span key={i} className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-t-[4px] rounded-b-[1px] ${tier.swatch}`} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <ul className="flex sm:flex-col gap-2 sm:gap-3" aria-label="Seat tiers">
        {SEAT_TIERS.map((tier) => (
          <li key={tier.id}>
            <button
              type="button"
              aria-pressed={focusedTier === tier.id}
              onClick={() => setFocusedTier((current) => (current === tier.id ? null : tier.id))}
              className="text-left px-2 py-1.5 -mx-2 rounded-md cursor-pointer hover:bg-white/5 transition-colors focus-visible:outline-2 focus-visible:outline-beam"
            >
              <span className={`font-marquee block text-xl font-bold ${tier.text}`}>{tier.name}</span>
              <span className="block text-xs text-gray-400">
                Rows {tierRowRange(tier)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

const HeroSection = () => {
  const navigate = useNavigate();
  const { shows, image_base_url } = useAppContext();
  const [activeIndex, setActiveIndex] = useState(0);

  const featuredMovies = shows.slice(0, 5);
  const activeMovie = featuredMovies[activeIndex];

  const goTo = (path) => {
    navigate(path);
    scrollTo(0, 0);
  };

  return (
    <section className="relative px-4 sm:px-8 md:px-16 lg:px-36 pt-28 pb-20 overflow-hidden">
      {/* The screen */}
      <div className="relative">
        <div className="theme-dark cinema-screen relative aspect-[16/9] sm:aspect-[21/9] overflow-hidden bg-[#1a1622] shadow-[0_30px_120px_-30px_rgba(238,241,246,0.22)]">
          {activeMovie ? (
            <>
              <img
                key={activeMovie._id}
                src={image_base_url + (activeMovie.backdrop_path || activeMovie.poster_path)}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute left-5 right-5 bottom-5 sm:left-10 sm:bottom-8 sm:right-10">
                <p className="font-marquee text-4xl sm:text-7xl lg:text-8xl xl:text-[128px] font-extrabold leading-[0.88] text-beam text-balance max-w-4xl">
                  {activeMovie.title}
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-3 text-sm text-gray-200">
                  {activeMovie.vote_average > 0 && (
                    <span className="flex items-center gap-1">
                      <StarIcon className="w-4 h-4 text-tier-gold fill-tier-gold" aria-hidden="true" />
                      <span className="tabular-nums">{activeMovie.vote_average.toFixed(1)}</span>
                      <span className="sr-only">rating</span>
                    </span>
                  )}
                  {activeMovie.genres?.length > 0 && (
                    <span>{activeMovie.genres.slice(0, 2).map((g) => g.name).join(", ")}</span>
                  )}
                  {activeMovie.runtime > 0 && <span>{timeFormat(activeMovie.runtime)}</span>}
                </div>
              </div>
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
              <p className="font-marquee text-3xl sm:text-5xl font-bold text-beam/70">
                The lights are still on
              </p>
            </div>
          )}
        </div>
        <div className="screen-spill absolute left-0 right-0 top-full h-64 pointer-events-none" />
      </div>

      {/* Below the screen: what's on, and the seats */}
      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-10 mt-14">
        <div className="lg:col-span-6 xl:col-span-7 flex flex-col items-start">
          <h1 className="font-marquee text-4xl sm:text-5xl font-bold leading-none text-white">
            Pick a film. Pick your row.
          </h1>
          <p className="mt-4 max-w-md text-gray-400 leading-relaxed">
            See every seat before you pay, choose your tier, and get your ticket by email
            the moment you book.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-7">
            <button
              type="button"
              onClick={() => goTo(activeMovie ? `/movies/${activeMovie._id}` : "/movies")}
              className="px-7 py-3 rounded-full bg-primary hover:bg-primary-dull text-on-accent font-medium transition cursor-pointer active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
            >
              {activeMovie ? `Book ${activeMovie.title}` : "Browse movies"}
            </button>
            {activeMovie && (
              <button
                type="button"
                onClick={() => goTo("/movies")}
                className="px-6 py-3 rounded-full border border-white/15 hover:border-white/40 text-gray-200 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
              >
                All movies
              </button>
            )}
          </div>

          {featuredMovies.length > 1 && (
            <div className="mt-10 w-full">
              <p className="text-sm text-gray-400 mb-3">On screen now</p>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {featuredMovies.map((movie, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={movie._id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveIndex(idx)}
                      className={`font-marquee text-xl sm:text-2xl font-bold pb-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-beam ${
                        isActive
                          ? "text-white border-primary"
                          : "text-gray-400 border-transparent hover:text-gray-200"
                      }`}
                    >
                      {movie.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 xl:col-span-5 lg:justify-self-end">
          <SeatMap />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
