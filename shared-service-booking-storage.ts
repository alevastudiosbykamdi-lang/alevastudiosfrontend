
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
  serviceSlug: string;
  serviceType: SharedServiceType;
  bookingId?: string | null;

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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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
