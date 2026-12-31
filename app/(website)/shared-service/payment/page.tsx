
"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
} from "lucide-react";

import {
  clearSharedServiceBooking,
  getSharedServiceBooking,
  saveSharedServiceBooking,
  type SharedServiceBookingState,
} from "@/shared-service-booking-storage";
import {
  createCustomerSharedServiceBooking,
  updateCustomerSharedServiceBooking,
  initializeSharedServicePaystack,
  type CreateSharedServiceBookingInput,
  type SharedServiceBooking,
  type SharedServicePaystackInitialization,
} from "@/src/api/features/shared-service";
import {
  redeemServiceRewards,
  useReferralOverview,
} from "@/src/api/features/profile";

type PaymentMethod = "bank_transfer" | "paystack";

// CONFIRM WITH BACKEND: the field names on the create/update booking response.
type BookingAmounts = {
  totalAmount?: number | string;
  outstandingBalance?: number | string;
};

const PAYMENT_METHODS = [
  {
    id: "bank_transfer" as const,
    title: "Bank transfer",
    description: "Transfer the amount directly from your bank.",
  },
  {
    id: "paystack" as const,
    title: "Paystack",
    description: "Pay with your card or another supported option.",
  },
];

const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(value);

const plusHours = (time: string, duration: number) => {
  const [hour, minute] = time.split(":").map(Number);
  const end = hour * 60 + minute + Math.round(duration * 60);

  if (!Number.isFinite(end) || end >= 24 * 60) return null;

  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
};

const getBookingPayload = (
  saved: SharedServiceBookingState,
): CreateSharedServiceBookingInput => {
  if (!saved.serviceId) {
    throw new Error("Your selected service could not be identified.");
  }

  if (!saved.selectedDate || !saved.selectedTime) {
    throw new Error("Please select your booking date and time.");
  }

  const base = {
    serviceId: saved.serviceId,
    bookingDate: saved.selectedDate,
    startTime: saved.selectedTime,
    addonIds: saved.selectedAddons ?? [],
    name: saved.details.name,
    email: saved.details.email,
    phone: saved.details.phone,
    location: saved.details.location,
    specialRequests: saved.details.specialRequests || null,
    notes: saved.details.specialRequests || null,
  };

  switch (saved.serviceType) {
    case "makeup":
      return { ...base, numberOfPeople: saved.quantity };

    case "videography":
      return { ...base, durationHours: saved.quantity };

    case "rentals": {
      const endTime = plusHours(saved.selectedTime, saved.quantity);

      if (!endTime) {
        throw new Error("The rental duration must end before midnight.");
      }

      return { ...base, endTime, rentalQuantity: 1 };
    }

    default:
      throw new Error("Invalid service type.");
  }
};

const extractBooking = (result: unknown) => {
  const response = result as {
    booking?: SharedServiceBooking;
    data?: { booking?: SharedServiceBooking };
  };

  const booking =
    response?.booking ??
    response?.data?.booking ??
    (result as SharedServiceBooking);

  if (!booking?.id) throw new Error("The booking could not be saved.");

  return booking;
};

// The server's balance, or null if the response doesn't include it.
const readDue = (result: unknown): number | null => {
  type Candidate = (BookingAmounts & { booking?: BookingAmounts }) | undefined;
  const response = result as Candidate & { data?: Candidate };

  for (const item of [
    response,
    response?.booking,
    response?.data,
    response?.data?.booking,
  ]) {
    const value = item?.outstandingBalance ?? item?.totalAmount;

    if (value != null && Number.isFinite(Number(value))) return Number(value);
  }

  return null;
};

const extractPayment = (
  result: unknown,
): SharedServicePaystackInitialization | null => {
  type Candidate =
    | Partial<SharedServicePaystackInitialization>
    | null
    | undefined;

  const response = result as {
    authorizationUrl?: string;
    payment?: Candidate;
    data?: (Candidate & { payment?: Candidate }) | null;
  } | null;

  const candidates: Candidate[] = [
    response,
    response?.data,
    response?.payment,
    response?.data?.payment,
  ];

  return (
    candidates.find(
      (c): c is SharedServicePaystackInitialization =>
        typeof c?.authorizationUrl === "string",
    ) ?? null
  );
};

