import React, { useState } from "react";
import { dummyTrailers } from "../assets/assets";
import ReactPlayer from "react-player";
import BlureCircle from "./BlureCircle";
import { FilmIcon, PlayIcon } from "lucide-react";

const TrailersSection = () => {
  const [currentTrailer, setCurrentTrailer] = useState(dummyTrailers[0]);

  return (
    <section className="relative px-4 sm:px-6 lg:px-36 py-16 overflow-hidden">
      <BlureCircle top="40px" left="-80px" />
      <BlureCircle bottom="20px" right="-80px" />

      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-medium">
            <FilmIcon className="w-3.5 h-3.5" />
            Official Trailers
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold text-white mt-2">
            Watch Latest Trailers
          </h2>
        </div>

        {/* Main Video Frame */}
        <div className="relative rounded-2xl p-1.5 bg-gradient-to-br from-primary/30 via-white/10 to-indigo-500/20 shadow-2xl shadow-primary/10">
          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#0c0d13]">
            <ReactPlayer
              url={currentTrailer.videoUrl}
              controls={true}
              width="100%"
              height="100%"
              className="absolute top-0 left-0"
            />
          </div>
        </div>

        {/* Trailer Thumbnail Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 mt-6">
          {dummyTrailers.map((trailer, index) => {
            const isActive = currentTrailer.videoUrl === trailer.videoUrl;
            return (
              <button
                key={trailer.image}
                type="button"
                onClick={() => setCurrentTrailer(trailer)}
                className={`group relative aspect-video rounded-xl overflow-hidden border transition-all duration-300 cursor-pointer ${
                  isActive
                    ? "border-primary ring-2 ring-primary/50 scale-[1.02] shadow-lg shadow-primary/25"
                    : "border-white/10 opacity-75 hover:opacity-100 hover:-translate-y-1 hover:border-primary/40"
                }`}
              >
                <img
                  src={trailer.image}
                  alt={`Trailer ${index + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500 brightness-75"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                {isActive && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-primary text-[10px] font-medium text-white shadow">
                    Playing
                  </span>
                )}

                <span
                  className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center transition duration-300 ${
                    isActive
                      ? "bg-primary text-white shadow-lg shadow-primary/40"
                      : "bg-black/65 backdrop-blur-sm border border-white/25 text-white group-hover:bg-primary group-hover:border-primary"
                  }`}
                >
                  <PlayIcon className="w-4 h-4 fill-current ml-0.5" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TrailersSection;
