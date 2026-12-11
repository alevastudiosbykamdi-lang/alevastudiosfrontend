"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { verifyStudioPaystackPayment } from "@/src/api/features/booking";
import { clearStudioBooking, getStudioBooking } from "@/studio-booking-storage";

type VerificationState = "loading" | "paid" | "pending" | "failed" | "error" | "missing";

type Verification = {
  paymentStatus: "paid" | "pending" | "failed";
  amount: number;
  currency: "NGN";
  bookingId: string;
};

const RETRY_DELAYS = [3000, 5000, 10000];

const formatNaira = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);

export default function PaystackCallbackPage() {
  const [state, setState] = useState<VerificationState>("loading");
  const [verification, setVerification] = useState<Verification | null>(null);
  const [savedBookingId, setSavedBookingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [manualRetrying, setManualRetrying] = useState(false);
  const mountedRef = useRef(false);
  const requestInFlightRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);
  const referenceRef = useRef<string | null>(null);

  const verify = useCallback(async (manual = false) => {
    const reference = referenceRef.current;
    if (!reference || requestInFlightRef.current) return;

    requestInFlightRef.current = true;
    if (manual && mountedRef.current) setManualRetrying(true);
    if (mountedRef.current) {
      setState("loading");
      setErrorMessage("");
    }

    try {
      // apiGet unwraps the envelope and rejects when success is false.
      const result: unknown = await verifyStudioPaystackPayment(reference);
      if (!mountedRef.current) return;

      if (
        !result || typeof result !== "object" ||
        !("paymentStatus" in result) || !("amount" in result) ||
        !("currency" in result)
      ) {
        setState("error");
        setErrorMessage("We couldn't read the payment verification response. Please try again.");
        return;
      }

      const data = result as Record<string, unknown>;
      if (
        !["paid", "pending", "failed"].includes(String(data.paymentStatus)) ||
        typeof data.amount !== "number" || !Number.isFinite(data.amount) ||
        data.currency !== "NGN"
      ) {
        setState("error");
        setErrorMessage("We couldn't confirm the payment details. Please try verification again.");
        return;
      }

      const verified: Verification = {
        paymentStatus: data.paymentStatus as Verification["paymentStatus"],
        amount: data.amount,
        currency: "NGN",
        bookingId: typeof data.bookingId === "string" ? data.bookingId : "",
      };
      setVerification(verified);

      if (verified.paymentStatus === "paid") {
        clearStudioBooking();
        setState("paid");
      } else if (verified.paymentStatus === "pending") {
        setState("pending");
        if (retryCountRef.current < RETRY_DELAYS.length) {
          const delay = RETRY_DELAYS[retryCountRef.current];
          retryCountRef.current += 1;
          setRetryCount(retryCountRef.current);
          timerRef.current = setTimeout(() => void verify(), delay);
        }
      } else {
        setState("failed");
      }
    } catch (error) {
      if (!mountedRef.current) return;
      setState("error");
      setErrorMessage(
        error instanceof Error && error.message
          ? error.message
          : "A network error interrupted verification. Please try again.",
      );
    } finally {
      requestInFlightRef.current = false;
      if (mountedRef.current && manual) setManualRetrying(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const reference = new URLSearchParams(window.location.search).get("reference");
    referenceRef.current = reference?.trim() || null;
    setSavedBookingId(getStudioBooking()?.bookingId || null);

    if (!referenceRef.current) {
      setState("missing");
    } else {
      void verify();
    }

    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [verify]);

  const bookingId = verification?.bookingId || savedBookingId;
  const retryAvailable = state !== "pending" || retryCount >= RETRY_DELAYS.length;

  const title = {
    loading: "Verifying your payment",
    paid: "Payment confirmed",
    pending: "Payment is processing",
    failed: "Payment was not completed",
    error: "We couldn't verify your payment",
    missing: "Payment reference missing",
  }[state];

  return (
    <main className="flex min-h-screen items-center bg-[#F7F0E8] px-5 py-20 text-[#2C2825]">
      <section className="mx-auto w-full max-w-xl border border-[#DDD4C5] bg-white/60 px-6 py-12 text-center sm:px-12">
        <p className="mb-4 font-['Outfit'] text-xs font-medium uppercase tracking-[0.22em] text-[#7B6B52]">
          Aleva Studio · Secure payment
        </p>
        <h1 className="font-['Fraunces'] text-3xl font-light sm:text-4xl">{title}</h1>

        {state === "loading" && (
          <div role="status" className="mt-8 font-['Outfit'] text-sm text-[#7B6B52]">
            <span className="mx-auto mb-4 block h-7 w-7 animate-spin rounded-full border-2 border-[#DDD4C5] border-t-[#7B6B52]" />
            Checking the transaction with Paystack. Please keep this page open.
          </div>
        )}

        {state === "paid" && verification && (
          <div role="status" className="mt-6">
            <p className="font-['Outfit'] text-sm leading-6 text-[#6F655B]">Your payment has been verified successfully.</p>
            <p className="mt-5 font-['Fraunces'] text-3xl text-[#7B6B52]">{formatNaira(verification.amount)}</p>
            {bookingId && <p className="mt-3 font-['Outfit'] text-xs text-[#6F655B]">Booking reference: {bookingId}</p>}
            <Link href="/dashboard/bookings" className="mt-8 inline-flex bg-[#2C2825] px-7 py-4 font-['Outfit'] text-xs uppercase tracking-[0.16em] text-white transition hover:bg-[#51463B]">
              View my bookings
            </Link>
          </div>
        )}

        {state === "pending" && (
          <div role="status" className="mt-6">
            <p className="font-['Outfit'] text-sm leading-6 text-[#6F655B]">
              Paystack has not confirmed this payment yet. Your booking details are saved. We’ll check again automatically {retryCount < RETRY_DELAYS.length ? "shortly" : "no further times"}.
            </p>
            {retryAvailable && <button type="button" onClick={() => void verify(true)} disabled={manualRetrying} className="mt-7 bg-[#2C2825] px-7 py-4 font-['Outfit'] text-xs uppercase tracking-[0.16em] text-white disabled:opacity-50">{manualRetrying ? "Checking…" : "Check again"}</button>}
          </div>
        )}

        {(state === "failed" || state === "error" || state === "missing") && (
          <div className="mt-6">
            <p role="alert" className="font-['Outfit'] text-sm leading-6 text-[#6F655B]">
              {state === "failed" && "The payment was not confirmed. Your booking details are still saved."}
              {state === "missing" && "No Paystack reference was included, so we couldn’t check the payment. Your booking details remain saved."}
              {state === "error" && `${errorMessage || "The verification service returned an unexpected response."} Your booking details remain saved.`}
            </p>
            {state !== "missing" && <button type="button" onClick={() => void verify(true)} disabled={manualRetrying} className="mt-7 bg-[#2C2825] px-7 py-4 font-['Outfit'] text-xs uppercase tracking-[0.16em] text-white disabled:opacity-50">{manualRetrying ? "Checking…" : "Retry verification"}</button>}
            <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-3 font-['Outfit'] text-xs text-[#7B6B52]">
              <Link href="/payment-choice" className="underline underline-offset-4">Return to payment options</Link>
              <Link href="/booking" className="underline underline-offset-4">Return to booking</Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