// Prefer the backend's own message, wherever the request helper puts it.
const errorMessage = (error: unknown) => {
  const e = error as {
    message?: string;
    data?: { message?: string };
    response?: { data?: { message?: string } };
  } | null;

  return (
    e?.response?.data?.message ??
    e?.data?.message ??
    e?.message ??
    "Unable to continue with your booking."
  );
};

// The API may return the value itself or wrap it in { success, message, data }.
const unwrap = <T,>(response: T): T =>
  (response as { data?: T } | null | undefined)?.data ?? response;

const formatDay = (date: string | null) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-NG", {
        weekday: "short",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Not selected";

const Line = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-5">
    <dt className="shrink-0 text-[#796f65]">{label}</dt>
    <dd className="text-right font-medium text-[#302923]">{value}</dd>
  </div>
);

const SharedServicePaymentChoicePage = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [booking, setBooking] = useState<SharedServiceBookingState | null>(
    null,
  );
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(
    null,
  );
  const [useReward, setUseReward] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [paid, setPaid] = useState(false);
  // Reused on retry, so the same redemption isn't applied twice.
  const operationId = useRef<string | null>(null);

  const referralQuery = useReferralOverview();
  const referral = unwrap(referralQuery.data);
  const rewardBalance = Number(referral?.availableRewardBalance ?? 0);

  useEffect(() => {
    Promise.resolve().then(() => {
      const saved = getSharedServiceBooking();
      setReady(true);
      if (!saved) return;
      setBooking(saved);
      setSelectedMethod(saved.paymentMethod ?? null);
    });
  }, []);

  // What the screen shows before submitting. The charge uses the server total.
  const estimate = booking?.totalAmount ?? 0;
  const rewardAmount = useReward ? Math.min(rewardBalance, estimate) : 0;
  const amountToPay = estimate - rewardAmount;
  const rewardCoversAll = useReward && estimate > 0 && amountToPay === 0;

  const handleContinue = async () => {
    const saved = getSharedServiceBooking();

    if (!saved) {
      setError("Your booking details could not be found.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      // 1. Submit the booking. A stored id means this is a retry, so PATCH.
      const payload = getBookingPayload(saved);
      let bookingId = saved.bookingId;
      let result: unknown;

      if (bookingId) {
        result = await updateCustomerSharedServiceBooking(
          saved.serviceType,
          bookingId,
          payload,
        );
      } else {
        result = await createCustomerSharedServiceBooking(
          saved.serviceType,
          payload,
        );
        bookingId = extractBooking(result).id;
      }

      let next: SharedServiceBookingState = { ...saved, bookingId };
      saveSharedServiceBooking(next);
      setBooking(next);

      const serverDue = readDue(result);
      let due = serverDue ?? saved.totalAmount ?? 0;
      const reward = useReward ? Math.min(rewardBalance, due) : 0;

      // Check this before the reward is used.
      if (due - reward > 0 && !selectedMethod) {
        throw new Error("Choose how to pay the remaining balance.");
      }

      // 2. Submit the reward first.
      if (reward > 0) {
        operationId.current ??= crypto.randomUUID();

        const redeemed = unwrap(
          await redeemServiceRewards(saved.serviceType, bookingId, {
            amount: reward,
            operationId: operationId.current,
          }),
        );

        // A replay is already reflected in the balance we just read.
        if (!redeemed.replayed) {
          due = Math.max(0, due - Number(redeemed.amount));
        }

        operationId.current = null;
        setUseReward(false);
        queryClient.invalidateQueries({ queryKey: ["referral-overview"] });
      }

      if (reward > 0 && due === 0) {
        clearSharedServiceBooking();
        setPaid(true);
        setLoading(false);
        return;
      }

      // 3. Pay what is left.
      next = {
        ...next,
        totalAmount: due || saved.totalAmount,
        paymentAmount: due || undefined,
        paymentMethod: selectedMethod,
      };
      saveSharedServiceBooking(next);
      setBooking(next);

      if (selectedMethod === "bank_transfer") {
        router.push("/shared-service/payment/transfers");
        return;
      }

      const payment = extractPayment(
        await initializeSharedServicePaystack(
          saved.serviceType,
          bookingId,
          // Without a server balance, let the backend decide the amount.
          serverDue !== null ? { amount: due } : {},
        ),
      );

      if (!payment?.authorizationUrl) {
        throw new Error("Paystack authorization link could not be retrieved.");
      }

      saveSharedServiceBooking({
        ...next,
        paymentId: payment.paymentId,
        paymentReference: payment.reference,
      });

      // Stay in the loading state while the browser redirects.
      window.location.href = payment.authorizationUrl;
    } catch (caught) {
      console.error("Shared-service payment error:", caught);
      setError(errorMessage(caught));
      setLoading(false);
    }
  };

  if (!ready) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#f8f4ee]">
        <Loader2 className="h-7 w-7 animate-spin text-[#9b654b]" />
      </div>
    );
  }

  if (!booking || paid) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f8f4ee] px-4">
        <div className="max-w-md rounded-3xl border border-[#e9dfd2] bg-white px-8 py-12 text-center shadow-[0_20px_60px_-30px_rgba(44,40,37,0.18)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f4ebe1] text-[#9b654b]">
            <ArrowLeft className="h-6 w-6" />
          </div>

          <h1 className="mt-6 font-serif text-3xl italic text-[#302923]">
            {paid ? "Your booking is paid" : "No booking found"}
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#796f65]">
            {paid
              ? "Your reward covered the full amount."
              : "Choose a service to start a new booking."}
          </p>

          <Link
            href="/services"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#302923] px-7 py-3.5 text-sm font-medium text-white transition duration-300 hover:bg-[#9b654b]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to services
          </Link>
        </div>
      </main>
    );
  }

  const hasTotal = typeof booking.totalAmount === "number";
  const method = PAYMENT_METHODS.find((item) => item.id === selectedMethod);
  const unit = booking.serviceType === "makeup" ? "person" : "hour";
  const units = booking.serviceType === "makeup" ? "people" : "hours";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f8f4ee] px-4 pb-20 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute -right-32 -top-24 h-96 w-96 rounded-full bg-[#ead9c7]/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-[#e5d4c6]/25 blur-3xl" />

      <div className="relative mx-auto max-w-xl">
        <button
          type="button"
          onClick={() => router.back()}
          className="group inline-flex items-center gap-2 rounded-full border border-[#e7ddd1] bg-white/70 px-4 py-2.5 text-sm text-[#796f65] transition duration-300 hover:border-[#b18a6d] hover:text-[#9b654b]"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Back
        </button>

        <div className="mb-9 mt-8 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#9b654b]">
            Almost yours
          </p>

          <h1 className="mt-3 font-serif text-4xl italic tracking-tight text-[#302923] sm:text-5xl">
            Complete your booking
          </h1>

          <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-[#796f65]">
            Review your booking details and choose how you would like to complete your payment.
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl border border-[#e9dfd2] bg-white shadow-[0_24px_70px_-35px_rgba(44,40,37,0.25)]">
          <div className="border-b border-[#eee5da] bg-gradient-to-br from-[#fbf8f3] to-[#f5ece2] px-6 py-7 sm:px-9">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9b654b]">
                  Booking summary
                </p>

                <h2 className="mt-2 font-serif text-2xl capitalize leading-snug text-[#302923] sm:text-3xl">
                  {booking.serviceSlug.replace(/-/g, " ")}
                </h2>
              </div>

              <div className="shrink-0 rounded-full border border-[#e3d5c6] bg-white/70 px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-[#796f65]">
                Summary
              </div>
            </div>

            <dl className="mt-7 space-y-4 text-sm">
              <Line label="Date" value={formatDay(booking.selectedDate)} />
              <Line label="Time" value={booking.selectedTime} />
              <Line label="Location" value={booking.details.location} />
              <Line
                label="For"
                value={`${booking.quantity} ${booking.quantity === 1 ? unit : units}`}
              />
            </dl>
          </div>

          <div className="px-6 py-7 sm:px-9">
            {hasTotal && (
              <dl className="space-y-4 text-sm">
                <Line label="Booking total" value={formatPrice(estimate)} />

                {rewardAmount > 0 && (
                  <div className="flex items-baseline justify-between gap-5">
                    <dt className="text-[#796f65]">Reward applied</dt>
                    <dd className="font-medium text-[#62816a]">
                      − {formatPrice(rewardAmount)}
                    </dd>
                  </div>
                )}

                <div className="mt-5 rounded-2xl bg-[#f8f4ee] px-5 py-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#796f65]">Amount to pay</p>
                      <p className="mt-1 font-serif text-3xl text-[#302923] sm:text-4xl">
                        {formatPrice(amountToPay)}
                      </p>
                    </div>

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#9b654b] shadow-sm">
                      <span className="font-serif text-xl">₦</span>
                    </div>
                  </div>

                  {rewardCoversAll && (
                    <p className="mt-3 text-xs font-medium text-[#62816a]">
                      Your reward covers the entire booking.
                    </p>
                  )}
                </div>
              </dl>
            )}

            <div className="mt-7 rounded-2xl border border-[#e9dfd2] bg-[#fcfaf7] p-5 sm:p-6">
              <label className="flex cursor-pointer items-start justify-between gap-4">
                <span className="flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium text-[#302923]">
                    Use my reward
                    <span className="rounded-full bg-[#e9efe5] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#62816a]">
                      Credit
                    </span>
                  </span>

                  <span className="mt-2 block text-xs leading-5 text-[#796f65]">
                    {referralQuery.isError
                      ? "We couldn't load your reward balance."
                      : !referralQuery.data
                        ? "Checking your reward balance..."
                        : `${formatPrice(rewardBalance)} available to use on this booking.`}
                  </span>
                </span>

                <input
                  type="checkbox"
                  checked={useReward}
                  disabled={loading || rewardBalance <= 0}
                  onChange={(event) => {
                    setError("");
                    setUseReward(event.target.checked);
                  }}
                  className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-[#9b654b] disabled:cursor-not-allowed"
                />
              </label>

              {useReward && rewardAmount > 0 && (
                <div className="mt-4 flex items-center justify-between rounded-xl bg-[#edf2e9] px-4 py-3 text-xs">
                  <span className="text-[#62816a]">Reward applied to booking</span>
                  <span className="font-semibold text-[#49654d]">
                    − {formatPrice(rewardAmount)}
                  </span>
                </div>
              )}
            </div>

            {!rewardCoversAll && (
              <div className="mt-8">
                <div>
                  <p className="text-sm font-medium text-[#302923]">
                    Payment method
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#796f65]">
                    Choose how you would like to pay the remaining balance.
                  </p>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {PAYMENT_METHODS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={loading}
                      aria-pressed={selectedMethod === item.id}
                      onClick={() => {
                        setError("");
                        setSelectedMethod(item.id);
                      }}
                      className={`group relative rounded-2xl border p-4 text-left transition duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${
                        selectedMethod === item.id
                          ? "border-[#9b654b] bg-[#f8f1e9] shadow-[0_4px_18px_-10px_rgba(155,101,75,0.4)]"
                          : "border-[#e9dfd2] bg-white hover:border-[#c5a68e] hover:bg-[#fcfaf7]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-[#302923]">
                          {item.title}
                        </span>

                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
                            selectedMethod === item.id
                              ? "border-[#9b654b] bg-[#9b654b]"
                              : "border-[#d9cfc3] bg-white group-hover:border-[#b18a6d]"
                          }`}
                        >
                          {selectedMethod === item.id && (
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          )}
                        </span>
                      </div>

                      <p className="mt-3 text-xs leading-5 text-[#796f65]">
                        {item.description}
                      </p>

                      {selectedMethod === item.id && (
                        <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-[#9b654b]">
                          Selected
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* {error && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                <div>
                  <p className="leading-6">{error}</p>

                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="mt-2 font-medium underline underline-offset-4 transition hover:text-red-900"
                  >
                    Change booking details
                  </button>
                </div>
              </div>
            )} */}

            <button
              type="button"
              onClick={handleContinue}
              disabled={loading || (!selectedMethod && !rewardCoversAll)}
              className="mt-8 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#302923] px-6 text-sm font-medium text-white shadow-[0_8px_24px_-12px_rgba(44,40,37,0.5)] transition duration-300 hover:bg-[#9b654b] hover:shadow-[0_10px_28px_-12px_rgba(155,101,75,0.6)] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : rewardCoversAll ? (
                "Pay with reward"
              ) : (
                "Continue"
              )}
            </button>

            <p className="mt-4 text-center text-[10px] leading-5 text-[#968a7e]">
              Please review your booking details before continuing.
            </p>
          </div>
        </div>

        <p className="mt-6 text-center font-serif text-sm italic text-[#9b8b7b]">
          Made for your special moments.
        </p>
      </div>
    </main>
  );
};

export default SharedServicePaymentChoicePage;
