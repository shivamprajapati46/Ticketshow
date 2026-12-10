import React, { useState } from "react";
import { Link } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";
import { assets } from "./../../assets/assets";
import BrandLogo from "./../BrandLogo";
import ThemeToggle from "./../ThemeToggle";
import { useAppContext } from "./../../context/AppContext";

const AdminNavbar = () => {
  const { user, logout } = useAppContext();
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const displayName = user?.name || "Admin";
  const avatar = !imgError && user?.image ? user.image : assets.profile;

  return (
    <div className="flex items-center justify-between px-6 md:px-10 h-16 border-b border-gray-300/30">
      <Link to="/admin">
        <BrandLogo />
      </Link>

      <div className="flex items-center gap-3">
      <ThemeToggle />
      {user && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="w-9 h-9 rounded-full overflow-hidden border border-white/20 bg-white/10 flex items-center justify-center text-sm font-semibold cursor-pointer transition hover:scale-105"
            title={displayName}
          >
            <img
              src={avatar}
              alt={displayName}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-3 w-56 rounded-2xl bg-surface/95 backdrop-blur-xl border border-primary/30 shadow-2xl shadow-black/30 py-2 text-sm text-gray-200 z-50 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 bg-primary/5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-white truncate">{displayName}</p>
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-primary/20 border border-primary/35 text-primary text-xs font-medium uppercase">
                    <ShieldCheck className="w-2.5 h-2.5" />
                    {user.role}
                  </span>
                </div>
                <p className="text-xs text-gray-400 truncate mt-0.5">
                  {user.email}
                </p>
              </div>

              <button
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                className="w-full px-4 py-2.5 flex items-center gap-2.5 text-gray-300 hover:bg-white/10 hover:text-white transition cursor-pointer text-left"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
};

export default AdminNavbar;
