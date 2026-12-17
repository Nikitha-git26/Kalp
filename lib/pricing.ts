import { shipping } from "./config";

export const formatINR = (rupees: number) =>
  `₹${rupees.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export const shippingFor = (subtotal: number) =>
  subtotal === 0 || subtotal >= shipping.freeFrom ? 0 : shipping.flatFee;

// About 10% off the items' total, ending in 9 (e.g. 898 -> 809).
export const suggestedComboPrice = (itemsTotal: number) => {
  const target = Math.floor(itemsTotal * 0.9);
  return Math.max(0, Math.round((target + 1) / 10) * 10 - 1);
};

// A PIN can match a full 6-digit code ("562149") or a prefix ("560").
export const pincodeAllowed = (pincode: string, allowed: string[]) =>
  /^[0-9]{6}$/.test(pincode) && allowed.some((code) => pincode.startsWith(code));
