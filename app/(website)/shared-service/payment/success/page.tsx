"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

import {
  clearSharedServiceBooking,
  getSharedServiceBooking,
} from "@/shared-service-booking-storage";
import {
  sharedServiceKeys,
  useCustomerSharedServiceBooking,
  useVerifySharedServicePaystackPayment,
  type SharedServiceType,
} from "@/src/api/features/shared-service";

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-NG", {
  style: "currency", currency: "NGN", maximumFractionDigits: 0,
}).format(amount);

function PaymentResult() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference") || searchParams.get("trxref") || "";
  const queryClient = useQueryClient();
  const [bookingType, setBookingType] = useState<SharedServiceType>("makeup");
  const verification = useVerifySharedServicePaystackPayment(reference, Boolean(reference));
  const result = verification.data;
  const booking = useCustomerSharedServiceBooking(bookingType, result?.bookingId ?? "");

  useEffect(() => {
    Promise.resolve().then(() => {
      const draft = getSharedServiceBooking();
      if (draft) setBookingType(draft.serviceType);
    });
  }, []);

  useEffect(() => {
    if (result?.paymentStatus !== "paid") return;
    const saved = getSharedServiceBooking();
    clearSharedServiceBooking();
    if (saved) {
      queryClient.invalidateQueries({ queryKey: sharedServiceKeys.bookingList(saved.serviceType) });
      if (saved.bookingId) queryClient.invalidateQueries({ queryKey: sharedServiceKeys.bookingDetail(saved.serviceType, saved.bookingId) });
    }
    queryClient.invalidateQueries({ queryKey: sharedServiceKeys.bookings() });
    queryClient.invalidateQueries({ queryKey: sharedServiceKeys.bookingDetails() });
  }, [result?.paymentStatus, queryClient]);

  if (!reference) return (
    <ResultCard icon={<AlertCircle className="h-10 w-10 text-[#9b654b]" />} title="Payment reference missing" description="We couldn’t find a Paystack reference to verify." action={<Link href="/shared-service/payment" className="rounded-lg bg-[#29251f] px-5 py-3 text-sm text-white">Return to payment</Link>} />
  );

  if (verification.isPending || verification.isFetching) return (
    <ResultCard icon={<Loader2 className="h-10 w-10 animate-spin text-[#9b654b]" />} title="Verifying your payment" description="Please wait while we confirm your payment with Paystack." />
  );

  if (verification.isError) return (
    <ResultCard icon={<AlertCircle className="h-10 w-10 text-[#9b654b]" />} title="We couldn’t verify this payment" description="Please try again, or return to the payment page to start another attempt." action={<div className="flex flex-wrap justify-center gap-3"><button onClick={() => verification.refetch()} className="rounded-lg border border-[#d8bda9] px-5 py-3 text-sm text-[#29251f]">Retry verification</button><Link href="/shared-service/payment" className="rounded-lg bg-[#29251f] px-5 py-3 text-sm text-white">Try again</Link></div>} />
  );

  if (result?.paymentStatus === "paid") return (
    <ResultCard icon={<CheckCircle2 className="h-10 w-10 text-[#9b654b]" />} title="Payment received" description={<span>Your payment of <strong>{formatCurrency(result.amount)}</strong> is confirmed. Booking reference: <strong>{booking.data?.bookingReference ?? result.bookingId}</strong>.</span>} action={<Link href="/dashboard/bookings" className="rounded-lg bg-[#29251f] px-5 py-3 text-sm text-white">View booking</Link>} />
  );

  if (result?.paymentStatus === "pending") return (
    <ResultCard icon={<Loader2 className="h-10 w-10 text-[#9b654b]" />} title="Payment is still pending" description="Paystack hasn’t confirmed your payment yet. You can check again shortly." action={<button onClick={() => verification.refetch()} className="rounded-lg bg-[#29251f] px-5 py-3 text-sm text-white">Check again</button>} />
  );

  return <ResultCard icon={<AlertCircle className="h-10 w-10 text-[#9b654b]" />} title="Payment failed" description="Your payment was not completed. Return to the payment page to try again." action={<Link href="/shared-service/payment" className="rounded-lg bg-[#29251f] px-5 py-3 text-sm text-white">Try again</Link>} />;
}

function ResultCard({ icon, title, description, action }: { icon: React.ReactNode; title: string; description: React.ReactNode; action?: React.ReactNode }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f0e8] px-4 py-12"><section className="w-full max-w-xl rounded-2xl border border-[#eadccf] bg-white p-8 text-center shadow-sm sm:p-10">{icon}<h1 className="mt-5 font-serif text-3xl text-[#29251f]">{title}</h1><p className="mt-3 text-sm leading-6 text-[#29251f]/65">{description}</p>{action && <div className="mt-7">{action}</div>}</section></main>;
}

export default function SharedServicePaymentSuccessPage() {
  return <Suspense fallback={<ResultCard icon={<Loader2 className="h-10 w-10 animate-spin text-[#9b654b]" />} title="Loading payment status" description="Please wait…" />}><PaymentResult /></Suspense>;
}
