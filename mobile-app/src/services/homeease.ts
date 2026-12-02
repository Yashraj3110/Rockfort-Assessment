import api from "@/services/api";

export type City = {
  id: number;
  name: string;
  state: string;
  country: string;
  slug: string;
};

export type ServiceCategory = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  icon?: string | null;
  services_count?: number;
};

export type ServiceItem = {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  description?: string | null;
  price: number | string;
  duration_minutes: number;
  image?: string | null;
  is_active: boolean;
  is_featured: boolean;
  category?: {
    id: number;
    name: string;
    slug: string;
    icon?: string | null;
  } | null;
};

export type CustomerAddress = {
  id: number;
  city_id: number;
  label: string;
  contact_name: string;
  contact_phone: string;
  address_line: string;
  landmark?: string | null;
  postal_code: string;
  is_default: boolean;
  city?: {
    id: number;
    name: string;
    state?: string;
  } | null;
};

export type CreateAddressPayload = {
  city_id: number;
  label: string;
  contact_name: string;
  contact_phone: string;
  address_line: string;
  landmark?: string;
  postal_code: string;
  is_default?: boolean;
};

export type AvailableSlot = {
  professional_id: number;
  professional_name: string;
  start_time: string;
  end_time: string;
};

export type BookingStatus =
  | "pending"
  | "assigned"
  | "in_progress"
  | "completed"
  | "cancelled";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export type BookingItemRecord = {
  id: number;
  booking_id: number;
  service_id: number;
  service_name: string;
  quantity: number;
  unit_price: number | string;
  duration_minutes: number;
  total_price: number | string;
};

export type BookingReviewRecord = {
  id: number;
  booking_id: number;
  rating: number;
  review?: string | null;
  created_at?: string;
};

export type BookingRecord = {
  id: number;
  booking_reference: string;
  customer_id: number;
  professional_id: number;
  address_id: number;
  city_id: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  subtotal: number | string;
  tax_amount: number | string;
  discount_amount: number | string;
  total_amount: number | string;
  status: BookingStatus;
  payment_status: PaymentStatus;
  customer_notes?: string | null;
  cancellation_reason?: string | null;
  cancelled_at?: string | null;
  completed_at?: string | null;
  items?: BookingItemRecord[];
  professional?: {
    id: number;
    name: string;
    phone?: string | null;
    rating?: number | string | null;
    total_reviews?: number | null;
  } | null;
  address?: CustomerAddress | null;
  city?: {
    id: number;
    name: string;
    state?: string;
  } | null;
  review?: BookingReviewRecord | null;
};

export type CreateBookingPayload = {
  professional_id?: number;
  address_id: number;
  booking_date: string;
  start_time: string;
  service_ids: number[];
  customer_notes?: string;
};

const CATEGORY_COLORS = [
  "#E5F5F2",
  "#EAF0FF",
  "#FFF5DF",
  "#FCEBEE",
  "#E9F5FC",
  "#F1EDFC",
  "#F9EFE5",
];

export function getCategoryColor(index: number): string {
  return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
}

export function getCategoryEmoji(
  name?: string | null,
  icon?: string | null,
): string {
  const iconKey = (icon || "").toLowerCase().trim();
  const iconMap: Record<string, string> = {
    house: "🧹",
    home: "🧹",
    wrench: "🔧",
    zap: "💡",
    wind: "❄️",
    scissors: "💇",
    paintbrush: "🎨",
    bug: "🐜",
    hammer: "🪚",
  };
  if (iconKey && iconMap[iconKey]) {
    return iconMap[iconKey];
  }

  const normalized = (name || "").toLowerCase();
  if (normalized.includes("clean")) return "🧹";
  if (normalized.includes("plumb")) return "🔧";
  if (normalized.includes("electr")) return "💡";
  if (normalized.includes("ac") || normalized.includes("appliance")) return "❄️";
  if (normalized.includes("salon") || normalized.includes("groom")) return "💇";
  if (normalized.includes("paint")) return "🎨";
  if (normalized.includes("pest")) return "🐜";
  if (normalized.includes("carpent")) return "🪚";
  return "🏠";
}

export function formatCurrency(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN")}`;
}

export function formatDuration(minutes?: number | null): string {
  const total = Number(minutes ?? 0);
  if (!total || total <= 0) return "Flexible duration";
  if (total < 60) return `${total} min`;
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  const hrLabel = hrs === 1 ? "1 hr" : `${hrs} hrs`;
  return mins > 0 ? `${hrLabel} ${mins} min` : hrLabel;
}

export function formatTime12(timeStr?: string | null): string {
  if (!timeStr) return "";
  const [rawH, rawM] = timeStr.split(":");
  const hour = Number(rawH);
  const minute = Number(rawM ?? 0);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return timeStr;
  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
}

export function formatBookingDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  const datePart = dateStr.slice(0, 10);
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatAddressSummary(address?: CustomerAddress | null): string {
  if (!address) return "Address unavailable";
  const parts = [
    address.address_line,
    address.landmark,
    address.city?.name,
    address.postal_code,
  ].filter(Boolean);
  return parts.join(", ");
}

