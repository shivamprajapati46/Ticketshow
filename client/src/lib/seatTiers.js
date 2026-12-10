// Single source of truth for the auditorium: row A sits nearest the screen.
// Price fallbacks mirror the server (shows.services.ts) when a show has no tierPrices.
export const SEAT_TIERS = [
  {
    id: "silver",
    name: "Silver",
    rows: ["A", "B", "C"],
    priceMultiplier: 1,
    swatch: "bg-tier-silver",
    text: "text-tier-silver",
    border: "border-tier-silver/50",
    hover: "hover:bg-tier-silver/15 hover:border-tier-silver",
    selected: "bg-tier-silver border-tier-silver",
  },
  {
    id: "gold",
    name: "Gold",
    rows: ["D", "E", "F", "G"],
    priceMultiplier: 1.3,
    swatch: "bg-tier-gold",
    text: "text-tier-gold",
    border: "border-tier-gold/50",
    hover: "hover:bg-tier-gold/15 hover:border-tier-gold",
    selected: "bg-tier-gold border-tier-gold",
  },
  {
    id: "platinum",
    name: "Platinum",
    rows: ["H", "I", "J"],
    priceMultiplier: 1.6,
    swatch: "bg-tier-platinum",
    text: "text-tier-platinum",
    border: "border-tier-platinum/50",
    hover: "hover:bg-tier-platinum/15 hover:border-tier-platinum",
    selected: "bg-tier-platinum border-tier-platinum",
  },
];

export const tierRowRange = (tier) => `${tier.rows[0]}–${tier.rows[tier.rows.length - 1]}`;

export const getTierForSeat = (seatId) => {
  const row = seatId.charAt(0).toUpperCase();
  return SEAT_TIERS.find((tier) => tier.rows.includes(row)) ?? SEAT_TIERS[SEAT_TIERS.length - 1];
};

export const getTierPrice = (showTime, tier) => {
  const basePrice = showTime?.showPrice || 0;
  return Math.round(showTime?.tierPrices?.[tier.id] ?? basePrice * tier.priceMultiplier);
};

export const getSeatPrice = (showTime, seatId) => getTierPrice(showTime, getTierForSeat(seatId));
