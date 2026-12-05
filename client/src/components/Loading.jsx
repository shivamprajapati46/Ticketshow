import React, { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

const ShimmerCards = ({ count = 8 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="flex flex-col bg-gray-800/60 border border-white/10 rounded-2xl overflow-hidden"
      >
        <div className="aspect-video w-full shimmer" />
        <div className="p-4 space-y-3">
          <div className="h-4 w-3/4 rounded shimmer" />
          <div className="h-3 w-1/2 rounded shimmer" />
          <div className="space-y-2 pt-1">
            <div className="h-2.5 w-full rounded shimmer" />
            <div className="h-2.5 w-5/6 rounded shimmer" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

const ShimmerTable = ({ rows = 6 }) => (
  <div className="w-full max-w-5xl space-y-3 mt-4">
    <div className="h-10 w-full rounded-md shimmer" />
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-12 w-full rounded-md shimmer" />
    ))}
  </div>
);

const Loading = ({ variant = "default" }) => {
  const { nextUrl } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (nextUrl) {
      const timer = setTimeout(() => {
        navigate("/" + nextUrl);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [nextUrl, navigate]);

  if (variant === "cards") {
    return <ShimmerCards />;
  }

  if (variant === "table") {
    return <ShimmerTable />;
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 py-10 space-y-6">
      <div className="h-7 w-48 rounded-md shimmer" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-lg shimmer" />
        ))}
      </div>
      <ShimmerCards count={4} />
    </div>
  );
};

export default Loading;
