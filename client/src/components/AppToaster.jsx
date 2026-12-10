import { Toaster } from "react-hot-toast";
import { InfoIcon } from "lucide-react";

// One look for every toast in the app: success, error, loading and plain
// messages share the same surface, border, type and icon size, in both themes.
const SUCCESS = "#10B981";
const ERROR = "#EF4444";
const INFO = "#F59E0B";

const AppToaster = () => (
  <Toaster
    position="top-center"
    gutter={10}
    containerStyle={{ top: 80 }}
    toastOptions={{
      duration: 3500,
      style: {
        background: "var(--color-surface)",
        color: "var(--color-gray-100)",
        border: "1px solid color-mix(in srgb, var(--color-white) 12%, transparent)",
        borderRadius: "14px",
        padding: "12px 16px",
        maxWidth: "420px",
        fontSize: "14px",
        fontWeight: 500,
        lineHeight: 1.45,
        boxShadow: "0 12px 32px rgba(0, 0, 0, 0.28)",
      },
      success: {
        iconTheme: { primary: SUCCESS, secondary: "#FFFFFF" },
      },
      error: {
        duration: 4500,
        iconTheme: { primary: ERROR, secondary: "#FFFFFF" },
      },
      loading: {
        iconTheme: { primary: "var(--color-gray-400)", secondary: "transparent" },
      },
      // Plain toast("...") messages get an info icon so they match the others
      blank: {
        icon: <InfoIcon size={20} color={INFO} strokeWidth={2.25} aria-hidden="true" />,
      },
    }}
  />
);

export default AppToaster;
