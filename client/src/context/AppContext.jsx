import { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-hot-toast";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL ;
axios.defaults.withCredentials = true;

const ACCESS_TOKEN_KEY = "accessToken";

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [shows, setShows] = useState([]);
  const [favoriteMovies, setFavoriteMovies] = useState([]);
  const image_base_url = import.meta.env.VITE_TMDB_IMAGE_BASE_URL;

  const location = useLocation();
  const navigate = useNavigate();

  const getToken = useCallback(async () => {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    setUser(null);
    setIsAdmin(false);
    setFavoriteMovies([]);
  }, []);

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return null;
    }

    try {
      const { data } = await axios.get("/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (data.success) {
        setUser(data.user);
        setIsAdmin(data.user?.role === "admin");
        return data.user;
      }
      clearSession();
      return null;
    } catch {
      clearSession();
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [clearSession]);

  // Attach Authorization header & auto-refresh expired access tokens
  useEffect(() => {
    const reqInterceptor = axios.interceptors.request.use((config) => {
      const token = localStorage.getItem(ACCESS_TOKEN_KEY);
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    const resInterceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        const url = originalRequest?.url || "";
        const isAuthEndpoint =
          url.includes("/auth/login") ||
          url.includes("/auth/register") ||
          url.includes("/auth/refresh");

        if (
          error.response?.status === 401 &&
          !originalRequest?._retry &&
          !isAuthEndpoint
        ) {
          originalRequest._retry = true;
          try {
            const { data } = await axios.post("/auth/refresh");
            if (data?.accessToken) {
              localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
              setUser(data.user);
              setIsAdmin(data.user?.role === "admin");
              originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
              return axios(originalRequest);
            }
          } catch {
            clearSession();
          }
        }
        return Promise.reject(error);
      },
    );

    return () => {
      axios.interceptors.request.eject(reqInterceptor);
      axios.interceptors.response.eject(resInterceptor);
    };
  }, [clearSession]);

  const login = async (email, password) => {
    const { data } = await axios.post("/auth/login", { email, password });
    localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
    setUser(data.user);
    setIsAdmin(data.user?.role === "admin");
    setIsAuthModalOpen(false);
    toast.success(`Welcome back, ${data.user.name}`);
    if (data.user?.role === "admin") {
      navigate("/admin", { replace: true });
    }
    return data.user;
  };

  const register = async (name, email, password) => {
    const { data } = await axios.post("/auth/register", { name, email, password });
    localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
    setUser(data.user);
    setIsAdmin(data.user?.role === "admin");
    setIsAuthModalOpen(false);
    toast.success("Account created successfully");
    return data.user;
  };

  const setAuthFromToken = useCallback(
    async (accessToken) => {
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      return fetchMe();
    },
    [fetchMe],
  );

  const logout = async () => {
    try {
      await axios.post("/auth/logout");
    } catch {
      // Ignore network errors on logout; clear client state regardless
    }
    clearSession();
    toast.success("Logged out");
    if (location.pathname.startsWith("/admin")) {
      navigate("/");
    }
  };

  const fetchIsAdmin = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const { data } = await axios.get("/admin/is-admin", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setIsAdmin(data.isAdmin);
    } catch {
      setIsAdmin(false);
      if (location.pathname.startsWith("/admin")) {
        navigate("/");
        toast.error("You are not authorized to access admin dashboard");
      }
    }
  };

  const fetchShows = async () => {
    try {
      const { data } = await axios.get("/shows/all");
      if (data.success) {
        setShows(data.shows);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const fetchFavoriteMovies = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const { data } = await axios.get("/users/favorites", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        setFavoriteMovies(data.movies);
      }
    } catch (error) {
      console.log("Fetch Favorite Movies Error:", error);
    }
  };

  useEffect(() => {
    fetchShows();
    fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    if (user) {
      if (user.role === "admin") {
        if (!location.pathname.startsWith("/admin")) {
          navigate("/admin", { replace: true });
        }
        fetchIsAdmin();
      } else {
        fetchFavoriteMovies();
      }
    }
  }, [user, location.pathname]);

  const toggleFavorite = async (movieId) => {
    if (!user) {
      setIsAuthModalOpen(true);
      toast.error("Please login to save favorites");
      return;
    }
    try {
      await axios.post("/users/update-favorite", { movieId });
      await fetchFavoriteMovies();
      toast.success("Favorite updated");
    } catch (err) {
      console.error("Toggle favorite error", err);
      toast.error("Could not update favorite");
    }
  };

  const value = {
    axios,
    fetchIsAdmin,
    user,
    authLoading,
    getToken,
    login,
    register,
    logout,
    setAuthFromToken,
    isAuthModalOpen,
    openAuthModal: () => setIsAuthModalOpen(true),
    closeAuthModal: () => setIsAuthModalOpen(false),
    navigate,
    isAdmin,
    shows,
    favoriteMovies,
    toggleFavorite,
    fetchFavoriteMovies,
    image_base_url,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
