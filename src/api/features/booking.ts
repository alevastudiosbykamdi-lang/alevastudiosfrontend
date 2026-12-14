
import { useQuery } from "@tanstack/react-query";
import { apiGet, apiPost, apiPatch } from "../requests/auth";
import { useAuth } from "@/src/providers/query-provider";

// ------------------------------------------
// Booking payloads
// ------------------------------------------

export interface StudioBookingPayload {
  serviceId: string;
  inspirationIds: string[];
  makeupServiceIds: string[];
  bookingDate: string;
  bookedStartTime: string;
  preferredLocation: string;
  numberOfPeople: number;
  email?: string;
  phoneNumber?: string;
  specialRequests?: string | null;
  additionalNotes?: string | null;
}

export interface UpdateStudioBookingPayload extends StudioBookingPayload {}

// ------------------------------------------
// Booking items
// ------------------------------------------

export interface StudioBookingItem {
  name: string;
  itemType: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  durationMinutes: number | null;
  imageUrl: string | null;
}

// ------------------------------------------
// Payment
// ------------------------------------------

export interface StudioBookingPayment {
  id: string;
  paymentType: "studio";
  method: "bank_transfer" | "paystack";
  reference: string;
  amount: number;
  actualAmount: number | null;
  paymentStatus:
    | "unpaid"
    | "initializing"
    | "pending"
    | "pending_approval"
    | "paid"
    | "rejected"
    | "failed";
  receiptUrl: string | null;
  receiptPublicId: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  accessCode: string | null;
  authorizationUrl: string | null;
  paymentRejectionReason: string | null;
  reviewedBy: {
    id: string;
    fullName: string | null;
  } | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ------------------------------------------
// Financial summary
// ------------------------------------------

export interface StudioBookingFinancialSummary {
  originalShootCost: number;
  initialDepositRequired: number;
  totalPaidApproved: number;
  remainingShootBalance: number;
  includedPhotoAllowance: number;
  additionalPhotoCount: number;
  additionalPhotoRate: number;
  additionalPhotoCharges: number;
  additionalPhotoBalance: number;
  totalBookingCost: number;
  totalOutstanding: number;
}

// ------------------------------------------
// Photography deposit setting
// ------------------------------------------

export interface PhotographyDepositPercentageSetting {
  key: "photography_deposit_percentage";
  value: number;
}

// ------------------------------------------
// Studio booking
// ------------------------------------------
// ------------------------------------------
// Paystack verification
// ------------------------------------------

export interface StudioPaymentVerificationResponse {
  paymentId: string;
  bookingId: string;
  paymentStatus: "paid" | "pending" | "failed";
  amount: number;
  currency: "NGN";
}
export interface StudioBooking {
  id: string;
  bookingReference: string;
  status: string;
  submittedAt: string | null;
  items: StudioBookingItem[];
  total: number | null;
  totalAmount?:number;
  paymentAmount?:number;

  makeupSchedule: {
    startDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
  } | null;

  payment: StudioBookingPayment | null;
  payments: StudioBookingPayment[];
  financialSummary: StudioBookingFinancialSummary | null;

  email: string | null;
  phoneNumber: string | null;

  customer: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };

  service: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    tagline: string | null;
    startingPrice: number | null;
    durationMinutes: number | null;
    estimatedPhotoCount: number | null;
    coverImageUrl: string | null;
  } | null;

  schedule: {
    dateId: string | null;
    date: string | null;
    slotId: string | null;
    startTime: string | null;
    endTime: string | null;
  } | null;

  preferredLocation: string | null;
  numberOfPeople: number | null;
  specialRequests: string | null;
  additionalNotes: string | null;

  inspirations: unknown[];
  moods: unknown[];

  pricingOptionId: string | null;
  pricingPackageId: string | null;
  pricingAddonIds: string[];

  createdAt: string;
  updatedAt: string;
}

// ------------------------------------------
// Payment proof payload
// ------------------------------------------

export interface StudioPaymentProofPayload {
  receiptUrl: string;
  receiptPublicId: string;
}

// ------------------------------------------
// API requests
// ------------------------------------------

export const createStudioBooking = (payload: StudioBookingPayload) =>
  apiPost<StudioBooking>("/api/studio/bookings", payload);

export const updateStudioBooking = (
  id: string,
  payload: UpdateStudioBookingPayload,
) => apiPatch<StudioBooking>(`/api/studio/bookings/${id}`, payload);

export const getStudioBookingById = (id: string) =>
  apiGet<StudioBooking>(`/api/studio/bookings/${id}`);

export const submitStudioPaymentProof = (
  id: string,
  payload: StudioPaymentProofPayload,
) =>
  apiPatch<StudioBookingPayment>(
    `/api/studio/bookings/${id}/payment-proof`,
    payload,
  );

export const getStudioBookings = () =>
  apiGet<StudioBooking[]>("/api/studio/bookings");

// Public setting: no authentication required
export const getPhotographyDepositPercentage = () =>
  apiGet<PhotographyDepositPercentageSetting>(
    "/api/settings/photography-deposit-percentage",
  );

// ------------------------------------------
// React Query hooks
// ------------------------------------------

export const usePhotographyDepositPercentage = () =>
  useQuery({
    queryKey: ["photography-deposit-percentage"],
    queryFn: getPhotographyDepositPercentage,
    staleTime: 5 * 60 * 1000,
  });

export const useStudioBookings = () => {
  const { isAuthenticated, isInitializing } = useAuth();

  return useQuery({
    queryKey: ["studio-bookings"],
    queryFn: getStudioBookings,
    enabled: !isInitializing && isAuthenticated,
  });
};

export const verifyStudioPaystackPayment = (reference: string) =>
  apiGet<StudioPaymentVerificationResponse>(
    `/api/payments/paystack/studio/verify/${encodeURIComponent(reference)}`,
  );

export interface StudioAdditionalPaymentPayload {
  amount: number;
  receiptUrl: string;
  receiptPublicId: string;
}

export interface StudioPaystackInitializationResponse {
  paymentId: string;
  bookingId: string;
  amount: number;
  reference: string;
  accessCode: string;
  authorizationUrl: string;
}

export const initializeExistingStudioBookingPayment = (
  bookingId: string,
  amount: number,
) =>
  apiPost<StudioPaystackInitializationResponse>(
    `/api/payments/paystack/studio/bookings/${bookingId}/initialize`,
    { amount },
  );

export const submitExistingStudioBookingPayment = (
  bookingId: string,
  payload: StudioAdditionalPaymentPayload,
) =>
  apiPost<StudioBookingPayment>(
    `/api/studio/bookings/${bookingId}/payments`,
    payload,
  );
