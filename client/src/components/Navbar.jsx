import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { assets } from "./../assets/assets";
import {
  MenuIcon,
  SearchIcon,
  XIcon,
  TicketPlus,
  LogOut,
  ShieldCheck,
  StarIcon,
} from "lucide-react";
import { useAppContext } from "./../context/AppContext";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchingApi, setSearchingApi] = useState(false);
  const [imgError, setImgError] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const isHomePage = location.pathname === "/";
  const { axios, user, openAuthModal, logout, favoriteMovies, shows, image_base_url } =
    useAppContext();

  const initial = user?.name?.charAt(0)?.toUpperCase() || "U";

  useEffect(() => {
    setImgError(false);
  }, [user?.image]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const trimmedQuery = searchQuery.trim();

  useEffect(() => {
    if (!searchOpen) return;
    if (!trimmedQuery) {
      setSearchResults(shows.slice(0, 5));
      setSearchingApi(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearchingApi(true);
        const { data } = await axios.get("/shows/search", {
          params: { q: trimmedQuery },
        });
        if (data.success) {
          setSearchResults(data.shows || []);
        }
      } catch (err) {
        console.error("Navbar search error:", err);
      } finally {
        setSearchingApi(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchOpen, trimmedQuery, shows, axios]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(
      trimmedQuery
        ? `/movies?search=${encodeURIComponent(trimmedQuery)}`
        : "/movies",
    );
    scrollTo(0, 0);
  };

  return (
    <>
      <div className="fixed top-0 left-0 z-50 w-full flex items-center justify-between px-6 md:px-16 lg:px-36 py-5">
        <Link to="/" className="max-md:flex-1">
          <img src={assets.logo} alt="" className="w-36 h-auto" />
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
          {!isHomePage && (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search movies"
              className="p-1.5 rounded-full hover:bg-white/10 transition cursor-pointer"
            >
              <SearchIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          )}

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
                className="w-9 h-9 rounded-full overflow-hidden border border-white/30 bg-primary flex items-center justify-center text-sm font-semibold cursor-pointer"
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
                <div className="absolute right-0 mt-2 w-48 rounded-xl bg-[#15161b] border border-gray-700/70 shadow-xl py-2 text-sm text-gray-200 z-50">
                  <div className="px-4 py-2 border-b border-gray-700/60">
                    <p className="font-medium truncate">{user.name}</p>
                    <p className="text-xs text-gray-400 truncate">{user.email}</p>
                  </div>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      navigate("/my-bookings");
                    }}
                    className="w-full px-4 py-2 flex items-center gap-2 hover:bg-white/10 transition cursor-pointer text-left"
                  >
                    <TicketPlus className="w-4 h-4" />
                    My Bookings
                  </button>

                  {user.role === "admin" && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        navigate("/admin");
                      }}
                      className="w-full px-4 py-2 flex items-center gap-2 hover:bg-white/10 transition cursor-pointer text-left"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Admin Dashboard
                    </button>
                  )}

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

        <MenuIcon
          className="max-md:ml-4 md:hidden w-8 h-8 cursor-pointer"
          onClick={() => setIsOpen(!isOpen)}
        />
      </div>

      {/* Movie Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-sm pt-24 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-[#111216] border border-gray-700/70 p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-3 pb-3 border-b border-gray-700/60"
            >
              <SearchIcon className="w-5 h-5 text-gray-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movies by name or genre..."
                className="w-full bg-transparent text-white text-sm outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs text-gray-400 hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-gray-400 hover:text-white cursor-pointer"
                aria-label="Close search"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </form>

            <div className="mt-3 max-h-80 overflow-y-auto divide-y divide-white/5">
              {searchingApi ? (
                <p className="text-sm text-gray-400 py-6 text-center">
                  Searching...
                </p>
              ) : searchResults.length === 0 ? (
                <p className="text-sm text-gray-400 py-6 text-center">
                  Movie not found for "{searchQuery}".
                </p>
              ) : (
                searchResults.map((movie) => (
                  <button
                    key={movie._id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/movies/${movie._id}`);
                      scrollTo(0, 0);
                    }}
                    className="w-full flex items-center gap-3 py-2.5 px-2 rounded-lg hover:bg-white/5 transition text-left cursor-pointer"
                  >
                    <img
                      src={image_base_url + (movie.poster_path || movie.backdrop_path)}
                      alt={movie.title}
                      className="w-11 h-14 object-cover rounded shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-white truncate">
                        {movie.title}
                      </p>
                      <p className="text-xs text-gray-400 truncate">
                        {movie.genres?.slice(0, 2).map((g) => g.name).join(" • ")}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-xs text-gray-300 shrink-0">
                      <StarIcon className="w-3.5 h-3.5 text-primary fill-primary" />
                      {movie.vote_average?.toFixed(1)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
