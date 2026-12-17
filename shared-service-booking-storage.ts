export type SharedServiceType = "makeup" | "videography" | "rentals";

export interface SharedServiceBookingDetails {
  name: string;
  email: string;
  phone: string;
  location: string;
  specialRequests: string;
}

const STORAGE_KEY = "shared-service-booking";

export interface SharedServiceBookingState {
  serviceId: string;
  serviceSlug: string;
  serviceType: SharedServiceType;
  bookingId?: string | null;
  paymentMethod?: "bank_transfer" | "paystack" | null;
  bookingSubmissionState?: "in_flight" | "uncertain" | "created" | null;
  paymentId?: string | null;
  paymentReference?: string | null;
  receiptUrl?: string | null;
  receiptPublicId?: string | null;

  step: number;
  selectedAddons: string[];
  quantity: number;

  selectedDate: string | null;
  selectedTime: string | null;

  paymentAmount?: number;
  totalAmount?: number;

  details: SharedServiceBookingDetails;
}

export const saveSharedServiceBooking = (
  data: SharedServiceBookingState
) => {
  try {
    const existingRaw = localStorage.getItem(STORAGE_KEY);
    let existing: Partial<SharedServiceBookingState> | null = null;

    try {
      existing = existingRaw
        ? (JSON.parse(existingRaw) as Partial<SharedServiceBookingState>)
        : null;
    } catch {
      existing = null;
    }

    const sameFlow =
      existing?.serviceType === data.serviceType &&
      existing?.serviceSlug === data.serviceSlug;

    const merged = sameFlow
      ? {
          ...existing,
          ...data,
          serviceId: data.serviceId || existing?.serviceId || "",
          bookingId: data.bookingId ?? existing?.bookingId ?? null,
          paymentMethod: data.paymentMethod ?? existing?.paymentMethod ?? null,
          bookingSubmissionState:
            data.bookingSubmissionState ??
            existing?.bookingSubmissionState ??
            null,
          paymentId: data.paymentId ?? existing?.paymentId ?? null,
          paymentReference:
            data.paymentReference ?? existing?.paymentReference ?? null,
          receiptUrl: data.receiptUrl ?? existing?.receiptUrl ?? null,
          receiptPublicId:
            data.receiptPublicId ?? existing?.receiptPublicId ?? null,
        }
      : data;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Storage may be unavailable or full.
  }
};

export const getSharedServiceBooking =
  (): SharedServiceBookingState | null => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);

      if (!stored) return null;

      const data = JSON.parse(stored) as SharedServiceBookingState;

      return {
        ...data,
        serviceId: data.serviceId ?? "",
        bookingId: data.bookingId ?? null,
        paymentMethod: data.paymentMethod ?? null,
        bookingSubmissionState: data.bookingSubmissionState ?? null,
        paymentId: data.paymentId ?? null,
        paymentReference: data.paymentReference ?? null,
        receiptUrl: data.receiptUrl ?? null,
        receiptPublicId: data.receiptPublicId ?? null,
        selectedAddons: data.selectedAddons ?? [],
        quantity: data.quantity ?? 1,
        step: data.step ?? 1,
        details: {
          name: data.details?.name ?? "",
          email: data.details?.email ?? "",
          phone: data.details?.phone ?? "",
          location: data.details?.location ?? "",
          specialRequests: data.details?.specialRequests ?? "",
        },
      };
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  };

export const clearSharedServiceBooking = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage may be unavailable.
  }
};