export function extractFieldErrors(error: any): Record<string, string> {
  const errors = error?.response?.data?.errors;
  if (!errors || typeof errors !== "object") return {};
  const mapped: Record<string, string> = {};
  for (const [key, value] of Object.entries(errors)) {
    if (Array.isArray(value) && value.length > 0) {
      mapped[key] = String(value[0]);
    } else if (typeof value === "string") {
      mapped[key] = value;
    }
  }
  return mapped;
}

export function extractApiError(error: any, fallback: string): string {
  const fieldErrors = extractFieldErrors(error);
  const firstFieldMsg = Object.values(fieldErrors)[0];
  if (firstFieldMsg) return firstFieldMsg;

  const message = error?.response?.data?.message;
  if (typeof message === "string" && message.trim().length > 0) {
    return message;
  }

  return fallback;
}

export async function fetchCities(): Promise<City[]> {
  const res = await api.get("/cities");
  const payload = res.data;
  return Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
}

export async function fetchCategories(): Promise<ServiceCategory[]> {
  const res = await api.get("/categories");
  const payload = res.data;
  return Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
}

export async function fetchServices(params?: {
  category_id?: number;
  featured?: boolean;
  search?: string;
  per_page?: number;
}): Promise<ServiceItem[]> {
  const res = await api.get("/services", {
    params: {
      per_page: params?.per_page ?? 50,
      ...(params?.category_id ? { category_id: params.category_id } : {}),
      ...(params?.featured ? { featured: 1 } : {}),
      ...(params?.search?.trim() ? { search: params.search.trim() } : {}),
    },
  });
  const payload = res.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export async function fetchServiceById(id: number | string): Promise<ServiceItem> {
  const res = await api.get(`/services/${id}`);
  return res.data?.data ?? res.data;
}

export async function fetchAddresses(): Promise<CustomerAddress[]> {
  const res = await api.get("/addresses");
  const payload = res.data;
  return Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
}

export async function createAddress(
  data: CreateAddressPayload,
): Promise<CustomerAddress> {
  const res = await api.post("/addresses", data);
  return res.data?.data ?? res.data;
}

export async function setDefaultAddress(id: number): Promise<void> {
  await api.patch(`/addresses/${id}/default`);
}

export async function deleteAddress(id: number): Promise<void> {
  await api.delete(`/addresses/${id}`);
}

export async function fetchAvailableSlots(params: {
  service_id: number;
  city_id: number;
  date: string;
}): Promise<{ date: string; service_duration: number; slots: AvailableSlot[] }> {
  const res = await api.get("/available-slots", { params });
  const payload = res.data;
  return {
    date: payload?.date ?? params.date,
    service_duration: Number(payload?.service_duration ?? 0),
    slots: Array.isArray(payload?.slots) ? payload.slots : [],
  };
}

export async function createBooking(
  payload: CreateBookingPayload,
): Promise<{ message: string; booking: BookingRecord }> {
  const res = await api.post("/bookings", payload);
  return {
    message: res.data?.message || "Booking created successfully.",
    booking: res.data?.booking ?? res.data?.data,
  };
}

export async function fetchBookings(
  status?: "upcoming" | "completed" | "cancelled",
): Promise<BookingRecord[]> {
  const res = await api.get("/bookings", {
    params: status ? { status } : undefined,
  });
  const payload = res.data;
  return Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
}

export async function fetchBookingById(id: number | string): Promise<BookingRecord> {
  const res = await api.get(`/bookings/${id}`);
  return res.data?.data ?? res.data;
}

export async function cancelBooking(
  id: number | string,
  cancellation_reason?: string,
): Promise<{ message: string; booking: BookingRecord }> {
  const res = await api.post(`/bookings/${id}/cancel`, {
    ...(cancellation_reason?.trim()
      ? { cancellation_reason: cancellation_reason.trim() }
      : {}),
  });
  return {
    message: res.data?.message || "Booking cancelled successfully.",
    booking: res.data?.data ?? res.data?.booking,
  };
}

export async function submitBookingReview(
  id: number | string,
  payload: { rating: number; review?: string },
): Promise<{ message: string; booking: BookingRecord }> {
  const res = await api.post(`/bookings/${id}/review`, {
    rating: payload.rating,
    ...(payload.review?.trim() ? { review: payload.review.trim() } : {}),
  });
  return {
    message: res.data?.message || "Thank you for your review!",
    booking: res.data?.data ?? res.data?.booking,
  };
}

export type CustomerProfile = {
  id: number;
  name?: string | null;
  phone: string;
  email?: string | null;
};

export async function fetchCustomerProfile(): Promise<CustomerProfile> {
  const res = await api.get("/me");
  return res.data?.customer ?? res.data;
}

export async function updateCustomerProfile(payload: {
  name: string;
  email?: string;
}): Promise<{ message: string; customer: CustomerProfile }> {
  const res = await api.put("/me", {
    name: payload.name.trim(),
    email: payload.email?.trim() || null,
  });
  return {
    message: res.data?.message || "Profile updated successfully.",
    customer: res.data?.customer,
  };
}
