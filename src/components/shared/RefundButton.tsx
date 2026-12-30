"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  RefundStatus,
  RefundBookingType,
  useBookingRefunds,
  useRequestRefund,
} from "@/src/api/features/refund";

const SHARED_SERVICE_PERCENTAGE = 20;

const STATUS_LABEL: Record<Exclude<RefundStatus, "rejected">, string> = {
  pending: "Refund requested",
  approved: "Refund approved",
  processing: "Refund processing",
  failed: "Refund delayed",
  paid: "Refunded",
};

const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(value);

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
    "We couldn't send your refund request."
  );
};

type Props = {
  type: RefundBookingType;
  bookingId: string;
  bookingStatus?: string;
  bookingDate?: string;
  bookingTotal?: number | string;
  amountPaid?: number | string;
  percentage?: number;
  className?: string;
};

export default function RefundButton({
  type,
  bookingId,
  bookingStatus,
  bookingDate,
  bookingTotal,
  amountPaid,
  percentage = type === "studio" ? undefined : SHARED_SERVICE_PERCENTAGE,
  className = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  const refunds = useBookingRefunds(type, bookingId);
  const request = useRequestRefund(type, bookingId);

  if (refunds.isLoading) return null;

  const current = refunds.data?.find((item) => item.status !== "rejected");

  if (current && current.status !== "rejected") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-[#d8ad91]/30 bg-[#f7f0e8] px-4 py-2 text-xs font-medium text-[#9b654b]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#9b654b]" />
        {STATUS_LABEL[current.status]}
      </span>
    );
  }

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
  }).format(new Date());

  if (
    (bookingStatus &&
      !["pending_review", "in_progress"].includes(bookingStatus)) ||
    (bookingDate && bookingDate.slice(0, 10) < today)
  ) {
    return null;
  }

  const estimate =
    percentage && bookingTotal !== undefined && amountPaid !== undefined
      ? Math.min(
          (Number(bookingTotal) * percentage) / 100,
          Number(amountPaid),
        )
      : null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const value = reason.trim();

    if (value) {
      request.mutate(value, {
        onSuccess: () => setOpen(false),
      });
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className={`rounded-full border-[#d8ad91] bg-[#fffaf3] px-5 text-[#9b654b] transition-all hover:border-[#9b654b] hover:bg-[#f7f0e8] ${className}`}
        onClick={() => {
          request.reset();
          setOpen(true);
        }}
      >
        Request refund
        <ArrowRight className="ml-2 h-3.5 w-3.5" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[420px] gap-0 overflow-hidden rounded-2xl border-[#e8ddd0] bg-[#fffaf3] p-0 text-[#2c2825] shadow-xl">
          <div className="px-6 pb-5 pt-6">
            <DialogHeader className="space-y-1.5 text-left">
              <DialogTitle className="font-serif text-2xl font-normal tracking-tight">
                Request a refund
              </DialogTitle>

              <DialogDescription className="text-xs leading-5 text-[#2c2825]/60">
                Tell us why you’d like to cancel your booking. Our team will
                review your request.
              </DialogDescription>
            </DialogHeader>

            {estimate !== null && (
              <div className="mt-5 flex items-center justify-between rounded-xl border border-[#e8ddd0] bg-[#f7f0e8] px-4 py-3">
                <div>
                  <p className="text-[10px] text-[#2c2825]/50">
                    Estimated refund
                  </p>
                  <p className="mt-1 font-serif text-xl text-[#9b654b]">
                    {formatPrice(estimate)}
                  </p>
                </div>

                <span className="rounded-full bg-white/70 px-2.5 py-1 text-[9px] text-[#9b654b]">
                  Subject to review
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="refund-reason"
                  className="text-xs font-medium"
                >
                  Reason for refund
                  <span className="ml-1 text-[#9b654b]">*</span>
                </label>

                <Textarea
                  id="refund-reason"
                  required
                  maxLength={5000}
                  rows={4}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Please share a few details..."
                  className="min-h-[110px] resize-none rounded-xl border-[#e3d6c7] bg-white/70 text-xs leading-6 placeholder:text-[#2c2825]/30 focus-visible:border-[#9b654b] focus-visible:ring-[#9b654b]/15"
                />

                <div className="flex justify-between text-[10px] text-[#2c2825]/35">
                  <span>Help us understand your request.</span>
                  <span>{reason.length}/5000</span>
                </div>
              </div>

              {request.error && (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {errorMessage(request.error)}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  className="h-10 flex-1 rounded-full border-[#e3d6c7] bg-transparent text-xs text-[#2c2825]/65 hover:bg-[#f7f0e8]"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={request.isPending || !reason.trim()}
                  className="h-10 flex-1 rounded-full bg-[#2c2825] text-xs text-[#fffaf3] hover:bg-[#9b654b] disabled:opacity-50"
                >
                  {request.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting
                    </>
                  ) : (
                    <>
                      Submit request
                      <ArrowRight className="ml-2 h-3.5 w-3.5" />
                    </>
                  )}
                </Button>
              </div>

              <p className="text-center text-[10px] text-[#2c2825]/40">
                Refund requests are subject to review and approval.
              </p>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}