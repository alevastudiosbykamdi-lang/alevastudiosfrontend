"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, CheckCircle2, FileText, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import {
  getSharedServiceBooking,
  type SharedServiceBookingState,
} from "@/shared-service-booking-storage";
import {
  useCustomerSharedServiceBooking,
  useSubmitSharedServiceBankTransfer,
} from "@/src/api/features/shared-service";
import { uploadToCloudinary } from "@/utils/uploadToCloudinary";
import { formatCurrency, formatTime } from "@/utils/blogUtils";


export default function SharedServiceTransfersPage() {
  const router = useRouter();
  const [booking, setBooking] = useState<SharedServiceBookingState | null>(null);
  const [ready, setReady] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState("");
  const [receiptPublicId, setReceiptPublicId] = useState("");
  const [receiptName, setReceiptName] = useState("");
  const [receiptPreview, setReceiptPreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const submitTransfer = useSubmitSharedServiceBankTransfer();
  const bookingQuery = useCustomerSharedServiceBooking(
    booking?.serviceType ?? "makeup",
    booking?.bookingId ?? "",
  );

  useEffect(() => {
    Promise.resolve().then(() => {
      setBooking(getSharedServiceBooking());
      setReady(true);
    });
  }, []);

  useEffect(() => () => {
    if (receiptPreview.startsWith("blob:")) URL.revokeObjectURL(receiptPreview);
  }, [receiptPreview]);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      toast.error("Please select an image or PDF receipt.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Receipt must be 10MB or less.");
      return;
    }

    setReceiptPreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : "");
    setReceiptName(file.name);
    setReceiptUrl("");
    setReceiptPublicId("");
    setUploading(true);
    try {
      const uploaded = await uploadToCloudinary(file);
      setReceiptUrl(uploaded.secureUrl);
      setReceiptPublicId(uploaded.publicId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to upload your receipt.");
      setReceiptName("");
      setReceiptPreview("");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!booking?.bookingId || !receiptUrl || !receiptPublicId || submitTransfer.isPending) return;
    try {
      await submitTransfer.mutateAsync({
        type: booking.serviceType,
        bookingId: booking.bookingId,
        payload: {
          receiptUrl,
          receiptPublicId,
          ...(amountDue > 0 ? { amount: amountDue } : {}),
        },
      });
      router.push("/shared-service/payment/transfers/confirmation");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to submit your receipt. Please try again.");
    }
  };

  if (!ready) return <main className="flex min-h-screen items-center justify-center bg-[#f7f0e8]"><Loader2 className="h-6 w-6 animate-spin text-[#9b654b]" /></main>;

  if (!booking?.bookingId) return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f0e8] px-4">
      <section className="max-w-md text-center">
        <h1 className="font-serif text-3xl text-[#29251f]">No booking found</h1>
        <p className="mt-3 text-sm leading-6 text-[#29251f]/65">We couldn&apos;t find a booking to pay for. Choose a service to start a new booking.</p>
        <Link href="/services" className="mt-8 inline-flex rounded-lg bg-[#29251f] px-6 py-3 text-sm font-medium text-white hover:bg-[#9b654b]">Back to services</Link>
      </section>
    </main>
  );

  const apiBooking = bookingQuery.data;
  const amountDue = apiBooking?.financialSummary.totalOutstanding ?? 0;
  const serviceName = apiBooking?.service.name ?? booking.serviceSlug.replaceAll("-", " ");
  const alreadyPaid = amountDue <= 0 && Boolean(apiBooking);
  const pendingTransfer = apiBooking?.payments.some(
    (payment) => payment.method === "bank_transfer" && payment.paymentStatus === "pending_approval",
  ) ?? false;

  return (
    <main className="min-h-screen bg-[#f7f0e8] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/shared-service/payment" className="inline-flex items-center gap-2 text-sm text-[#29251f]/65 hover:text-[#9b654b]"><ArrowLeft size={16} /> Back to payment options</Link>
        {pendingTransfer || alreadyPaid ? (
          <section className="mx-auto mt-20 max-w-xl rounded-2xl border border-[#eadccf] bg-white p-8 text-center shadow-sm">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#9b654b]" />
            <h1 className="mt-5 font-serif text-3xl text-[#29251f]">{alreadyPaid ? "Payment confirmed" : "Receipt submitted, awaiting approval"}</h1>
            <p className="mt-3 text-sm leading-6 text-[#29251f]/65">{alreadyPaid ? "Your outstanding balance is settled." : "We&apos;ll review your transfer and update your booking. Your transfer is pending admin approval."}</p>
            <Link href="/dashboard/bookings" className="mt-7 inline-flex rounded-lg bg-[#29251f] px-6 py-3 text-sm font-medium text-white hover:bg-[#9b654b]">View bookings</Link>
          </section>
        ) : (
          <>
            <header className="mt-8 border-b border-[#e6d9cc] pb-7">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9b654b]">ALEVA / SHARED SERVICES</p>
              <h1 className="mt-3 font-serif text-4xl text-[#29251f]">Bank transfer</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#29251f]/65">Make your transfer, then upload the receipt so our team can review it.</p>
            </header>

            {bookingQuery.isPending ? <div className="mt-8 flex items-center gap-2 text-sm text-[#29251f]/65"><Loader2 className="h-4 w-4 animate-spin" /> Loading booking and payment details…</div> : bookingQuery.isError ? <p className="mt-8 text-sm text-red-700">{bookingQuery.error instanceof Error ? bookingQuery.error.message : "Unable to load booking details."}</p> : <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
              <section className="rounded-2xl border border-[#eadccf] bg-white p-6">
                <h2 className="font-serif text-2xl text-[#29251f]">Booking summary</h2>
                <dl className="mt-5 space-y-4 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-[#29251f]/60">Service</dt><dd className="capitalize text-right font-medium text-[#29251f]">{serviceName}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#29251f]/60">Date</dt><dd className="text-right font-medium text-[#29251f]">{new Date(`${apiBooking?.bookingDate ?? booking.selectedDate}T00:00:00`).toLocaleDateString("en-NG", { dateStyle: "medium" })}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#29251f]/60">Time</dt><dd className="text-right font-medium text-[#29251f]">{apiBooking?.startTime ? formatTime(apiBooking.startTime) : booking.selectedTime ? formatTime(booking.selectedTime) : "—"}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#29251f]/60">Booking reference</dt><dd className="text-right font-medium text-[#29251f]">{apiBooking?.bookingReference ?? booking.bookingId}</dd></div>
                  <div className="border-t border-[#eee5dc] pt-4 flex justify-between gap-3"><dt className="font-medium text-[#29251f]">Amount due</dt><dd className="font-semibold text-[#9b654b]">{formatCurrency(amountDue)}</dd></div>
                </dl>
              </section>

              <div className="space-y-6">
                <section className="rounded-2xl border border-[#eadccf] bg-white p-6">
                  <h2 className="font-serif text-2xl text-[#29251f]">Bank account details</h2>
                  <div className="mt-4 rounded-xl bg-[#f7f0e8] p-4 text-sm leading-6 text-[#29251f]/75">
                    <p>Bank account details are not configured yet. Please contact Aleva before making a transfer.</p>
                  </div>
                </section>

                <section className="rounded-2xl border border-[#eadccf] bg-white p-6">
                  <h2 className="font-serif text-2xl text-[#29251f]">Upload transfer receipt</h2>
                  <p className="mt-2 text-sm text-[#29251f]/60">Image or PDF, up to 10 MB.</p>
                  <label className="mt-5 flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-[#d8bda9] bg-[#fcfaf7] p-4 hover:border-[#9b654b]">
                    {receiptPreview ? <Image src={receiptPreview} alt="Receipt preview" width={64} height={64} unoptimized className="h-16 w-16 rounded-lg object-cover" /> : receiptName ? <FileText className="h-9 w-9 text-[#9b654b]" /> : <Upload className="h-9 w-9 text-[#9b654b]" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[#29251f]">{uploading ? "Uploading receipt…" : receiptName || "Choose a receipt"}</span>
                      <span className="mt-1 block text-xs text-[#29251f]/55">{receiptUrl ? "Uploaded — choose another file to replace it" : "Select an image or PDF"}</span>
                    </span>
                    <input type="file" accept="image/*,application/pdf" onChange={handleFile} disabled={uploading || submitTransfer.isPending} className="sr-only" />
                  </label>
                  <button type="button" onClick={handleSubmit} disabled={!receiptUrl || uploading || submitTransfer.isPending || amountDue <= 0 || bookingQuery.isPending} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#29251f] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#9b654b] disabled:cursor-not-allowed disabled:opacity-50">
                    {submitTransfer.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting receipt…</> : "Submit receipt"}
                  </button>
                </section>
              </div>
            </div>}
          </>
        )}
      </div>
    </main>
  );
}
