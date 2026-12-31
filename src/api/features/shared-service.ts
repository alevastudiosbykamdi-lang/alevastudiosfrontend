import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { apiGet, apiPatch, apiPost } from "../requests/auth";

// ============================================================
// TYPES
// ============================================================

export type SharedServiceType =
  | "makeup"
  | "videography"
  | "rentals";

export type SharedServicePricingUnit =
  | "person"
  | "hour"
  | "rental_hour";

export type SharedServiceBookingStatus =
  | "pending_review"
  | "in_progress"
  | "completed"
  | "cancelled";

export type SharedServicePaymentStatus =
  | "initializing"
  | "pending"
  | "pending_approval"
  | "paid"
  | "rejected"
  | "failed";

// ============================================================
// SERVICE AND ADD-ON TYPES
// ============================================================

export interface SharedServiceAddon {
  id: string;
  serviceId: string;
  serviceType: SharedServiceType;
  name: string;
  description: string | null;
  price: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
export interface SharedServiceImage {
  url: string;
  publicId: string;
}
export interface SharedService {
  id: string;
  type: SharedServiceType;
  name: string;
  slug: string;
  description: string | null;
  images: string[];
  durationMinutes: number | null;
  startingPrice: number | null;
  serviceType:string;
  availableQuantity: number | null;
  pricingUnit: SharedServicePricingUnit;
  isActive: boolean;
  sortOrder: number;
  addons: SharedServiceAddon[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// AVAILABILITY TYPES
// ============================================================

export interface SharedServiceAvailabilityFilter {
  from: string;
  to: string;
  status?: "open" | "closed" | "all";
}

export interface SharedServiceAvailabilitySlot {
  id: string;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
  remainingCapacity: number;
  remainingQuantity: number | null;
  isOpen: boolean;
  isAvailable: boolean;
}

export interface SharedServiceAvailabilityDate {
  id: string;
  serviceId: string;
  serviceType: SharedServiceType;
  date: string;
  isOpen: boolean;
  notes: string | null;
  slots: SharedServiceAvailabilitySlot[];
}

// ============================================================
// BOOKING REQUEST TYPES
// ============================================================

export interface SharedBookingBaseInput {
  serviceId: string;

  // Direct date and time selection.
  bookingDate: string;
  startTime: string;

  // Optional for backward compatibility.
  // New shared-service submissions should not send this.
  availabilitySlotId?: string;

  addonIds?: string[];

  // Customer details
  name: string;
  email: string;
  phone: string;
  location: string;
  specialRequests?: string | null;
  notes?: string | null;
}

export interface CreateMakeupBookingInput
  extends SharedBookingBaseInput {
  numberOfPeople: number;
}

export interface CreateVideographyBookingInput
  extends SharedBookingBaseInput {
  durationHours: number;
}

export interface CreateRentalBookingInput
  extends SharedBookingBaseInput {
  // Start time + number of hours chosen by the customer, in HH:mm.
  endTime: string;
  rentalQuantity: number;
}

export type CreateSharedServiceBookingInput =
  | CreateMakeupBookingInput
  | CreateVideographyBookingInput
  | CreateRentalBookingInput;

// Update uses the same booking fields as creation.
export type UpdateSharedServiceBookingInput =
  CreateSharedServiceBookingInput;

// ============================================================
// BOOKING RESPONSE TYPES
// ============================================================

export interface SharedServiceBookingItem {
  itemType: "service" | "addon";
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface SharedServicePayment {
  id: string;
  method: "bank_transfer" | "paystack";
  reference: string;
  amount: number;
  actualAmount: number | null;
  paymentStatus: SharedServicePaymentStatus;
  receiptUrl: string | null;
  receiptPublicId: string | null;
  authorizationUrl: string | null;
  accessCode: string | null;
  paymentRejectionReason: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SharedServiceFinancialSummary {
  totalBookingCost: number;
  initialDepositRequired: number;
  totalPaidApproved: number;
  totalOutstanding: number;
}

export interface SharedServiceBooking {
  id: string;
  bookingReference: string;
  type: SharedServiceType;
  serviceId: string;

  service: {
    name: string;
    slug: string;
    images: string[];
  };

  status: SharedServiceBookingStatus;
  bookingDate: string;
  startTime: string;
  endTime: string;

  numberOfPeople: number | null;
  durationHours: number | null;
  rentalQuantity: number | null;

  items: SharedServiceBookingItem[];
  total: number;
  notes: string | null;

  payments: SharedServicePayment[];
  financialSummary: SharedServiceFinancialSummary;

  createdAt: string;
  updatedAt: string;
}

// ============================================================
// PAYMENT REQUEST AND RESPONSE TYPES
// ============================================================

export interface SubmitSharedServiceTransferInput {
  amount?: number;
  receiptUrl: string;
  receiptPublicId: string;
}

export interface InitializeSharedServicePaystackInput {
  amount?: number;
}

export interface SharedServicePaystackInitialization {
  paymentId: string;
  amount: number;
  reference: string;
  accessCode: string;
  authorizationUrl: string;
}

export interface SharedServicePaystackVerification {
  paymentId: string;
  bookingId: string;
  paymentStatus: "paid" | "pending" | "failed";
  amount: number;
  currency: "NGN";
}

// ============================================================
// QUERY KEYS
// ============================================================

export const SHARED_SERVICES_KEY = [
  "customer-shared-services",
] as const;

export const sharedServiceKeys = {
  all: SHARED_SERVICES_KEY,

  lists: () =>
    [...SHARED_SERVICES_KEY, "list"] as const,

  list: (type: SharedServiceType) =>
    [...SHARED_SERVICES_KEY, "list", type] as const,

  details: () =>
    [...SHARED_SERVICES_KEY, "detail"] as const,

  detail: (type: SharedServiceType, slug: string) =>
    [...SHARED_SERVICES_KEY, "detail", type, slug] as const,

  availability: (
    type: SharedServiceType,
    serviceId: string,
    filters: SharedServiceAvailabilityFilter,
  ) =>
    [
      ...SHARED_SERVICES_KEY,
      "availability",
      type,
      serviceId,
      filters,
    ] as const,

  availabilityPrefix: (
    type: SharedServiceType,
    serviceId: string,
  ) =>
    [
      ...SHARED_SERVICES_KEY,
      "availability",
      type,
      serviceId,
    ] as const,

  bookings: () =>
    [...SHARED_SERVICES_KEY, "bookings"] as const,

  bookingList: (type: SharedServiceType) =>
    [...SHARED_SERVICES_KEY, "bookings", type] as const,

  bookingDetails: () =>
    [...SHARED_SERVICES_KEY, "booking-detail"] as const,

  bookingDetail: (
    type: SharedServiceType,
    id: string,
  ) =>
    [
      ...SHARED_SERVICES_KEY,
      "booking-detail",
      type,
      id,
    ] as const,
};

// ============================================================
// HELPERS
// ============================================================

const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Something went wrong.";

// ============================================================
// PUBLIC SERVICE CATALOGUE API
// ============================================================

export const getSharedServices = (
  type: SharedServiceType,
) =>
  apiGet<SharedService[]>(
    `/api/services/${type}`,
  );

export const getSharedServiceBySlug = (
  type: SharedServiceType,
  slug: string,
) =>
  apiGet<SharedService>(
    `/api/services/${type}/${slug}`,
  );

// ============================================================
// SERVICE CATALOGUE HOOKS
// ============================================================

export const useGetSharedServices = (
  type: SharedServiceType,
) =>
  useQuery({
    queryKey: sharedServiceKeys.list(type),
    queryFn: () => getSharedServices(type),
  });

export const useGetSharedService = (
  type: SharedServiceType,
  slug: string,
) =>
  useQuery({
    queryKey: sharedServiceKeys.detail(type, slug),
    queryFn: () => getSharedServiceBySlug(type, slug),
    enabled: !!slug,
  });

// ============================================================
// PUBLIC AVAILABILITY API
// ============================================================

export const getSharedServiceAvailability = (
  type: SharedServiceType,
  serviceId: string,
  filters: SharedServiceAvailabilityFilter,
) => {
  const params = new URLSearchParams({
    from: filters.from,
    to: filters.to,
  });

  if (filters.status) {
    params.set("status", filters.status);
  }

  return apiGet<SharedServiceAvailabilityDate[]>(
    `/api/services/${type}/${serviceId}/availability?${params.toString()}`,
  );
};

// ============================================================
// AVAILABILITY HOOKS
// ============================================================

export const useGetSharedServiceAvailability = (
  type: SharedServiceType,
  serviceId: string,
  filters: SharedServiceAvailabilityFilter,
) =>
  useQuery({
    queryKey: sharedServiceKeys.availability(
      type,
      serviceId,
      filters,
    ),
    queryFn: () =>
      getSharedServiceAvailability(
        type,
        serviceId,
        filters,
      ),
    enabled:
      !!serviceId &&
      !!filters.from &&
      !!filters.to,
  });

// ============================================================
// CUSTOMER BOOKINGS API
// ============================================================

export const getCustomerSharedServiceBookings = (
  type: SharedServiceType,
) =>
  apiGet<SharedServiceBooking[]>(
    `/api/service-bookings/${type}`,
  );

export const getCustomerSharedServiceBookingById = (
  type: SharedServiceType,
  id: string,
) =>
  apiGet<SharedServiceBooking>(
    `/api/service-bookings/${type}/${id}`,
  );

// Create a new booking.
export const createCustomerSharedServiceBooking = (
  type: SharedServiceType,
  payload: CreateSharedServiceBookingInput,
) =>
  apiPost<SharedServiceBooking>(
    `/api/service-bookings/${type}`,
    payload,
  );

// Update an existing booking.
export const updateCustomerSharedServiceBooking = (
  type: SharedServiceType,
  id: string,
  payload: UpdateSharedServiceBookingInput,
) =>
  apiPatch<SharedServiceBooking>(
    `/api/service-bookings/${type}/${id}`,
    payload,
  );

// ============================================================
// CUSTOMER BOOKING HOOKS
// ============================================================

export const useCustomerSharedServiceBookings = (
  type: SharedServiceType,
  enabled = true,
) =>
  useQuery({
    queryKey: sharedServiceKeys.bookingList(type),
    queryFn: () =>
      getCustomerSharedServiceBookings(type),
    enabled,
  });

export const useCustomerSharedServiceBooking = (
  type: SharedServiceType,
  id: string,
) =>
  useQuery({
    queryKey: sharedServiceKeys.bookingDetail(type, id),
    queryFn: () =>
      getCustomerSharedServiceBookingById(type, id),
    enabled: !!id,
  });

// Create booking mutation.
export const useCreateCustomerSharedServiceBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      payload,
    }: {
      type: SharedServiceType;
      payload: CreateSharedServiceBookingInput;
    }) =>
      createCustomerSharedServiceBooking(
        type,
        payload,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.bookingList(
          variables.type,
        ),
      });

