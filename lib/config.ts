// Shop settings that are not secret. Change them here and redeploy.

export const site = {
  name: "Kalp",
  fullName: "Kalp Studioo",
  tagline: "Jewellery, letters and flowers for the moments that matter.",
  description:
    "Kalp is a minimalist jewellery and gifting brand. Choose a delicate piece of jewellery, a handwritten letter, a bouquet of flowers, or all three, and add your own note for someone you love.",
  owner: "Nikitha",
  location: "Bengaluru, Karnataka, India",
  email: "kalpstudioo@gmail.com",
  phoneDisplay: "+91 88384 91590",
  whatsappNumber: "918838491590", // country code + number, no "+" or spaces
  instagramHandle: "kalp.studioo",
};

export const whatsappUrl = (text = "Hi Kalp! I have a question about an order.") =>
  `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(text)}`;

export const instagramUrl = `https://instagram.com/${site.instagramHandle}`;

export const shipping = {
  flatFee: 99,
  freeFrom: 999, // orders of this amount or more ship free
};

export const NOTE_MAX_LENGTH = 300;

// Earliest preferred delivery date we offer, counted from today.
export const MIN_DELIVERY_DAYS = 2;

export const occasions = ["Birthday", "Anniversary", "Apology", "Just because"] as const;
export type Occasion = (typeof occasions)[number];
