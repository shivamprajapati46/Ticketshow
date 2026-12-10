import React, { useState } from "react";
import ReactPlayer from "react-player";
import { PlayIcon } from "lucide-react";
import { dummyTrailers } from "../assets/assets";

const TrailersSection = () => {
  const [currentTrailer, setCurrentTrailer] = useState(dummyTrailers[0]);

  return (
    <section className="px-4 sm:px-8 md:px-16 lg:px-36 py-20">
      <h2 className="font-marquee text-4xl sm:text-5xl font-bold text-white mb-8">Trailers</h2>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-9 relative w-full aspect-video rounded-lg overflow-hidden bg-black">
          <ReactPlayer
            url={currentTrailer.videoUrl}
            controls
            width="100%"
            height="100%"
            className="absolute top-0 left-0"
          />
        </div>

        <ul className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-3">
          {dummyTrailers.map((trailer, index) => {
            const isActive = currentTrailer.videoUrl === trailer.videoUrl;
            return (
              <li key={trailer.videoUrl}>
                <button
                  type="button"
                  aria-pressed={isActive}
                  aria-label={`Play trailer ${index + 1}`}
                  onClick={() => setCurrentTrailer(trailer)}
                  className={`relative block w-full aspect-video rounded-md overflow-hidden cursor-pointer transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam ${
                    isActive ? "ring-2 ring-primary" : "opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={trailer.image} alt="" loading="lazy" className="w-full h-full object-cover" />
                  {!isActive && (
                    <span className="absolute inset-0 theme-dark flex items-center justify-center bg-black/30">
                      <PlayIcon className="w-6 h-6 text-white fill-white" aria-hidden="true" />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

export default TrailersSection;