      toast.success("Booking created successfully");
    },

    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });
};

// Update booking mutation.
export const useUpdateCustomerSharedServiceBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      id,
      payload,
    }: {
      type: SharedServiceType;
      id: string;
      payload: UpdateSharedServiceBookingInput;
    }) =>
      updateCustomerSharedServiceBooking(
        type,
        id,
        payload,
      ),

    onSuccess: (booking, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.bookingList(
          variables.type,
        ),
      });

      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.bookingDetail(
          variables.type,
          variables.id,
        ),
      });

      toast.success("Booking updated successfully");
    },

    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });
};

// ============================================================
// BANK TRANSFER API
// ============================================================

export const submitSharedServiceBankTransfer = (
  type: SharedServiceType,
  bookingId: string,
  payload: SubmitSharedServiceTransferInput,
) =>
  apiPost<SharedServiceBooking>(
    `/api/service-bookings/${type}/${bookingId}/payments/bank-transfer`,
    payload,
  );

// ============================================================
// BANK TRANSFER HOOK
// ============================================================

export const useSubmitSharedServiceBankTransfer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      bookingId,
      payload,
    }: {
      type: SharedServiceType;
      bookingId: string;
      payload: SubmitSharedServiceTransferInput;
    }) =>
      submitSharedServiceBankTransfer(
        type,
        bookingId,
        payload,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.bookingList(
          variables.type,
        ),
      });

      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.bookingDetail(
          variables.type,
          variables.bookingId,
        ),
      });

      toast.success(
        "Bank transfer receipt submitted successfully",
      );
    },

    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });
};

