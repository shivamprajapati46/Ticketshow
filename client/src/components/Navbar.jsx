import { useCallback, useEffect, useRef, useState } from "react";
import { showBookingAlert } from "../lib/bookingAlerts";
import { Link, useNavigate } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";
import {
  BellIcon,
  CheckCheckIcon,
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
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [imgError, setImgError] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const updateScrolled = () => setIsScrolled(window.scrollY > 8);
    updateScrolled();
    window.addEventListener("scroll", updateScrolled, { passive: true });
    return () => window.removeEventListener("scroll", updateScrolled);
  }, []);

  const navigate = useNavigate();
  const { axios, getToken, user, openAuthModal, logout, favoriteMovies, image_base_url } =
    useAppContext();

  const initial = user?.name?.charAt(0)?.toUpperCase() || "U";

  useEffect(() => {
    setImgError(false);
  }, [user?.image]);

  // Ids already seen in this tab, so a device alert fires once per new booking update
  const seenNotificationIds = useRef(null);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const token = await getToken();
      if (!token) return;
      const { data } = await axios.get("/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (data.success) {
        const list = data.notifications || [];
        if (seenNotificationIds.current) {
          list
            .filter((n) => n.kind === "booking" && !n.isRead && !seenNotificationIds.current.has(n._id))
            .forEach((n) => showBookingAlert(n, () => navigate("/my-bookings")));
        }
        seenNotificationIds.current = new Set(list.map((n) => n._id));
        setNotifications(list);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // ignore transient polling errors
    }
  }, [user, axios, getToken, navigate]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 30000);
    return () => clearInterval(timer);
  }, [user, fetchNotifications]);

  const handleNotificationClick = async (notif) => {
    setNotifOpen(false);
    if (!notif.isRead) {
      try {
        await axios.patch(
          `/notifications/${notif._id}/read`,
          {},
          { headers: { Authorization: `Bearer ${await getToken()}` } },
        );
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n)),
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {}
    }
    if (notif.kind === "review" && notif.bookingId) {
      navigate(`/my-bookings?review=${notif.bookingId}`);
      scrollTo(0, 0);
    } else if (notif.kind === "booking") {
      navigate("/my-bookings");
      scrollTo(0, 0);
    } else if (notif.movieId) {
      navigate(`/movies/${notif.movieId}`);
      scrollTo(0, 0);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await axios.patch(
        "/notifications/read-all",
        {},
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {}
  };

  return (
    <div className="fixed top-0 left-0 z-50 w-full flex items-center justify-between px-6 md:px-16 lg:px-36 py-5">
      {/* Backdrop that fades in once the page scrolls, so content never shows through the bar */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 -z-10 bg-house/85 backdrop-blur-md border-b border-white/10 transition-opacity duration-200 ${
          isScrolled ? "opacity-100" : "opacity-0"
        }`}
      />
      <Link to="/" className="max-md:flex-1">
        <BrandLogo />
      </Link>

      <div
        className={`max-md:absolute max-md:top-0 max-md:left-0 max-md:font-medium 
      max-md:text-lg z-50 flex flex-col md:flex-row items-center 
      max-md:justify-center gap-8 min-md:px-8  py-3 max-md:h-screen
      min-md:rounded-full backdrop-blur max-md:bg-house/95 md:bg-white/10  md:border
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

      <div className="flex items-center gap-3 sm:gap-4">
        <ThemeToggle />
        {!user ? (
          <button
            onClick={openAuthModal}
            className="px-4 py-1 sm:px-7 sm:py-2 bg-primary hover:bg-primary-dull text-on-accent transition rounded-full font-medium cursor-pointer"
          >
            Login
          </button>
        ) : (
          <div className="flex items-center gap-3">
            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setNotifOpen((prev) => !prev);
                }}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 hover:border-white/40 flex items-center justify-center text-gray-200 transition cursor-pointer"
              >
                <BellIcon className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-accent text-xs font-bold flex items-center justify-center shadow">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-3 w-80 max-w-[90vw] rounded-2xl bg-surface/95 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/50 py-2 text-sm text-gray-200 z-50 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between bg-white/[0.03]">
                    <span className="font-semibold text-white">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="flex items-center gap-1 text-xs text-gray-200 hover:underline cursor-pointer"
                      >
                        <CheckCheckIcon className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-8">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-white/5 transition cursor-pointer ${
                            !n.isRead ? "bg-white/[0.04]" : ""
                          }`}
                        >
                          {n.posterPath && (
                            <img
                              src={image_base_url + n.posterPath}
                              alt=""
                              className="w-10 h-12 rounded-lg object-cover shrink-0 bg-white/5"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-medium text-xs text-white truncate">
                                {n.title}
                              </p>
                              {!n.isRead && (
                                <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">
                              {n.message}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(false);
                  setMenuOpen((prev) => !prev);
                }}
                className="w-9 h-9 rounded-full overflow-hidden border border-white/20 bg-white/10 flex items-center justify-center text-sm font-semibold text-white cursor-pointer transition hover:scale-105"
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
                <div className="absolute right-0 mt-3 w-56 rounded-2xl bg-surface/95 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/50 py-2 text-sm text-gray-200 z-50 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03]">
                    <p className="font-medium text-white truncate">{user.name}</p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{user.email}</p>
                  </div>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      navigate("/my-bookings");
                    }}
                    className="w-full px-4 py-2.5 flex items-center gap-2.5 hover:bg-white/10 hover:text-white transition cursor-pointer text-left"
                  >
                    <TicketPlus className="w-4 h-4 text-gray-400" />
                    My Bookings
                  </button>

                  {user.role === "admin" && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        navigate("/admin");
                      }}
                      className="w-full px-4 py-2.5 flex items-center gap-2.5 hover:bg-white/10 hover:text-white transition cursor-pointer text-left"
                    >
                      <ShieldCheck className="w-4 h-4 text-gray-400" />
                      Admin Dashboard
                    </button>
                  )}

                  <div className="my-1 border-t border-white/10" />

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
