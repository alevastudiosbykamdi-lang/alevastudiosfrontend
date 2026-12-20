"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

import {
  getStudioBookingById,
  verifyStudioPaystackPayment,
} from "@/src/api/features/booking";

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
}).format(amount);

const buttonClass = "inline-flex items-center justify-center rounded-lg bg-[#29251f] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#9b654b]";

function PhotographyPaymentResult() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference") || searchParams.get("trxref") || "";
  const queryClient = useQueryClient();

  const verification = useQuery({
    queryKey: ["studio-paystack-verification", reference],
    queryFn: () => verifyStudioPaystackPayment(reference),
    enabled: Boolean(reference),
    retry: false,
  });

  const result = verification.data;
  const bookingId = result?.bookingId ?? "";
  const booking = useQuery({
    queryKey: ["studio-booking-payment", bookingId],
    queryFn: () => getStudioBookingById(bookingId),
    enabled: result?.paymentStatus === "paid" && Boolean(bookingId),
    retry: false,
  });

  useEffect(() => {
    if (result?.paymentStatus !== "paid" || !bookingId) return;

    queryClient.invalidateQueries({ queryKey: ["studio-bookings"] });
    queryClient.invalidateQueries({ queryKey: ["studio-booking-payment", bookingId] });
  }, [bookingId, queryClient, result?.paymentStatus]);

  if (!reference) {
    return <Result icon={<AlertCircle className="h-10 w-10 text-[#9b654b]" />} title="Payment reference missing" description="We couldn’t find a payment reference to verify." action={<Link className={buttonClass} href="/services">Back to services</Link>} />;
  }

  if (verification.isPending || verification.isFetching) {
    return <Result icon={<Loader2 className="h-10 w-10 animate-spin text-[#9b654b]" />} title="Verifying your payment" description="Please wait while we confirm your photography payment." />;
  }

  if (verification.isError) {
    return <Result icon={<AlertCircle className="h-10 w-10 text-[#9b654b]" />} title="We couldn’t verify this payment" description="Please check again, or return to payment options to try again." action={<div className="flex flex-wrap justify-center gap-3"><button className={buttonClass} onClick={() => verification.refetch()}>Retry verification</button><Link className={buttonClass} href="/payment-choice">Back to payment options</Link></div>} />;
  }

  if (result?.paymentStatus === "paid") {
    return <Result icon={<CheckCircle2 className="h-10 w-10 text-[#9b654b]" />} title="Payment received" description={<>Your payment of <strong>{formatCurrency(result.amount)}</strong> is confirmed. Booking reference: <strong>{booking.data?.bookingReference ?? result.bookingId}</strong>.</>} action={<Link className={buttonClass} href="/dashboard/bookings">View booking</Link>} />;
  }

  if (result?.paymentStatus === "pending") {
    return <Result icon={<Loader2 className="h-10 w-10 text-[#9b654b]" />} title="Payment is still pending" description="Paystack hasn’t confirmed your payment yet. You can check again shortly." action={<button className={buttonClass} onClick={() => verification.refetch()}>Check again</button>} />;
  }

  return <Result icon={<AlertCircle className="h-10 w-10 text-[#9b654b]" />} title="Payment failed" description="Your payment was not completed. Return to payment options to try again." action={<Link className={buttonClass} href="/payment-choice">Try again</Link>} />;
}

function Result({ icon, title, description, action }: { icon: React.ReactNode; title: string; description: React.ReactNode; action?: React.ReactNode }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f0e8] px-4 py-12"><section className="w-full max-w-xl rounded-2xl border border-[#eadccf] bg-white p-8 text-center shadow-sm sm:p-10">{icon}<h1 className="mt-5 font-serif text-3xl text-[#29251f]">{title}</h1><p className="mt-3 text-sm leading-6 text-[#29251f]/65">{description}</p>{action && <div className="mt-7">{action}</div>}</section></main>;
}

export default function PhotographyPaymentSuccessPage() {
  return <Suspense fallback={<Result icon={<Loader2 className="h-10 w-10 animate-spin text-[#9b654b]" />} title="Verifying your payment" description="Please wait while we confirm your photography payment." />}><PhotographyPaymentResult /></Suspense>;
}
