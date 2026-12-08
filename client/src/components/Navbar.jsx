import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import {
  MenuIcon,
  XIcon,
  TicketPlus,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useAppContext } from "./../context/AppContext";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const navigate = useNavigate();
  const { user, openAuthModal, logout, favoriteMovies } = useAppContext();

  const initial = user?.name?.charAt(0)?.toUpperCase() || "U";

  useEffect(() => {
    setImgError(false);
  }, [user?.image]);

  return (
    <div className="fixed top-0 left-0 z-50 w-full flex items-center justify-between px-6 md:px-16 lg:px-36 py-5">
      <Link to="/" className="max-md:flex-1">
        <BrandLogo />
      </Link>

      <div
        className={`max-md:absolute max-md:top-0 max-md:left-0 max-md:font-medium 
      max-md:text-lg z-50 flex flex-col md:flex-row items-center 
      max-md:justify-center gap-8 min-md:px-8  py-3 max-md:h-screen
      min-md:rounded-full backdrop-blur bg-black/70  md:bg-white/10  md:border
      border-gray-300/20 overflow-hidden transition-[width] duration-300 ${isOpen ? "max-md:w-full" : "max-md:w-0"}`}
      >
        <XIcon
          className="md:hidden absolute top-6 right-6 w-6 h-6 cursor-pointer"
          onClick={() => setIsOpen(!isOpen)}
        />
        <Link onClick={() => { scrollTo(0, 0); setIsOpen(false); }} to="/">
          Home
        </Link>
        <Link onClick={() => { scrollTo(0, 0); setIsOpen(false); }} to="/movies">
          Movies
        </Link>
        <Link onClick={() => { scrollTo(0, 0); setIsOpen(false); }} to="/upcoming">
          Upcoming
        </Link>
        <Link onClick={() => { scrollTo(0, 0); setIsOpen(false); }} to="/releases">
          Releases
        </Link>
        {favoriteMovies.length > 0 && (
          <Link onClick={() => { scrollTo(0, 0); setIsOpen(false); }} to="/favorite">
            Favorites
          </Link>
        )}
      </div>

      <div className="flex items-center gap-6">
        {!user ? (
          <button
            onClick={openAuthModal}
            className="px-4 py-1 sm:px-7 sm:py-2 bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer"
          >
            Login
          </button>
        ) : (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((prev) => !prev)}
              className="w-9 h-9 rounded-full overflow-hidden border border-primary/60 ring-2 ring-primary/25 bg-gradient-to-br from-primary to-indigo-500 flex items-center justify-center text-sm font-semibold text-white cursor-pointer transition hover:scale-105"
              title={user.name}
            >
              {user.image && !imgError ? (
                <img
                  src={user.image}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                initial
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-3 w-56 rounded-2xl bg-[#12131c]/95 backdrop-blur-xl border border-primary/30 shadow-2xl shadow-primary/15 py-2 text-sm text-gray-200 z-50 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-white/10 bg-primary/5">
                  <p className="font-medium text-white truncate">{user.name}</p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{user.email}</p>
                </div>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    navigate("/my-bookings");
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-2.5 hover:bg-primary/15 hover:text-white transition cursor-pointer text-left"
                >
                  <TicketPlus className="w-4 h-4 text-primary" />
                  My Bookings
                </button>

                {user.role === "admin" && (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      navigate("/admin");
                    }}
                    className="w-full px-4 py-2.5 flex items-center gap-2.5 hover:bg-primary/15 hover:text-white transition cursor-pointer text-left"
                  >
                    <ShieldCheck className="w-4 h-4 text-primary" />
                    Admin Dashboard
                  </button>
                )}

                <div className="my-1 border-t border-white/10" />

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-2.5 text-violet-300 hover:bg-primary/15 hover:text-primary transition cursor-pointer text-left"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <MenuIcon
        className="max-md:ml-4 md:hidden w-8 h-8 cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      />
    </div>
  );
};

export default Navbar;
