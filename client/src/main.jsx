import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AppProvider } from "./context/AppContext.jsx";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Toaster
      position="top-center"
      reverseOrder={false}
      toastOptions={{
        duration: 3200,
        style: {
          background: "rgba(18, 19, 28, 0.95)",
          color: "#f4f4f5",
          border: "1px solid rgba(124, 58, 237, 0.35)",
          borderRadius: "14px",
          padding: "12px 16px",
          fontSize: "14px",
          backdropFilter: "blur(12px)",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.55)",
        },
        success: {
          iconTheme: {
            primary: "#7C3AED",
            secondary: "#ffffff",
          },
          style: {
            border: "1px solid rgba(124, 58, 237, 0.5)",
          },
        },
        error: {
          iconTheme: {
            primary: "#7C3AED",
            secondary: "#ffffff",
          },
          style: {
            border: "1px solid rgba(124, 58, 237, 0.55)",
          },
        },
      }}
    />
    <AppProvider>
      <App />
    </AppProvider>
  </BrowserRouter>,
);
