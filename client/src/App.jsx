import React from "react";
import Navbar from "./components/Navbar";
import AuthModal from "./components/AuthModal";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Movies from "./pages/Movies";
import MovieDetails from "./pages/MovieDetails";
import SeatLayout from "./pages/SeatLayout";
import MyBookings from "./pages/MyBookings";
import Favorite from "./pages/Favorite";
import Footer from "./components/Footer";
import Layout from "./pages/Admin/Layout";
import AddShows from "./pages/Admin/AddShows";
import ListShows from "./pages/Admin/ListShows";
import ListBookings from "./pages/Admin/ListBookings";
import Dashboard from "./pages/Admin/Dashboard";
import { useAppContext } from "./context/AppContext";
import Loading from "./components/Loading";
import UpcomingMovies from "./pages/UpcomingMovies";
import ReleaseMovies from "./pages/ReleaseMovies";
import OAuthSuccess from "./pages/OAuthSuccess";

const App = () => {
  const isAdminRoute = useLocation().pathname.startsWith("/admin");
  const { user, openAuthModal } = useAppContext();
  const isAdminUser = user?.role === "admin";

  return (
    <>
      {!isAdminRoute && !isAdminUser && <Navbar />}
      <AuthModal />
      <Routes>
        <Route path="/" element={isAdminUser ? <Navigate to="/admin" replace /> : <Home />} />
        <Route path="/movies" element={isAdminUser ? <Navigate to="/admin" replace /> : <Movies />} />
        <Route path="/movies/:id" element={isAdminUser ? <Navigate to="/admin" replace /> : <MovieDetails />} />
        <Route path="/movies/:id/:date" element={isAdminUser ? <Navigate to="/admin" replace /> : <SeatLayout />} />
        <Route path="/my-bookings" element={isAdminUser ? <Navigate to="/admin" replace /> : <MyBookings />} />
        <Route path="/loading/:nextUrl" element={isAdminUser ? <Navigate to="/admin" replace /> : <Loading />} />
        <Route path="/oauth-success" element={<OAuthSuccess />} />

        <Route path="/favorite" element={isAdminUser ? <Navigate to="/admin" replace /> : <Favorite />} />
        <Route path="/releases" element={isAdminUser ? <Navigate to="/admin" replace /> : <ReleaseMovies />} />
        <Route path="/upcoming" element={isAdminUser ? <Navigate to="/admin" replace /> : <UpcomingMovies />} />
        <Route
          path="/admin/*"
          element={
            user ? (
              <Layout />
            ) : (
              <div className="min-h-screen flex flex-col gap-4 justify-center items-center text-white">
                <p className="text-gray-300">Please sign in as an admin to continue.</p>
                <button
                  onClick={openAuthModal}
                  className="px-6 py-2.5 bg-primary hover:bg-primary-dull text-on-accent transition rounded-full font-medium cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            )
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="add-shows" element={<AddShows />} />
          <Route path="list-shows" element={<ListShows />} />
          <Route path="list-bookings" element={<ListBookings />} />
        </Route>
      </Routes>
      {!isAdminRoute && !isAdminUser && <Footer />}
    </>
  );
};

export default App;
