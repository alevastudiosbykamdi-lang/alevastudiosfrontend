
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CreditCard, Building2 } from "lucide-react";
import { toast } from "sonner";

import { useStudioService } from "@/src/api/features/services";
import {
  createStudioBooking,
  updateStudioBooking,
} from "@/src/api/features/booking";

import {
  getStudioBooking,
  saveStudioBooking,
} from "@/studio-booking-storage";

const PaymentChoicePage = () => {
  const router = useRouter();

  const [selectedMethod, setSelectedMethod] = useState<
    "bank_transfer" | "paystack" | null
  >(null);

  const [serviceSlug, setServiceSlug] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: service, isLoading: serviceLoading } =
    useStudioService(serviceSlug);

  useEffect(() => {
    const saved = getStudioBooking();

    if (!saved) {
      toast.error("Your booking details could not be found.");
      router.replace("/services");
      return;
    }

    setServiceSlug(saved.serviceSlug);
  }, [router]);

  const handleContinue = async () => {
    if (!selectedMethod || isSubmitting) return;

    const saved = getStudioBooking();

    if (!saved || !service) {
      toast.error("Your booking details could not be found.");
      return;
    }

    if (!saved.selectedDate || !saved.selectedTime) {
      toast.error("Your booking date and time are missing.");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload = {
        serviceId: service.id,

        // Pricing selections.
        pricingOptionId: saved.selectedPricingOptionId,
        pricingPackageId: saved.selectedPricingPackageId,
        pricingAddonIds: saved.selectedPricingAddonIds,

        inspirationIds: [],
        moodIds: saved.selectedMoods,
        makeupServiceIds: saved.selectedMakeup,
        bookingDate: saved.selectedDate,
        bookedStartTime: saved.selectedTime,
        preferredLocation: saved.details.location.trim(),
        numberOfPeople: Number(saved.details.people) || 1,
        email: saved.details.email.trim() || undefined,
        phoneNumber: saved.details.phoneNumber.trim() || undefined,
        specialRequests: saved.details.requests.trim() || null,
        additionalNotes: saved.details.notes.trim() || null,

        paymentMethod: selectedMethod,

        ...(selectedMethod === "paystack"
          ? { paymentAmount: saved.paymentAmount }
          : {}),
      };

      const response = saved.bookingId
        ? await updateStudioBooking(saved.bookingId, payload as any)
        : await createStudioBooking(payload as any);

      const result = response as any;
      const booking = result.booking ?? result.data?.booking ?? result;
      const payment = result.payment ?? result.data?.payment;

      if (booking?.id) {
        saveStudioBooking({
          ...saved,
          bookingId: booking.id,
        });
      }

      if (selectedMethod === "bank_transfer") {
        router.push("/payment-choice/transfer");
        return;
      }

      const authorizationUrl = payment?.authorizationUrl;

      if (!authorizationUrl) {
        throw new Error("Unable to initialize Paystack payment.");
      }

      window.location.href = authorizationUrl;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to submit your booking. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F0E8] px-6 pb-20 pt-32">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={() => router.back()}
          className="mb-10 inline-flex items-center gap-2 font-sans text-xs uppercase tracking-[0.15em] text-[#7B6B52] transition hover:text-[#2C2825]"
        >
          <ArrowLeft size={15} />
          Back to booking
        </button>

        <div className="mb-12">
          <p className="mb-3 font-['Outfit'] text-xs font-medium uppercase tracking-[0.22em] text-[#7B6B52]">
            Almost There
          </p>

          <h1 className="font-['Fraunces'] text-4xl font-light text-[#2C2825] md:text-5xl">
            Choose your payment method
          </h1>

          <p className="mt-4 font-['Outfit'] text-sm leading-relaxed text-[#8A8178]">
            Select how you'd like to complete your booking payment.
          </p>
        </div>

        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedMethod("bank_transfer")}
            className={`flex w-full items-center gap-5 border p-6 text-left transition ${
              selectedMethod === "bank_transfer"
                ? "border-[#7B6B52] bg-[#EDE3D6]"
                : "border-[#DDD4C5] bg-white/50 hover:border-[#9E9180]"
            }`}
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center bg-[#EDE3D6] text-[#7B6B52]">
              <Building2 size={25} strokeWidth={1.5} />
            </div>

            <div className="flex-1">
              <h2 className="font-['Fraunces'] text-xl text-[#2C2825]">
                Bank bank_transfer
              </h2>
              <p className="mt-1 font-['Outfit'] text-sm text-[#8A8178]">
                Pay directly to our bank account and upload your receipt.
              </p>
            </div>

            <div
              className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                selectedMethod === "bank_transfer"
                  ? "border-[#7B6B52]"
                  : "border-[#C9BFB1]"
              }`}
            >
              {selectedMethod === "bank_transfer" && (
                <div className="h-2.5 w-2.5 rounded-full bg-[#7B6B52]" />
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedMethod("paystack")}
            className={`flex w-full items-center gap-5 border p-6 text-left transition ${
              selectedMethod === "paystack"
                ? "border-[#7B6B52] bg-[#EDE3D6]"
                : "border-[#DDD4C5] bg-white/50 hover:border-[#9E9180]"
            }`}
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center bg-[#EDE3D6] text-[#7B6B52]">
              <CreditCard size={25} strokeWidth={1.5} />
            </div>

            <div className="flex-1">
              <h2 className="font-['Fraunces'] text-xl text-[#2C2825]">
                Pay with Paystack
              </h2>
              <p className="mt-1 font-['Outfit'] text-sm text-[#8A8178]">
                Pay securely online using the available payment options.
              </p>
            </div>

            <div
              className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                selectedMethod === "paystack"
                  ? "border-[#7B6B52]"
                  : "border-[#C9BFB1]"
              }`}
            >
              {selectedMethod === "paystack" && (
                <div className="h-2.5 w-2.5 rounded-full bg-[#7B6B52]" />
              )}
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={handleContinue}
          disabled={!selectedMethod || isSubmitting || serviceLoading}
          className="mt-10 flex w-full items-center justify-center gap-3 bg-[#2C2825] px-8 py-5 font-['Outfit'] text-xs font-medium uppercase tracking-[0.2em] text-white transition hover:bg-[#51463B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSubmitting ? "Submitting..." : "Continue"}
          {!isSubmitting && <ArrowRight size={16} />}
        </button>
      </div>
    </div>
  );
};

export default PaymentChoicePage;
