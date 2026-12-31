
"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, Plus, RotateCcw } from "lucide-react";

import StepIndicator from "./StepIndicator";
import ServiceStep from "./ServiceStep";
import InspirationStep from "./InspirationStep";
import DateTimeStep from "./DateTimeStep";
import SessionDetailsStep from "./SessionDetailsStep";
import MakeupStep from "./MakeupStep";
import ReviewStep from "./ReviewStep";

import {
  BookingDetails,
  initialBookingDetails,
  buildDays,
} from "@/data/booking";

import { useStudioService } from "@/src/api/features/services";
import { useStudioAvailability } from "@/src/api/features/availability";
import { useMakeupServices } from "@/src/api/features/makeup";
import { createStudioBooking } from "@/src/api/features/booking";
import { useQueryClient } from "@tanstack/react-query";

import {
  clearStudioBooking,
  getStudioBooking,
  saveStudioBooking,
} from "@/studio-booking-storage";
import { redeemStudioRewards } from "@/src/api/features/profile";

const formatDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const Booking = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const serviceSlug = searchParams.get("service");
  const urlStep = searchParams.get("step");

  const {
    data: service,
    isLoading,
    isError,
  } = useStudioService(serviceSlug ?? "");

  const { data: makeupServices = [] } = useMakeupServices();

  const [step, setStep] = useState(0);
  const [selectedMoods, setSelectedMoods] = useState<string[]>([]);
  const [selectedMakeup, setSelectedMakeup] = useState<string[]>([]);

  const [selectedPricingOptionId, setSelectedPricingOptionId] = useState("");
  const [selectedPricingPackageId, setSelectedPricingPackageId] = useState("");
  const [selectedPricingAddonIds, setSelectedPricingAddonIds] = useState<
    string[]
  >([]);

  const [paymentAmount, setPaymentAmount] = useState<number | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);

  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(new Date().getMonth());

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const [details, setDetails] = useState<BookingDetails>(initialBookingDetails);

  const [restored, setRestored] = useState(false);
  const [showOngoingPrompt, setShowOngoingPrompt] = useState(false);
  const [activeServiceSlug, setActiveServiceSlug] = useState<string | null>(
    null,
  );

  const [isSubmittingRewards, setIsSubmittingRewards] = useState(false);
  const [rewardOperationId, setRewardOperationId] = useState<string | null>(
    null,
  );

  const today = new Date();

  const from = formatDateKey(new Date(calYear, calMonth, 1));
  const to = formatDateKey(new Date(calYear, calMonth + 1, 0));

  const {
    data: availability,
    isLoading: availabilityLoading,
    isError: availabilityError,
  } = useStudioAvailability(from, to);

  const days = buildDays(calYear, calMonth);

  const monthName = new Date(calYear, calMonth).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const hasMoods = !!service?.moods.length;
  const maxStep = hasMoods ? 5 : 4;

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, [step]);

  const makeupDurationMinutes = makeupServices
    .filter((item) => selectedMakeup.includes(item.id))
    .reduce((total, item) => total + (item.durationMinutes ?? 0), 0);

  const restoreSelections = (
    saved: NonNullable<ReturnType<typeof getStudioBooking>>,
  ) => {
    const restoredDate = saved.selectedDate
      ? new Date(`${saved.selectedDate}T00:00:00`)
      : null;

    setBookingId(saved.bookingId ?? "");
    setSelectedMoods(saved.selectedMoods ?? []);
    setSelectedMakeup(saved.selectedMakeup ?? []);

    setSelectedPricingOptionId(saved.selectedPricingOptionId ?? "");
    setSelectedPricingPackageId(saved.selectedPricingPackageId ?? "");
    setSelectedPricingAddonIds(saved.selectedPricingAddonIds ?? []);

    setPaymentAmount(saved.paymentAmount ?? null);

    setSelectedDate(restoredDate);
    setSelectedTime(saved.selectedTime);
    setDetails(saved.details ?? initialBookingDetails);

    if (restoredDate) {
      setCalYear(restoredDate.getFullYear());
      setCalMonth(restoredDate.getMonth());
    }

    setActiveServiceSlug(saved.serviceSlug);
  };

  useEffect(() => {
    if (!serviceSlug) return;

    const saved = getStudioBooking();

    if (saved?.bookingId) {
      setShowOngoingPrompt(true);
    } else if (saved?.serviceSlug === serviceSlug) {
      const requested = Number(urlStep ?? saved.step);

      restoreSelections(saved);

      setStep(
        Number.isInteger(requested)
          ? Math.max(0, Math.min(requested, saved.step))
          : saved.step,
      );
    } else {
      setActiveServiceSlug(serviceSlug);
      setStep(0);
    }

    setRestored(true);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceSlug]);

  useEffect(() => {
    if (service && step > maxStep) {
      setStep(maxStep);
    }
  }, [service, step, maxStep]);

  useEffect(() => {
    if (!restored || !activeServiceSlug || showOngoingPrompt) return;

    saveStudioBooking({
      serviceSlug: activeServiceSlug,
      bookingId,
      step,
      selectedMoods,
      selectedMakeup,
      selectedPricingOptionId,
      selectedPricingPackageId,
      selectedPricingAddonIds,
      paymentAmount: paymentAmount ?? 0,
      selectedDate: selectedDate ? formatDateKey(selectedDate) : null,
      selectedTime,
      details,
    });
  }, [
    restored,
    activeServiceSlug,
    showOngoingPrompt,
    bookingId,
    step,
    selectedMoods,
    selectedMakeup,
    selectedPricingOptionId,
    selectedPricingPackageId,
    selectedPricingAddonIds,
    paymentAmount,
    selectedDate,
    selectedTime,
    details,
  ]);

  const updateStep = (nextStep: number) => {
    const validStep = Math.max(0, Math.min(nextStep, maxStep));

    setStep(validStep);

    const params = new URLSearchParams(searchParams.toString());
    params.set("step", String(validStep));

    router.replace(`?${params.toString()}`, { scroll: false });
  };

  const handleStartNewBooking = () => {
    clearStudioBooking();

    setBookingId(null);
    setSelectedMoods([]);
    setSelectedMakeup([]);

    setSelectedPricingOptionId("");
    setSelectedPricingPackageId("");
    setSelectedPricingAddonIds([]);

    setPaymentAmount(null);

    setSelectedDate(null);
    setSelectedTime(null);
    setDetails(initialBookingDetails);
    setStep(0);

    setCalYear(today.getFullYear());
    setCalMonth(today.getMonth());

    setActiveServiceSlug(serviceSlug);
    setShowOngoingPrompt(false);
    setRestored(true);

    const params = new URLSearchParams(searchParams.toString());
    params.set("step", "0");

    router.replace(`?${params.toString()}`, { scroll: false });
  };

  const handleContinueExisting = () => {
    const saved = getStudioBooking();

    if (!saved?.bookingId) {
      setShowOngoingPrompt(false);
      setActiveServiceSlug(serviceSlug);
      setStep(0);
      return;
    }

    restoreSelections(saved);
    setStep(saved.step);
    setShowOngoingPrompt(false);

    router.replace(
      `/booking?service=${encodeURIComponent(saved.serviceSlug)}&step=${saved.step}`,
      { scroll: false },
    );
  };

  const toggleMood = (id: string) => {
    setSelectedMoods((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  };

  const toggleMakeup = (id: string) => {
    setSelectedMakeup((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  };

  const handlePricingOptionChange = (id: string) => {
    setSelectedPricingOptionId(id);
    setSelectedPricingPackageId("");
    setSelectedPricingAddonIds([]);
    setPaymentAmount(null);
  };

  const handlePricingPackageChange = (id: string) => {
    setSelectedPricingPackageId(id);
    setSelectedPricingAddonIds([]);
    setPaymentAmount(null);
  };

  const togglePricingAddon = (id: string) => {
    setSelectedPricingAddonIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );

    setPaymentAmount(null);
  };

  const changeMonth = (offset: number) => {
    const next = new Date(calYear, calMonth + offset, 1);

    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
    setSelectedDate(null);
    setSelectedTime(null);
  };

  const updateDetails = (field: keyof BookingDetails, value: string) => {
    setDetails((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const saveCurrentBooking = () => {
    if (!service || !selectedDate || !selectedTime) {
      throw new Error("Please complete your booking details.");
    }

    saveStudioBooking({
      serviceSlug: service.slug,
      bookingId: bookingId ?? null,
      step,
      selectedMoods,
      selectedMakeup,
      selectedPricingOptionId,
      selectedPricingPackageId,
      selectedPricingAddonIds,
      paymentAmount: paymentAmount ?? 0,
      selectedDate: formatDateKey(selectedDate),
      selectedTime,
      details,
    });
  };

  // Normal payment flow remains unchanged.
  // Reward payment submits the booking first, then redeems the selected amount.
  const handleConfirm = async (useRewards = false) => {
    if (!service || !selectedDate || !selectedTime) return;

    saveCurrentBooking();

    if (!useRewards) {
      router.push("/payment-choice");
      return;
    }

    if (!paymentAmount || paymentAmount <= 0) {
      throw new Error("Please select a valid payment amount.");
    }

    if (isSubmittingRewards) return;

    try {
      setIsSubmittingRewards(true);

      let submittedBookingId = bookingId;

      if (!submittedBookingId) {
        const saved = getStudioBooking();

        if (!saved) {
          throw new Error("Your booking details could not be retrieved.");
        }

        const payload = {
          serviceId: service.id,
          pricingOptionId: saved.selectedPricingOptionId,
          pricingPackageId: saved.selectedPricingPackageId,
          pricingAddonIds: saved.selectedPricingAddonIds,
          inspirationIds: [],
          moodIds: saved.selectedMoods,
          makeupServiceIds: saved.selectedMakeup,
          bookingDate: saved.selectedDate,
          bookedStartTime: saved.selectedTime,
          preferredLocation: saved.details.location.trim(),
          // numberOfPeople: Number(saved.details.people) ,
          numberOfPeople: 1,

          email: saved.details.email.trim() || undefined,
          phoneNumber: saved.details.phoneNumber.trim() || undefined,
          specialRequests: saved.details.requests.trim() || null,
          additionalNotes: saved.details.notes.trim() || null,

          // Do not initialize Paystack here.
          // The separate reward redemption request records the payment.
          paymentMethod: "bank_transfer",
        };

        const response = await createStudioBooking(payload as any);

        const result = response as {
          id?: string;
          booking?: { id?: string };
          data?: { booking?: { id?: string } };
        };

        submittedBookingId =
          result.booking?.id ?? result.data?.booking?.id ?? result.id ?? null;

        if (!submittedBookingId) {
          throw new Error("The booking was submitted but no booking ID was returned.");
        }

        setBookingId(submittedBookingId);

        saveStudioBooking({
          ...saved,
          bookingId: submittedBookingId,
        });
      }

      if (!submittedBookingId) {
        throw new Error("Could not retrieve your booking ID.");
      }

      const operationId = rewardOperationId ?? crypto.randomUUID();

      if (!rewardOperationId) {
        setRewardOperationId(operationId);
      }

      const redemption = await redeemStudioRewards(submittedBookingId, {
        amount: paymentAmount,
        operationId,
      });

      queryClient.invalidateQueries({ queryKey: ["referral-overview"] });
      queryClient.invalidateQueries({
        queryKey: ["studio-booking", submittedBookingId],
      });
      queryClient.invalidateQueries({ queryKey: ["studio-bookings"] });

      toast.success(
        `Your reward payment of ${Number(redemption.amount).toLocaleString(
          "en-NG",
          {
            style: "currency",
            currency: "NGN",
          },
        )} has been applied.`,
      );

      router.push("/success");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to apply your rewards. Please try again.",
      );
    } finally {
      setIsSubmittingRewards(false);
    }
  };

  if (showOngoingPrompt) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F0E8] px-5 py-12">
        <div className="w-full max-w-lg border border-[#DED4C7] bg-[#FFFEFC] p-7 shadow-[0_12px_40px_rgba(44,40,37,0.08)] md:p-10">
          <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-full bg-[#EDE3D6] text-[#7B6B52]">
            <CalendarDays size={22} strokeWidth={1.5} />
          </div>

          <p className="mb-3 font-['Outfit'] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B6B52]">
            Existing booking
          </p>

          <h2 className="font-['Fraunces'] text-3xl leading-tight text-[#2C2825] md:text-4xl">
            You have an ongoing booking
          </h2>

          <p className="mt-4 font-['Outfit'] text-sm leading-6 text-[#81776C]">
            You already have a booking in progress. Would you like to continue
            where you left off or start a new booking?
          </p>

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={handleContinueExisting}
              className="flex w-full items-center justify-center gap-2 bg-[#2C2825] px-6 py-4 font-['Outfit'] text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-[#51463A]"
            >
              <RotateCcw size={15} />
              Continue existing booking
            </button>

            <button
              type="button"
              onClick={handleStartNewBooking}
              className="flex w-full items-center justify-center gap-2 border border-[#D9CEBF] bg-transparent px-6 py-4 font-['Outfit'] text-xs font-semibold uppercase tracking-[0.15em] text-[#51463A] transition hover:bg-[#F7F0E8]"
            >
              <Plus size={15} />
              Start a new booking
            </button>
          </div>

          <button
            type="button"
            onClick={() => router.back()}
            className="mt-6 flex w-full items-center justify-center gap-2 font-['Outfit'] text-xs text-[#91877B] transition hover:text-[#2C2825]"
          >
            <ArrowLeft size={14} />
            Go back
          </button>
        </div>
      </div>
    );
  }

  if (!serviceSlug || isLoading || !restored) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F0E8]">
        <p className="font-['Outfit'] text-sm text-[#8A8178]">
          Loading service...
        </p>
      </div>
    );
  }

  if (isError || !service) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F0E8] px-6 text-center">
        <h2 className="font-['Fraunces'] text-3xl text-[#2C2825]">
          Service not found
        </h2>

        <p className="mt-3 font-['Outfit'] text-sm text-[#8A8178]">
          We couldn't find the service you're looking for.
        </p>

        <Link
          href="/services"
          className="mt-8 bg-[#2C2825] px-8 py-3 font-['Outfit'] text-xs uppercase tracking-[0.2em] text-white"
        >
          View all services
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F0E8]">
      <div className="mx-auto max-w-3xl px-6 pb-24 pt-32 md:px-8">
        <div className="mb-10">
          <p className="mb-3 font-['Outfit'] text-xs font-medium uppercase tracking-[0.22em] text-[#7B6B52]">
            Book a Session
          </p>

          <h1 className="font-['Fraunces'] text-4xl font-light italic leading-tight text-[#2C2825] md:text-6xl">
            Let's plan something beautiful
          </h1>
        </div>

        <StepIndicator current={step} hasMood={hasMoods} />

        {step === 0 && (
          <ServiceStep
            service={service}
            selectedPricingOptionId={selectedPricingOptionId}
            selectedPricingPackageId={selectedPricingPackageId}
            selectedPricingAddonIds={selectedPricingAddonIds}
            onPricingOptionChange={handlePricingOptionChange}
            onPricingPackageChange={handlePricingPackageChange}
            onPricingAddonToggle={togglePricingAddon}
            onContinue={() => updateStep(1)}
          />
        )}

        {hasMoods && step === 1 && (
          <InspirationStep
            selectedMoods={selectedMoods}
            onToggle={toggleMood}
            onBack={() => updateStep(0)}
            onContinue={() => updateStep(2)}
            service={service}
          />
        )}

        {step === (hasMoods ? 2 : 1) && (
          <MakeupStep
            selectedMakeup={selectedMakeup}
            onToggle={toggleMakeup}
            onBack={() => updateStep(hasMoods ? 1 : 0)}
            onContinue={() => updateStep(hasMoods ? 3 : 2)}
            onSkip={() => {
              setSelectedMakeup([]);
              updateStep(hasMoods ? 3 : 2);
            }}
          />
        )}

        {step === (hasMoods ? 3 : 2) && (
          <DateTimeStep
            days={days}
            monthName={monthName}
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            unavailableHours={availability?.unavailableHours ?? []}
            unavailableDates={availability?.unavailableDates ?? []}
            makeupDurationMinutes={makeupDurationMinutes}
            isLoading={availabilityLoading}
            isError={availabilityError}
            onSelectDate={(date) => {
              setSelectedDate(date);
              setSelectedTime(null);
            }}
            onSelectTime={setSelectedTime}
            onPreviousMonth={() => changeMonth(-1)}
            onNextMonth={() => changeMonth(1)}
            onBack={() => updateStep(hasMoods ? 2 : 1)}
            onContinue={() => updateStep(hasMoods ? 4 : 3)}
          />
        )}

        {step === (hasMoods ? 4 : 3) && (
          <SessionDetailsStep
            details={details}
            service={service}
            onChange={updateDetails}
            onBack={() => updateStep(hasMoods ? 3 : 2)}
            onContinue={() => updateStep(maxStep)}
          />
        )}

        {step === (hasMoods ? 5 : 4) && (
          <ReviewStep
            service={service}
            makeupServices={makeupServices}
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            selectedMoods={selectedMoods}
            selectedMakeup={selectedMakeup}
            selectedPricingOptionId={selectedPricingOptionId}
            selectedPricingPackageId={selectedPricingPackageId}
            selectedPricingAddonIds={selectedPricingAddonIds}
            details={details}
            paymentAmount={paymentAmount}
            onPaymentAmountChange={setPaymentAmount}
            onBack={() => updateStep(hasMoods ? 4 : 3)}
            onConfirm={handleConfirm}
            isSubmittingRewards={isSubmittingRewards}
          />
        )}
      </div>
    </div>
  );
};

export default Booking;