// ============================================================
// PAYSTACK INITIALIZATION API
// ============================================================

export const initializeSharedServicePaystack = (
  type: SharedServiceType,
  bookingId: string,
  payload: InitializeSharedServicePaystackInput = {},
) =>
  apiPost<SharedServicePaystackInitialization>(
    `/api/service-bookings/${type}/${bookingId}/payments/paystack`,
    payload,
  );

// ============================================================
// PAYSTACK INITIALIZATION HOOK
// ============================================================

export const useInitializeSharedServicePaystack = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      bookingId,
      payload,
    }: {
      type: SharedServiceType;
      bookingId: string;
      payload?: InitializeSharedServicePaystackInput;
    }) =>
      initializeSharedServicePaystack(
        type,
        bookingId,
        payload,
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sharedServiceKeys.bookingDetail(
          variables.type,
          variables.bookingId,
        ),
      });
    },

    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });
};

// ============================================================
// PAYSTACK VERIFICATION API
// ============================================================

export const verifySharedServicePaystackPayment = (
  reference: string,
) =>
  apiGet<SharedServicePaystackVerification>(
    `/api/payments/paystack/service-bookings/verify/${encodeURIComponent(reference)}`,
  );

// ============================================================
// PAYSTACK VERIFICATION HOOK
// ============================================================

export const useVerifySharedServicePaystackPayment = (
  reference: string,
  enabled = true,
) =>
  useQuery({
    queryKey: [
      ...SHARED_SERVICES_KEY,
      "paystack-verification",
      reference,
    ],
    queryFn: () =>
      verifySharedServicePaystackPayment(reference),
    enabled: !!reference && enabled,
    retry: false,
  });