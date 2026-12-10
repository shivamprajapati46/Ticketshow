import faviconUrl from "../assets/favicon.svg";

// Device (browser) alerts for booking updates. They show while TicketShow is
// open in a tab, alongside the in-app notifications in the navbar bell.

export const alertsSupported = () => typeof window !== "undefined" && "Notification" in window;

export const alertPermission = () => (alertsSupported() ? Notification.permission : "unsupported");

export const requestBookingAlerts = async () => {
  if (!alertsSupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
};

export const showBookingAlert = (notification, onOpen) => {
  if (alertPermission() !== "granted") return;
  try {
    const alert = new Notification(notification.title, {
      body: notification.message,
      icon: faviconUrl,
      tag: notification._id,
    });
    alert.onclick = () => {
      window.focus();
      onOpen?.();
      alert.close();
    };
  } catch {
    // Some browsers (e.g. Android Chrome) only allow alerts from a service worker
  }
};
