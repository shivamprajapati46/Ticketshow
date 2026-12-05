import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useAppContext } from "../context/AppContext";

const OAuthSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuthFromToken } = useAppContext();

  useEffect(() => {
    const token = searchParams.get("accessToken");
    if (!token) {
      toast.error("OAuth login failed");
      navigate("/");
      return;
    }

    setAuthFromToken(token)
      .then((user) => {
        if (user) {
          toast.success(`Signed in as ${user.name}`);
          navigate(user.role === "admin" ? "/admin" : "/");
        } else {
          toast.error("Could not load user profile");
          navigate("/");
        }
      })
      .catch(() => {
        toast.error("OAuth login failed");
        navigate("/");
      });
  }, [searchParams, navigate, setAuthFromToken]);

  return (
    <div className="min-h-screen flex items-center justify-center text-white">
      <p className="text-gray-300">Completing sign-in...</p>
    </div>
  );
};

export default OAuthSuccess;
