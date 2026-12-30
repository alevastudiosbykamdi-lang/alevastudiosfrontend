import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "../requests/auth";
import { useAuth } from "@/src/providers/query-provider";

export type RefundBookingType =
  | "studio"
  | "makeup"
  | "videography"
  | "rentals";

export type RefundStatus =
  | "pending"
  | "approved"
  | "processing"
  | "failed"
  | "rejected"
  | "paid";

// Only the fields the customer UI needs.
export interface CustomerRefund {
  id: string;
  amount: string;
  reason: string;
  decisionNote: string | null;
  status: RefundStatus;
  createdAt: string;
}

const refundsUrl = (type: RefundBookingType, bookingId: string) =>
  type === "studio"
    ? `/api/studio/bookings/${bookingId}/refunds`
    : `/api/service-bookings/${type}/${bookingId}/refunds`;

export const refundKeys = {
  customerBooking: (type: RefundBookingType, bookingId: string) =>
    ["booking-refunds", type, bookingId] as const,
};

export const useBookingRefunds = (
  type: RefundBookingType,
  bookingId: string,
) => {
  const { isAuthenticated, isInitializing } = useAuth();

  return useQuery({
    queryKey: refundKeys.customerBooking(type, bookingId),
    queryFn: () => apiGet<CustomerRefund[]>(refundsUrl(type, bookingId)),
    enabled: !!bookingId && !isInitializing && isAuthenticated,
  });
};

export const useRequestRefund = (
  type: RefundBookingType,
  bookingId: string,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reason: string) =>
      apiPost<CustomerRefund>(refundsUrl(type, bookingId), { reason }),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: refundKeys.customerBooking(type, bookingId),
      }),
  });
};