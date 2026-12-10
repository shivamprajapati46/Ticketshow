import React from "react";

// Shared top of the listing pages: marquee title, one line of context, optional search.
const PageHeader = ({ title, summary, children }) => (
  <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
    <div>
      <h1 className="font-marquee text-5xl sm:text-6xl font-bold leading-none text-white">{title}</h1>
      {summary && (
        <p className="mt-2 text-gray-400" aria-live="polite">
          {summary}
        </p>
      )}
    </div>
    {children}
  </div>
);

export const EmptyState = ({ title, body, actionLabel, onAction }) => (
  <div className="py-20 flex flex-col items-center text-center">
    <p className="font-marquee text-3xl sm:text-4xl font-bold text-white text-balance">{title}</p>
    {body && <p className="mt-2 max-w-sm text-gray-400">{body}</p>}
    {actionLabel && (
      <button
        type="button"
        onClick={onAction}
        className="mt-6 px-6 py-2.5 rounded-full border border-white/15 hover:border-white/40 text-gray-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const PAGE_PADDING = "px-4 sm:px-8 md:px-16 lg:px-36 pt-32 pb-24 min-h-screen";
export const MOVIE_GRID = "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-5 gap-y-10";

export default PageHeader;
