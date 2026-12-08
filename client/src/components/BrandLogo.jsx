import React from "react";
import { TicketIcon } from "lucide-react";

const BrandLogo = ({ className = "" }) => {
  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/20 border border-primary/40 text-primary shadow-sm">
        <TicketIcon className="w-4 h-4" />
      </span>
      <span className="text-xl font-bold tracking-tight text-white">
        Ticket<span className="text-primary">Show</span>
      </span>
    </div>
  );
};

export default BrandLogo;
