import { SharedServiceBookingState } from "@/shared-service-booking-storage";

export const formatDate = (date: string | null) => {
  if (!date) return "";
  return new Date(date).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

// Strip HTML so excerpts never contain broken tags
export const toPlainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

export const getExcerpt = (html: string, max = 160) => {
  const text = toPlainText(html);
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
};

export const getReadTime = (html: string) => {
  const words = toPlainText(html).split(" ").filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
};

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);

export const formatTime = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${period}`;
};

export const getQuantityLabel = (booking: SharedServiceBookingState) => {
  if (booking.serviceType === "makeup") return `${booking.quantity} ${booking.quantity === 1 ? "person" : "people"}`;
  return `${booking.quantity} ${booking.quantity === 1 ? "hour" : "hours"}`;
};
