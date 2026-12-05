import React, { useState } from "react";
import { Link } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";
import { assets } from "./../../assets/assets";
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
        <img src={assets.logo} alt="logo" className="w-36 h-auto" />
      </Link>

      {user && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="w-9 h-9 rounded-full overflow-hidden border border-white/30 bg-primary flex items-center justify-center text-sm font-semibold cursor-pointer"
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
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#15161b] border border-gray-700/70 shadow-xl py-2 text-sm text-gray-200 z-50">
              <div className="px-4 py-2 border-b border-gray-700/60">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium truncate">{displayName}</p>
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-primary text-[10px] font-medium">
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
                className="w-full px-4 py-2 flex items-center gap-2 text-red-400 hover:bg-white/10 transition cursor-pointer text-left"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminNavbar;
