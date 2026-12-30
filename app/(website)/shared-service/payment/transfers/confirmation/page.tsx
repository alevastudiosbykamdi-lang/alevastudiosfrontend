"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { getSharedServiceBooking } from "@/shared-service-booking-storage";
import { useCustomerSharedServiceBooking } from "@/src/api/features/shared-service";

export default function SharedServiceTransferConfirmationPage() {
  const [bookingRef, setBookingRef] = useState<{
    type: "makeup" | "videography" | "rentals";
    id: string;
  } | null>(null);
  useEffect(() => {
    Promise.resolve().then(() => {
      const saved = getSharedServiceBooking();
      if (saved?.bookingId)
        setBookingRef({ type: saved.serviceType, id: saved.bookingId });
    });
  }, []);
  const booking = useCustomerSharedServiceBooking(
    bookingRef?.type ?? "makeup",
    bookingRef?.id ?? "",
  );
  const pendingApproval = booking.data?.payments.some(
    (payment) =>
      payment.method === "bank_transfer" &&
      payment.paymentStatus === "pending_approval",
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f0e8] px-4 py-12">
      <section className="w-full max-w-xl rounded-2xl border border-[#eadccf] bg-white p-8 text-center shadow-sm sm:p-10">
        {booking.isPending || !bookingRef ? (
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-[#9b654b]" />
        ) : (
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#9b654b]" />
        )}
        <h1 className="mt-5 font-serif text-3xl text-[#29251f]">
          {booking.isPending || !bookingRef
            ? "Checking your transfer"
            : pendingApproval
              ? "Receipt submitted, awaiting approval"
              : "Transfer receipt submitted"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#29251f]/65">
          {booking.isPending || !bookingRef
            ? "Please wait while we check the payment status."
            : "Your transfer is pending admin approval. We’ll update your booking after review."}
        </p>
        {booking.isError && (
          <p className="mt-3 text-sm text-red-700">
            We couldn’t refresh the payment status. Your receipt submission may
            still have succeeded; check your booking or return to the transfer
            page.
          </p>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard/bookings"
            className="rounded-lg bg-[#29251f] px-5 py-3 text-sm text-white"
          >
            View bookings
          </Link>
          <Link
            href="/shared-service/payment/transfers"
            className="rounded-lg border border-[#d8bda9] px-5 py-3 text-sm text-[#29251f]"
          >
            Back to transfer
          </Link>
        </div>
      </section>
    </main>
  );
}
