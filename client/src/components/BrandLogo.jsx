import React from "react";

// The mark: a ticket stub with the seat from the seat map punched out of it.
// Kept in sync with src/assets/favicon.svg.
export const BrandMark = ({ className = "w-8 h-8" }) => (
  <svg viewBox="0 0 32 32" className={`text-white ${className}`} aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      fillRule="evenodd"
      d="M5 6h22a3 3 0 0 1 3 3v4a3 3 0 0 0 0 6v4a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-4a3 3 0 0 0 0-6V9a3 3 0 0 1 3-3Zm8 5.5a2.5 2.5 0 0 0-2.5 2.5v4.5h11V14a2.5 2.5 0 0 0-2.5-2.5h-6Zm-3.5 8.5a1 1 0 0 0-1 1v.5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1V21a1 1 0 0 0-1-1h-13Z"
    />
  </svg>
);

const BrandLogo = ({ className = "" }) => {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <BrandMark />
      <span className="font-marquee text-[26px] font-bold leading-none text-white">TicketShow</span>
    </span>
  );
};

export default BrandLogo;
