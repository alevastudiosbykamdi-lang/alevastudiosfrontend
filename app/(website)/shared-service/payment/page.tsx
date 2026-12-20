"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";


import {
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
  type SharedServicePaystackInitialization, } from "@/src/api/features/shared-service";

type PaymentMethod = "bank_transfer" | "paystack";

const plusHours = (time: string, duration: number) => {
  const [hour, minute] = time.split(":").map(Number);
  const endMinutes = hour * 60 + minute + Math.round(duration * 60);

  if (!Number.isFinite(endMinutes) || endMinutes >= 24 * 60) return null;

  return `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
};

const SharedServicePaymentChoicePage = () => {
  const router = useRouter();

  const [booking, setBooking] =
    useState<SharedServiceBookingState | null>(null);

  const [selectedMethod, setSelectedMethod] =
    useState<PaymentMethod | null>(null);

  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => {
      const saved = getSharedServiceBooking();
      setReady(true);
      if (!saved) return;
      setBooking(saved);
      if (saved.paymentMethod === "bank_transfer" || saved.paymentMethod === "paystack") {
        setSelectedMethod(saved.paymentMethod);
      }
    });
  }, []);

  const getBookingPayload = (
    saved: SharedServiceBookingState
  ): CreateSharedServiceBookingInput => {
    if (!saved.serviceId) {
      throw new Error("Your selected service could not be identified.");
    }

    if (!saved.selectedDate || !saved.selectedTime) {
      throw new Error("Please select your booking date and time.");
    }

    const basePayload = {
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
        return {
          ...basePayload,
          numberOfPeople: saved.quantity,
        };

      case "videography":
        return {
          ...basePayload,
          durationHours: saved.quantity,
        };

      case "rentals": {
        // For rentals the quantity chosen on the booking page is the number
        // of hours: e.g. 2:00 PM start + 2 hours => 4:00 PM end.
        const endTime = plusHours(saved.selectedTime, saved.quantity);

        if (!endTime) {
          throw new Error("The rental duration must end before midnight.");
        }

        return {
          ...basePayload,
          endTime,
          rentalQuantity: 1,
        };
      }

      default:
        throw new Error("Invalid service type.");
    }
  };

  const extractBooking = (
    result: unknown
  ): SharedServiceBooking => {
    const response = result as {
      booking?: SharedServiceBooking;
      data?: {
        booking?: SharedServiceBooking;
      };
    };

    const resolved =
      response?.booking ??
      response?.data?.booking ??
      (result as SharedServiceBooking);

    if (!resolved?.id) {
      throw new Error("The booking could not be saved.");
    }

    return resolved;
  };

const extractPayment = (
  result: unknown
): SharedServicePaystackInitialization | null => {
  type PaymentCandidate = Partial<SharedServicePaystackInitialization> | null | undefined;
  const response = result as {
    authorizationUrl?: string;
    payment?: PaymentCandidate;
    data?: PaymentCandidate & {
      payment?: PaymentCandidate;
    };
  } | null;

  const candidates: PaymentCandidate[] = [
    response,
    response?.data,
    response?.payment,
    response?.data?.payment,
  ];

  return candidates.find(
    (candidate): candidate is SharedServicePaystackInitialization =>
      typeof candidate?.authorizationUrl === "string",
  ) ?? null;
};
  const handleContinue = async () => {
    if (loading) return;

    if (!selectedMethod) {
      toast.error("Please select a payment method.");
      return;
    }

    let saved = getSharedServiceBooking();

    if (!saved) {
      toast.error("Your booking details could not be found.");
      return;
    }

    setLoading(true);

    try {
      const payload = getBookingPayload(saved);

      let bookingId = saved.bookingId;

      // Once a booking exists its id is stored, so any retry is a PATCH
      // instead of creating a duplicate booking.
      if (bookingId) {
        await updateCustomerSharedServiceBooking(
          saved.serviceType,
          bookingId,
          payload
        );
      } else {
        const result = await createCustomerSharedServiceBooking(
          saved.serviceType,
          payload
        );

        bookingId = extractBooking(result).id;
      }

      saved = {
        ...saved,
        bookingId,
        paymentMethod: selectedMethod,
      };

      saveSharedServiceBooking(saved);

      if (selectedMethod === "bank_transfer") {
        router.push("/shared-service/payment/transfers");
        return;
      }

      const paymentResult = await initializeSharedServicePaystack(
        saved.serviceType,
        bookingId,
        saved.paymentAmount
          ? { amount: saved.paymentAmount }
          : {}
      );

      const payment = extractPayment(paymentResult);

      if (!payment?.authorizationUrl) {
        throw new Error(
          "Paystack authorization link could not be retrieved."
        );
      }

      saveSharedServiceBooking({
        ...saved,
        paymentId: payment.paymentId,
        paymentReference: payment.reference,
      });

      // Leave the button in its loading state while the browser redirects.
      window.location.href = payment.authorizationUrl;
      return;
    } catch (error) {
      console.error("Shared-service payment selection error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to continue with your booking."
      );
    }

    setLoading(false);
  };

  if (!ready) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-[#29251f]/60">
          Loading your booking...
        </p>
      </div>
    );
  }

  if (!booking) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f0e8] px-4">
        <div className="max-w-md text-center">
          <h1 className="font-serif text-3xl text-[#29251f]">
            No booking found
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#29251f]/65">
            We couldn&apos;t find a booking to pay for. Choose a service
            to start a new one.
          </p>
          <Link
            href="/services"
            className="mt-8 inline-flex rounded-lg bg-[#29251f] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#9b654b]"
          >
            ← Back to services
          </Link>
        </div>
      </main>
    );
  }

  const paymentMethods = [
    {
      id: "bank_transfer" as const,
      title: "Bank Transfer",
      description:
        "Make your payment through a direct bank transfer.",
    },
    {
      id: "paystack" as const,
      title: "Paystack",
      description:
        "Pay securely using your card or another supported payment option.",
    },
  ];

  return (
    <main className="min-h-screen bg-[#f7f0e8] px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <button
          type="button"
          onClick={() => router.back()}
          className="mb-8 text-sm text-[#29251f]/65 transition hover:text-[#9b654b]"
        >
          ← Back
        </button>

        <div className="mb-10">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-[#9b654b]">
            Complete your booking
          </p>

          <h1 className="font-serif text-3xl text-[#29251f] sm:text-4xl">
            Choose your payment method
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-[#29251f]/65">
            Select how you would like to make payment for your{" "}
            {booking.serviceType} booking.
          </p>
        </div>

        <div className="mb-8 rounded-xl border border-[#d8ad91]/40 bg-white p-5 sm:p-6">
          <h2 className="mb-5 font-serif text-xl text-[#29251f]">
            Booking overview
          </h2>

          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#29251f]/55">Service</span>
              <span className="font-medium capitalize text-[#29251f]">
                {booking.serviceSlug.replace(/-/g, " ")}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-[#29251f]/55">Date</span>
              <span className="font-medium text-[#29251f]">
                {booking.selectedDate}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-[#29251f]/55">Time</span>
              <span className="font-medium text-[#29251f]">
                {booking.selectedTime}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-[#29251f]/55">Quantity</span>
              <span className="font-medium text-[#29251f]">
                {booking.quantity}
              </span>
            </div>

            {typeof booking.totalAmount === "number" && (
              <div className="mt-4 flex items-center justify-between border-t border-[#d8ad91]/30 pt-4">
                <span className="font-medium text-[#29251f]">
                  Total
                </span>
                <span className="font-semibold text-[#29251f]">
                  ₦{booking.totalAmount.toLocaleString("en-NG")}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {paymentMethods.map((method) => {
            const isSelected = selectedMethod === method.id;

            return (
              <button
                key={method.id}
                type="button"
                disabled={loading}
                onClick={() => setSelectedMethod(method.id)}
                className={`flex w-full items-start gap-4 rounded-xl border bg-white p-5 text-left transition ${
                  isSelected
                    ? "border-[#9b654b] ring-1 ring-[#9b654b]"
                    : "border-[#d8ad91]/40 hover:border-[#9b654b]/60"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    isSelected
                      ? "border-[#9b654b]"
                      : "border-[#29251f]/30"
                  }`}
                >
                  {isSelected && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#9b654b]" />
                  )}
                </span>

                <span className="flex-1">
                  <span className="block font-medium text-[#29251f]">
                    {method.title}
                  </span>

                  <span className="mt-1 block text-sm leading-5 text-[#29251f]/60">
                    {method.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleContinue}
          disabled={!selectedMethod || loading}
          className="mt-8 flex w-full items-center justify-center rounded-lg bg-[#29251f] px-6 py-4 text-sm font-medium text-white transition hover:bg-[#9b654b] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Processing..." : "Continue"}
        </button>
      </div>
    </main>
  );
};

export default SharedServicePaymentChoicePage;
