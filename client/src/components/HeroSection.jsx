import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  FilmIcon,
  PlayIcon,
  SparklesIcon,
  StarIcon,
  TicketIcon,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";

const HeroSection = () => {
  const navigate = useNavigate();
  const { shows, image_base_url } = useAppContext();
  const [activeIndex, setActiveIndex] = useState(0);

  const featuredMovies = shows.slice(0, 5);

  useEffect(() => {
    if (featuredMovies.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featuredMovies.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [featuredMovies.length]);

  const activeMovie = featuredMovies[activeIndex];

  return (
    <section className="relative min-h-screen flex items-center px-6 md:px-16 lg:px-36 pt-28 pb-16 overflow-hidden">
      {/* Animated Motion Background Orbs & Grid */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(167,139,250,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(167,139,250,0.4) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        <div className="animate-float-slow absolute -top-24 -left-20 w-96 h-96 rounded-full bg-primary/25 blur-[110px]" />
        <div className="animate-float-reverse absolute bottom-0 right-0 w-[420px] h-[420px] rounded-full bg-indigo-600/20 blur-[120px]" />
      </div>

      <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left: Editorial Copy & CTAs */}
        <div className="lg:col-span-7 flex flex-col items-start gap-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/15 border border-primary/35 text-xs sm:text-sm text-violet-200 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
            <span>Live Seat Selection • Instant Confirmation</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-[66px] font-bold leading-[1.08] tracking-tight text-white">
            Experience{" "}
            <span className="bg-gradient-to-r from-primary via-violet-400 to-indigo-400 bg-clip-text text-transparent">
              Cinema
            </span>
            <br />
            Like Never Before
          </h1>

          <p className="max-w-lg text-sm sm:text-base text-gray-300 leading-relaxed">
            Discover blockbuster releases, pick Silver, Gold, or Platinum seats
            in real time, and check out in seconds with TicketShow.
          </p>

          <div className="flex flex-wrap items-center gap-4 mt-2">
            <button
              type="button"
              onClick={() => {
                navigate("/movies");
                scrollTo(0, 0);
              }}
              className="flex items-center gap-2 px-7 py-3 rounded-full bg-primary hover:bg-primary-dull text-white text-sm font-medium transition cursor-pointer shadow-lg shadow-primary/35 active:scale-95"
            >
              Explore Movies
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                navigate("/upcoming");
                scrollTo(0, 0);
              }}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-gray-200 text-sm font-medium transition cursor-pointer"
            >
              <PlayIcon className="w-4 h-4 text-primary" />
              Upcoming Shows
            </button>
          </div>

          {/* Quick Stats */}
          <div className="flex flex-wrap items-center gap-8 pt-6 mt-2 border-t border-white/10 text-xs sm:text-sm text-gray-400">
            <div>
              <p className="text-xl font-semibold text-white">
                {shows.length || "10+"}
              </p>
              <p>Now Showing</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-white">3 Tiers</p>
              <p>Silver • Gold • Platinum</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-white">10 Min</p>
              <p>Smart Seat Hold</p>
            </div>
          </div>
        </div>

        {/* Right: Animated Motion Visual Showcase */}
        <div className="lg:col-span-5 relative flex items-center justify-center">
          <div className="relative w-full max-w-sm">
            {/* Rotating Glow Ring Behind Card */}
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-primary/30 via-violet-500/10 to-indigo-500/30 blur-2xl animate-pulse" />

            {/* Main Showcase Card */}
            <div className="animate-float-slow relative rounded-3xl bg-[#11121a]/90 border border-white/15 p-3 shadow-2xl backdrop-blur-xl">
              {activeMovie ? (
                <div
                  onClick={() => {
                    navigate(`/movies/${activeMovie._id}`);
                    scrollTo(0, 0);
                  }}
                  className="cursor-pointer group"
                >
                  <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-gray-900">
                    <img
                      src={
                        image_base_url +
                        (activeMovie.poster_path || activeMovie.backdrop_path)
                      }
                      alt={activeMovie.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                    <span className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-xs text-white border border-white/15">
                      <StarIcon className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      {activeMovie.vote_average?.toFixed(1)}
                    </span>

                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-xs text-primary font-medium uppercase tracking-wider">
                        Featured Show
                      </p>
                      <h3 className="text-xl font-semibold text-white truncate mt-0.5">
                        {activeMovie.title}
                      </h3>
                      <p className="text-xs text-gray-300 truncate mt-1">
                        {activeMovie.genres
                          ?.slice(0, 2)
                          .map((g) => g.name)
                          .join(" • ")}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="aspect-[4/5] rounded-2xl bg-gradient-to-br from-primary/20 via-[#141520] to-indigo-900/30 flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-primary/20 border border-primary/40 flex items-center justify-center text-primary mb-4">
                    <FilmIcon className="w-8 h-8" />
                  </div>
                  <p className="text-lg font-semibold text-white">TicketShow</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Book your favorite movies in seconds
                  </p>
                </div>
              )}

              {/* Carousel Dots */}
              {featuredMovies.length > 1 && (
                <div className="flex items-center justify-center gap-1.5 pt-3 pb-1">
                  {featuredMovies.map((m, idx) => (
                    <button
                      key={m._id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Show ${m.title}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeIndex
                          ? "w-6 bg-primary"
                          : "w-1.5 bg-white/25 hover:bg-white/50"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Floating Ticket Badge (Top Left) */}
            <div className="animate-float-reverse hidden sm:flex items-center gap-2.5 absolute -top-5 -left-8 px-4 py-2.5 rounded-2xl bg-[#161722]/95 border border-primary/40 shadow-xl backdrop-blur-md">
              <span className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
                <TicketIcon className="w-4 h-4" />
              </span>
              <div className="text-xs">
                <p className="font-semibold text-white">Platinum • Gold</p>
                <p className="text-gray-400">Tiered Cinema Seats</p>
              </div>
            </div>

            {/* Floating Sparkle Pill (Bottom Right) */}
            <div className="animate-float-slow hidden sm:flex items-center gap-2 absolute -bottom-4 -right-6 px-3.5 py-2 rounded-full bg-[#161722]/95 border border-white/15 shadow-xl backdrop-blur-md text-xs text-gray-200">
              <SparklesIcon className="w-3.5 h-3.5 text-primary" />
              <span>Instant Email Pass</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
