
"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";
import { ExistingBookingPaymentModal } from "@/src/components/shared/modals/ExistingBookingPaymentModal";

type PayNowButtonProps = {
  bookingId: string;
  className?: string;
};

export function PayNowButton({
  bookingId,
  className = "",
}: PayNowButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[white] px-6 py-3.5 text-xs font-semibold text-black cursor-pointer transition  sm:w-auto ${className}`}
      >
        <CreditCard size={15} />
        Complete Payment now
      </button>

      <ExistingBookingPaymentModal
        bookingId={bookingId}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
