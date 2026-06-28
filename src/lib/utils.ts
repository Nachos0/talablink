import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatPrice = (value: number) =>
  `${new Intl.NumberFormat("ar-IQ").format(value)} د.ع`;

export const appUrl = () => {
  const value = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production" && !value) {
    throw new Error("NEXT_PUBLIC_APP_URL is required in production");
  }
  return value || "http://localhost:3000";
};

export const mediaUrl = (value: string | null) =>
  value?.replace(
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?=\/api\/media\/)/,
    "",
  ) || null;

export const contrastText = (hex: string) => {
  const [r, g, b] = hex.match(/\w\w/g)?.map((value) => parseInt(value, 16)) || [0, 0, 0];
  return r * 299 + g * 587 + b * 114 > 160000 ? "#18181b" : "#ffffff";
};
