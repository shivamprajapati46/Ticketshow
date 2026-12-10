import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import AppToaster from "./components/AppToaster.jsx";
import { AppProvider } from "./context/AppContext.jsx";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AppToaster />
    <AppProvider>
      <App />
    </AppProvider>
  </BrowserRouter>,
);
