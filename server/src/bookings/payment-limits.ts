// Stripe refuses payments under about US$0.50 (~₹45, moves with the exchange rate).
// ₹60 keeps a safe margin. Admins can't set seat prices below this either.
export const MIN_TICKET_PRICE_INR = 60;
