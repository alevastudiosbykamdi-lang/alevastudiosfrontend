"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  Upload,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getStudioBookingById,
  initializeExistingStudioBookingPayment,
  submitExistingStudioBookingPayment,
  type StudioBookingPayment,
} from "@/src/api/features/booking";
import { uploadToCloudinary } from "@/utils/uploadToCloudinary";

type ExistingBookingPaymentModalProps = {
  bookingId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type PaymentMethod = "paystack" | "transfer";
type ModalStep = "choose" | "transfer" | "submitted" | "checkout";

const BANK_DETAILS = {
  bankName: "ADD BANK NAME",
  accountName: "ADD ACCOUNT NAME",
  accountNumber: "ADD ACCOUNT NUMBER",
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);

const isActivePayment = (payment: StudioBookingPayment) =>
  payment.paymentStatus === "pending" ||
  payment.paymentStatus === "initializing";

export function ExistingBookingPaymentModal({
  bookingId,
  open,
  onOpenChange,
}: ExistingBookingPaymentModalProps) {
  const [step, setStep] = useState<ModalStep>("choose");
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [isStartingPayment, setIsStartingPayment] = useState(false);
  const [isSubmittingReceipt, setIsSubmittingReceipt] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [amountChoice, setAmountChoice] = useState<"deposit" | "full">(
    "deposit",
  );

  const {
    data: booking,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["studio-booking-payment", bookingId],
    queryFn: () => getStudioBookingById(bookingId),
    enabled: open && Boolean(bookingId),
    staleTime: 0,
    refetchOnMount: "always",
  });

  // Always use the balance fetched from the backend.
  const outstanding = booking?.financialSummary?.totalOutstanding;

  const hasValidOutstanding =
    typeof outstanding === "number" &&
    Number.isFinite(outstanding) &&
    outstanding >= 0;

  const payments = booking?.payments ?? [];

  // Only used to label the payment status; it never blocks a new payment.
  const activePayment = useMemo(
    () => payments.find(isActivePayment) ?? null,
    [payments],
  );

  const isFullyPaid = hasValidOutstanding && outstanding === 0;

  // Deposit logic, all from the backend's financial summary.
  const summary = booking?.financialSummary as
    | {
        initialDepositRequired?: number;
        totalPaidApproved?: number;
      }
    | undefined;

  const paidToDate = Number(summary?.totalPaidApproved ?? 0);
  const depositRequired = Number(summary?.initialDepositRequired ?? 0);

  // What is still owed on the deposit (never more than the outstanding balance).
  const depositRemaining = hasValidOutstanding
    ? Math.max(0, Math.min(depositRequired - paidToDate, outstanding))
    : 0;

  // Offer a choice only when the deposit is not yet covered and is smaller
  // than the full balance.
  const canChooseDeposit =
    hasValidOutstanding && depositRemaining > 0 && depositRemaining < outstanding;

  const payAmount = !hasValidOutstanding
    ? 0
    : canChooseDeposit && amountChoice === "deposit"
      ? depositRemaining
      : outstanding;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setStep("choose");
      setMethod(null);
      setReceipt(null);
      setErrorMessage("");
      setAmountChoice("deposit");
    }

    onOpenChange(nextOpen);
  };

  const handleStartPayment = async () => {
    if (
      !hasValidOutstanding ||
      !method ||
      isStartingPayment ||
      outstanding <= 0
    ) {
      return;
    }

    let checkoutWindow: Window | null = null;

    try {
      setIsStartingPayment(true);
      setErrorMessage("");

      if (method === "paystack") {
        checkoutWindow = window.open("about:blank", "_blank");

        if (!checkoutWindow) {
          throw new Error(
            "Please allow pop-ups to continue to secure Paystack checkout.",
          );
        }

        checkoutWindow.document.write(
          "Preparing your secure Paystack checkout...",
        );

        const response = await initializeExistingStudioBookingPayment(
          bookingId,
          payAmount,
        );

        if (!response?.authorizationUrl) {
          throw new Error("Paystack checkout could not be started.");
        }

        checkoutWindow.location.href = response.authorizationUrl;
        setStep("checkout");
        return;
      }

      // Bank transfer: move to receipt instructions.
      // The actual payment record is created when the receipt is submitted.
      setStep("transfer");
    } catch (error) {
      checkoutWindow?.close();

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to start this payment. Please try again.",
      );
    } finally {
      setIsStartingPayment(false);
    }
  };

  const handleSubmitReceipt = async () => {
    if (
      !receipt ||
      isSubmittingReceipt ||
      !hasValidOutstanding ||
      outstanding <= 0
    ) {
      return;
    }

    try {
      setIsSubmittingReceipt(true);
      setErrorMessage("");

      const { secureUrl, publicId } = await uploadToCloudinary(receipt);

      await submitExistingStudioBookingPayment(bookingId, {
        amount: payAmount,
        receiptUrl: secureUrl,
        receiptPublicId: publicId,
      });

      await refetch();
      setStep("submitted");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to submit your receipt. Please try again.",
      );
    } finally {
      setIsSubmittingReceipt(false);
    }
  };

  const handleReceiptFile = (file?: File) => {
    if (!file) return;

    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      setErrorMessage("Choose an image or PDF receipt.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("Your receipt must be 10 MB or smaller.");
      return;
    }

    setErrorMessage("");
    setReceipt(file);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto rounded-lg border-[#DDD4C5] bg-[#F7F0E8] p-6 text-[#2C2825] sm:p-8">
        <DialogHeader className="pr-8">
          <p className="font-['Outfit'] text-[10px] font-medium uppercase tracking-[0.2em] text-[#7B6B52]">
            Aleva Studio · Booking payment
          </p>

          <DialogTitle className="font-['Fraunces'] text-3xl font-light text-[#2C2825]">
            {step === "transfer"
              ? "Bank transfer"
              : step === "submitted"
                ? "Receipt received"
                : step === "checkout"
                  ? "Paystack checkout opened"
                  : "Complete your payment"}
          </DialogTitle>

          <DialogDescription className="font-['Outfit'] text-sm leading-6 text-[#6F655B]">
            {step === "transfer"
              ? "Transfer the amount below and upload your receipt for review."
              : step === "submitted"
                ? "Your receipt has been submitted and is awaiting review."
                : step === "checkout"
                  ? "Finish your secure payment in the new checkout tab."
                  : "Choose how much and how you would like to pay."}
          </DialogDescription>
        </DialogHeader>

        {isLoading && (
          <div
            role="status"
            className="flex items-center justify-center gap-3 py-12 font-['Outfit'] text-sm text-[#7B6B52]"
          >
            <Loader2 size={18} className="animate-spin" />
            Loading booking and payment details…
          </div>
        )}

        {!isLoading && (isError || !booking) && (
          <div className="py-6">
            <p role="alert" className="font-['Outfit'] text-sm text-[#9B4D43]">
              {error instanceof Error
                ? error.message
                : "We couldn't load this booking."}
            </p>

            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-4 font-['Outfit'] text-sm text-[#7B6B52] underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && booking && (
          <div className="space-y-6">
            <div className="border border-[#DDD4C5] bg-white/60 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-['Outfit'] text-[10px] uppercase tracking-[0.16em] text-[#8A8178]">
                    Booking
                  </p>

                  <p className="mt-1 font-['Fraunces'] text-lg">
                    {booking.bookingReference || booking.id}
                  </p>

                  <p className="mt-1 font-['Outfit'] text-xs text-[#6F655B]">
                    {booking.service?.name ?? "Studio booking"}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-['Outfit'] text-[10px] uppercase tracking-[0.16em] text-[#8A8178]">
                    Outstanding
                  </p>

                  <p className="mt-1 font-['Fraunces'] text-2xl text-[#7B6B52]">
                    {hasValidOutstanding
                      ? formatCurrency(outstanding)
                      : "Unavailable"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex justify-between border-t border-[#DDD4C5] pt-3 font-['Outfit'] text-xs">
                <span className="text-[#6F655B]">Paid to date</span>
                <span>
                  {formatCurrency(
                    Number(booking.financialSummary?.totalPaidApproved ?? 0),
                  )}
                </span>
              </div>

              <div className="mt-2 flex justify-between font-['Outfit'] text-xs">
                <span className="text-[#6F655B]">Payment status</span>
                <span className="capitalize">
                  {activePayment?.paymentStatus ??
                    booking.payment?.paymentStatus ??
                    "unpaid"}
                </span>
              </div>
            </div>

            {!hasValidOutstanding && (
              <p
                role="alert"
                className="font-['Outfit'] text-sm text-[#9B4D43]"
              >
                We couldn't retrieve a valid outstanding balance. Please refresh
                the booking before making a payment.
              </p>
            )}

            {isFullyPaid && (
              <div
                role="status"
                className="flex items-center gap-3 border border-[#CBD8C4] bg-[#F0F4ED] p-4 font-['Outfit'] text-sm text-[#526B49]"
              >
                <CheckCircle2 size={19} />
                This booking has been fully paid.
              </div>
            )}

            {step === "choose" &&
              hasValidOutstanding &&
              outstanding > 0 && (
                <>
                  {canChooseDeposit && (
                    <div className="space-y-2">
                      <p className="font-['Outfit'] text-[10px] font-medium uppercase tracking-[0.16em] text-[#8A8178]">
                        How much would you like to pay?
                      </p>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {(
                          [
                            ["deposit", "Pay deposit", depositRemaining],
                            ["full", "Pay full balance", outstanding],
                          ] as const
                        ).map(([value, title, amount]) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setAmountChoice(value)}
                            aria-pressed={amountChoice === value}
                            className={`border p-4 text-left transition ${
                              amountChoice === value
                                ? "border-[#7B6B52] bg-[#EDE3D6]"
                                : "border-[#DDD4C5] bg-white/50 hover:border-[#9E9180]"
                            }`}
                          >
                            <span className="block font-['Outfit'] text-xs text-[#6F655B]">
                              {title}
                            </span>
                            <span className="mt-1 block font-['Fraunces'] text-xl">
                              {formatCurrency(amount)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        [
                          "paystack",
                          "Paystack",
                          "Secure online payment",
                          CreditCard,
                        ],
                        [
                          "transfer",
                          "Bank transfer",
                          "Upload your transfer receipt",
                          Building2,
                        ],
                      ] as const
                    ).map(([value, title, detail, Icon]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setMethod(value);
                          setErrorMessage("");
                        }}
                        aria-pressed={method === value}
                        className={`flex items-start gap-3 border p-4 text-left transition ${
                          method === value
                            ? "border-[#7B6B52] bg-[#EDE3D6]"
                            : "border-[#DDD4C5] bg-white/50 hover:border-[#9E9180]"
                        }`}
                      >
                        <Icon
                          size={19}
                          className="mt-0.5 shrink-0 text-[#7B6B52]"
                        />

                        <span>
                          <span className="block font-['Fraunces'] text-lg">
                            {title}
                          </span>
                          <span className="mt-1 block font-['Outfit'] text-xs text-[#6F655B]">
                            {detail}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>

                  {errorMessage && (
                    <p
                      role="alert"
                      className="font-['Outfit'] text-sm text-[#9B4D43]"
                    >
                      {errorMessage}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleStartPayment()}
                    disabled={!method || isStartingPayment}
                    className="flex w-full items-center justify-center gap-2 bg-[#2C2825] px-6 py-4 font-['Outfit'] text-xs font-medium uppercase tracking-[0.16em] text-white transition hover:bg-[#51463B] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isStartingPayment && (
                      <Loader2 size={15} className="animate-spin" />
                    )}
                    {isStartingPayment
                      ? "Preparing payment…"
                      : `Continue · ${formatCurrency(payAmount)}`}
                  </button>
                </>
              )}

            {step === "transfer" && (
              <>
                <div className="space-y-3 border border-[#DDD4C5] bg-white/60 p-4 font-['Outfit'] text-sm">
                  {Object.entries(BANK_DETAILS).map(([label, value]) => (
                    <div
                      key={label}
                      className="flex justify-between gap-4 border-b border-[#EEE5DA] pb-2 last:border-0 last:pb-0"
                    >
                      <span className="capitalize text-[#6F655B]">
                        {label.replace(/([A-Z])/g, " $1")}
                      </span>
                      <span className="text-right font-medium">{value}</span>
                    </div>
                  ))}

                  {payAmount > 0 && (
                    <div className="flex justify-between gap-4 pt-1 font-semibold">
                      <span>Amount to transfer</span>
                      <span>{formatCurrency(payAmount)}</span>
                    </div>
                  )}
                </div>

                <label className="flex cursor-pointer items-center gap-3 border border-dashed border-[#B9AA97] bg-white/40 p-4 font-['Outfit'] text-sm text-[#6F655B] hover:bg-white/70">
                  <Upload size={18} className="shrink-0 text-[#7B6B52]" />

                  <span className="min-w-0 flex-1 truncate">
                    {receipt?.name ?? "Choose receipt image or PDF (max 10 MB)"}
                  </span>

                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="sr-only"
                    onChange={(event) =>
                      handleReceiptFile(event.target.files?.[0])
                    }
                  />
                </label>

                {errorMessage && (
                  <p
                    role="alert"
                    className="font-['Outfit'] text-sm text-[#9B4D43]"
                  >
                    {errorMessage}
                  </p>
                )}

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("choose");
                      setMethod(null);
                      setErrorMessage("");
                    }}
                    className="flex-1 border border-[#CFC3B4] px-5 py-3.5 font-['Outfit'] text-xs uppercase tracking-[0.12em] text-[#51463B]"
                  >
                    Back
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSubmitReceipt()}
                    disabled={!receipt || isSubmittingReceipt}
                    className="flex flex-1 items-center justify-center gap-2 bg-[#2C2825] px-5 py-3.5 font-['Outfit'] text-xs uppercase tracking-[0.12em] text-white disabled:opacity-40"
                  >
                    {isSubmittingReceipt && (
                      <Loader2 size={15} className="animate-spin" />
                    )}
                    {isSubmittingReceipt
                      ? "Sending receipt…"
                      : "Submit receipt"}
                  </button>
                </div>
              </>
            )}

            {step === "submitted" && (
              <div
                role="status"
                className="flex items-start gap-3 border border-[#CBD8C4] bg-[#F0F4ED] p-4 font-['Outfit'] text-sm leading-6 text-[#526B49]"
              >
                <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                Receipt submitted. The payment will remain pending until it has
                been reviewed.
              </div>
            )}

            {step === "checkout" && (
              <div className="space-y-4 font-['Outfit'] text-sm leading-6 text-[#6F655B]">
                <p>
                  Your secure Paystack checkout is open in another tab. Once
                  payment is complete, return to this page.
                </p>

                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="w-full border border-[#CFC3B4] px-5 py-3.5 font-['Outfit'] text-xs uppercase tracking-[0.12em] text-[#51463B]"
                >
                  Refresh payment information
                </button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}