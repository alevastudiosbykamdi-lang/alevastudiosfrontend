import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPatch, apiPost } from "../requests/auth";
import { useAuth } from "@/src/providers/query-provider";

// ------------------------------------------
// User / Account
// ------------------------------------------

export type UserRole = "customer" | "staff" | "admin" | "super_admin";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  preferredContactMethod: "email" | "whatsapp" | null;
  country: string | null;
  state: string | null;
  city: string | null;
  address: string | null;
  role: UserRole;
  isActive: boolean;
}

export interface UpdateProfilePayload {
  fullName?: string;
  phone?: string | null;
  preferredContactMethod?: "email" | "whatsapp";
  country?: string | null;
  state?: string | null;
  city?: string | null;
  address?: string | null;
}

// ------------------------------------------
// Referral Customers
// ------------------------------------------

export type ReferralCustomerStatus = "registered" | "rewarded" | "expired";

export interface ReferredCustomer {
  id: string;
  attributed_at: string;
  attribution_expires_at: string | null;
  customer_name: string;
  status: ReferralCustomerStatus;
}

// ------------------------------------------
// Referral Rewards
// ------------------------------------------

export type RewardStatus =
  | "pending"
  | "granted"
  | "redeemed"
  | "expired"
  | "revoked";

export type RewardType = "percentage" | "fixed";

export type RewardBookingType = "studio" | "shared_service";

export interface CustomerRewardRecord {
  id: string;
  booking_type: RewardBookingType;
  studio_booking_id: string | null;
  shared_service_booking_id: string | null;
  status: RewardStatus;
  qualifying_amount: string;
  amount: string;
  remaining_amount: string;
  granted_at: string | null;
  expires_at: string | null;
  revocation_reason: string | null;
  created_at: string;
}

// ------------------------------------------
// Reward Transactions
// ------------------------------------------

export type RewardTransactionType =
  | "grant"
  | "redemption"
  | "expiry"
  | "revocation";

export interface CustomerRewardTransaction {
  id: string;
  reward_id: string;
  transaction_type: RewardTransactionType;
  amount: string;
  reason: string | null;
  created_at: string;
  studio_payment_id: string | null;
  shared_service_payment_id: string | null;
  booking_type: RewardBookingType;
  studio_booking_id: string | null;
  shared_service_booking_id: string | null;
}

// ------------------------------------------
// Referral Overview
// ------------------------------------------

export interface CustomerReferralResponse {
  referralCode: string;
  referralLink: string;
  totalReferredCustomers: number;
  registeredReferredCustomers: number;
  pendingRewards: number;
  totalRewardsGranted: number;
  availableRewardBalance: number;
  totalRewardsRedeemed: number;
  referrals: ReferredCustomer[];
  rewards: CustomerRewardRecord[];
  transactions: CustomerRewardTransaction[];
}

// ------------------------------------------
// Reward Redemption
// ------------------------------------------

export interface RedeemRewardPayload {
  amount?: number;
}

export interface RedeemRewardResponse {
  paymentId: string;
  amount: number;
  remainingBalance?: number;
  replayed?: true;
}

// ------------------------------------------
// API Requests
// ------------------------------------------

// Get current authenticated user.
export const getMe = () =>
  apiGet<AuthUser>("/api/auth/me");

// Update current authenticated user.
export const updateMe = (payload: UpdateProfilePayload) =>
  apiPatch<AuthUser>("/api/auth/me", payload);

// Get customer's referral and rewards overview.
export const getReferralOverview = () =>
  apiGet<CustomerReferralResponse>("/api/referrals");

// Redeem rewards against a studio booking.
export const redeemStudioRewards = (
  id: string,
  payload?: RedeemRewardPayload,
) =>
  apiPost<RedeemRewardResponse>(
    `/api/studio/bookings/${id}/payments/rewards`,
    payload,
  );

// Redeem rewards against a shared service booking.
export const redeemServiceRewards = (
  type: "makeup" | "videography" | "rentals",
  id: string,
  payload?: RedeemRewardPayload,
) =>
  apiPost<RedeemRewardResponse>(
    `/api/service-bookings/${type}/${id}/payments/rewards`,
    payload,
  );

// ------------------------------------------
// React Query Hooks
// ------------------------------------------

export const useMe = () => {
  const { isAuthenticated, isInitializing } = useAuth();

  return useQuery({
    queryKey: ["auth-me"],
    queryFn: getMe,
    enabled: !isInitializing && isAuthenticated,
  });
};

export const useUpdateMe = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMe,
    onSuccess: (data) => {
      queryClient.setQueryData(["auth-me"], data);
    },
  });
};

export const useReferralOverview = () => {
  const { isAuthenticated, isInitializing } = useAuth();

  return useQuery({
    queryKey: ["referral-overview"],
    queryFn: getReferralOverview,
    enabled: !isInitializing && isAuthenticated,
  });
};

// Redeem rewards against a studio booking.
export const useRedeemStudioRewards = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload?: RedeemRewardPayload) =>
      redeemStudioRewards(id, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["referral-overview"],
      });

      queryClient.invalidateQueries({
        queryKey: ["studio-booking", id],
      });

      queryClient.invalidateQueries({
        queryKey: ["studio-bookings"],
      });
    },
  });
};

// Redeem rewards against a shared service booking.
export const useRedeemServiceRewards = (
  type: "makeup" | "videography" | "rentals",
  id: string,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload?: RedeemRewardPayload) =>
      redeemServiceRewards(type, id, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["referral-overview"],
      });

      queryClient.invalidateQueries({
        queryKey: ["service-booking", type, id],
      });

      queryClient.invalidateQueries({
        queryKey: ["service-bookings", type],
      });
    },
  });
};

export interface RedeemRewardPayload {
  amount?: number;
  operationId?: string;
}
