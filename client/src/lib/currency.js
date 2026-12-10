// Prices are in Indian rupees everywhere in the app.
export const CURRENCY = "₹";

export const formatINR = (amount) =>
  `${CURRENCY}${Math.round(Number(amount) || 0).toLocaleString("en-IN")}`;
