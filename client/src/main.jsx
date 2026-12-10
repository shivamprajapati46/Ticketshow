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
          background: "var(--color-surface)",
          color: "var(--color-gray-100)",
          border: "1px solid color-mix(in srgb, var(--color-white) 12%, transparent)",
          borderRadius: "14px",
          padding: "12px 16px",
          fontSize: "14px",
          backdropFilter: "blur(12px)",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.25)",
        },
        success: {
          iconTheme: {
            primary: "#34D399",
            secondary: "#FFFFFF",
          },
        },
        error: {
          iconTheme: {
            primary: "#F87171",
            secondary: "#FFFFFF",
          },
        },
      }}
    />
    <AppProvider>
      <App />
    </AppProvider>
  </BrowserRouter>,
);
