import React, { useId } from "react";
import { SearchIcon, XIcon } from "lucide-react";

const SearchField = ({ value, onChange, label, placeholder }) => {
  const inputId = useId();

  return (
    <div className="relative w-full sm:w-80">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <SearchIcon
        className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      />
      <input
        id={inputId}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-11 pr-11 py-3 rounded-full bg-white/5 border border-white/15 focus:border-beam/60 text-base text-white placeholder:text-gray-500 outline-none transition-colors [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer focus-visible:outline-2 focus-visible:outline-beam"
          aria-label="Clear search"
        >
          <XIcon className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default SearchField;
