import { useState } from "react";
import { Eye, EyeOff, XIcon } from "lucide-react";
import { FaFacebook } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { toast } from "react-hot-toast";
import { useAppContext } from "../context/AppContext";

const AuthModal = () => {
  const { isAuthModalOpen, closeAuthModal, login, register } = useAppContext();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isAuthModalOpen) return null;

  const baseUrl = import.meta.env.VITE_BASE_URL ;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      setName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
    } catch (err) {
      const msg =
        err?.response?.data?.message || "Authentication failed. Please try again.";
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuth = (provider) => {
    window.location.href = `${baseUrl}/auth/${provider}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-surface backdrop-blur-xl border border-white/10 p-6 sm:p-7 text-white shadow-2xl shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
          aria-label="Close"
        >
          <XIcon className="w-5 h-5" />
        </button>

        <h2 className="text-2xl font-semibold mb-1">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h2>
        <p className="text-sm text-gray-400 mb-6">
          {mode === "login"
            ? "Sign in to book tickets and manage your bookings"
            : "Sign up to get started with Ticketshow"}
        </p>

        {/* Email & Password Form on Top */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {mode === "register" && (
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Full Name</label>
              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-gray-700 focus:border-beam/60 outline-none text-sm transition"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-gray-400 mb-1.5">Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-gray-700 focus:border-beam/60 outline-none text-sm transition"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full pl-4 pr-11 py-2.5 rounded-lg bg-white/5 border border-gray-700 focus:border-beam/60 outline-none text-sm transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 w-full py-2.5 rounded-full bg-primary hover:bg-primary-dull text-on-accent transition font-medium cursor-pointer disabled:opacity-60 shadow-lg shadow-black/30"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 my-5 text-xs text-gray-500">
          <div className="flex-1 h-px bg-gray-700/80" />
          <span>OR CONTINUE WITH</span>
          <div className="flex-1 h-px bg-gray-700/80" />
        </div>

        {/* Google & Facebook OAuth at Bottom */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleOAuth("google")}
            className="flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg border border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] text-sm font-medium hover:bg-[#F2F2F2] transition cursor-pointer"
          >
            <FcGoogle className="w-5 h-5" />
            Google
          </button>
          <button
            type="button"
            onClick={() => handleOAuth("facebook")}
            className="flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg bg-[#1877F2] text-[#FFFFFF] text-sm font-medium hover:bg-[#166fe5] transition cursor-pointer"
          >
            <FaFacebook className="w-5 h-5" />
            Facebook
          </button>
        </div>

        <p className="mt-5 text-center text-sm text-gray-400">
          {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setShowPassword(false);
            }}
            className="text-white underline underline-offset-4 decoration-white/40 hover:decoration-white cursor-pointer font-medium"
          >
            {mode === "login" ? "Sign up" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AuthModal;
