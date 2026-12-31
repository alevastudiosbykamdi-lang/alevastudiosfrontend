"use client";

import { ReactNode, useEffect, useState } from "react";
import Image from "next/image";

import { BookingDetails } from "@/data/booking";
import { formatPrice } from "@/lib/utils";
import {
  StudioService,
  useStudioService,
} from "@/src/api/features/services";
import { MakeupService } from "@/src/api/features/makeup";
import { useAuth } from "@/src/providers/query-provider";
import LoginModal from "@/src/components/shared/modals/LoginModal";
import {
  usePhotographyDepositPercentage,
} from "@/src/api/features/booking";
import { useReferralOverview } from "@/src/api/features/profile";
import { Gift } from "lucide-react";
type PaymentOption = "deposit" | "custom" | "full";

type ReviewStepProps = {
  service: StudioService;
  makeupServices: MakeupService[];
  selectedDate: Date | null;
  selectedTime: string | null;
  selectedMoods: string[];
  selectedMakeup: string[];
  selectedPricingOptionId: string;
  selectedPricingPackageId: string;
  selectedPricingAddonIds: string[];
  details: BookingDetails;
  paymentAmount: number | null;
  onPaymentAmountChange: (amount: number) => void;
  onBack: () => void;
  onConfirm: (useRewards?: boolean) => Promise<void> | void;
  isSubmittingRewards?: boolean;
};

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9B654B]";

const formatDuration = (minutes?: number | null) => {
  if (!minutes) return "To be confirmed";
  if (minutes < 60) return `${minutes} minutes`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return rest
    ? `${hours} hr ${rest} min`
    : `${hours} ${hours === 1 ? "hour" : "hours"}`;
};

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="border border-[#DDD4C5] bg-[#FBF7F2]">
    <h3 className="border-b border-[#DDD4C5] px-5 py-4 font-['Fraunces'] text-lg text-[#2C2825] sm:px-6">
      {title}
    </h3>
    <div className="p-5 sm:p-6">{children}</div>
  </section>
);

const Field = ({
  label,
  value,
  wide = false,
}: {
  label: string;
  value: ReactNode;
  wide?: boolean;
}) => (
  <div className={wide ? "sm:col-span-2" : ""}>
    <dt className="font-['Outfit'] text-xs text-[#7D7265]">{label}</dt>
    <dd className="mt-1 whitespace-pre-line break-words font-['Outfit'] text-sm leading-relaxed text-[#2C2825]">
      {value}
    </dd>
  </div>
);

const PriceLine = ({
  label,
  note,
  amount,
}: {
  label: string;
  note?: string | null;
  amount: string;
}) => (
  <li className="flex items-start justify-between gap-6 py-3">
    <div>
      <p className="font-['Outfit'] text-sm text-[#2C2825]">{label}</p>
      {note && (
        <p className="mt-0.5 font-['Outfit'] text-xs leading-5 text-[#7D7265]">
          {note}
        </p>
      )}
    </div>
    <span className="shrink-0 font-['Outfit'] text-sm tabular-nums text-[#2C2825]">
      {amount}
    </span>
  </li>
);

const ReviewStep = ({
  service,
  makeupServices,
  selectedDate,
  selectedTime,
  selectedMoods,
  selectedMakeup,
  selectedPricingOptionId,
  selectedPricingPackageId,
  selectedPricingAddonIds,
  details,
  paymentAmount,
  onPaymentAmountChange,
  onBack,
  onConfirm,
  isSubmittingRewards = false,
}: ReviewStepProps) => {
  const { isAuthenticated: authenticated } = useAuth();

  const [loginOpen, setLoginOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [useRewards, setUseRewards] = useState(false);

  const [paymentOption, setPaymentOption] =
    useState<PaymentOption>("deposit");

  const moodIds = selectedMoods ?? [];
  const makeupIds = selectedMakeup ?? [];
  const addonIds = selectedPricingAddonIds ?? [];

  const {
    data: pricingService,
    isLoading: pricingLoading,
    isError: pricingError,
  } = useStudioService(service.slug);

  const {
    data: depositSetting,
    isLoading: depositLoading,
    isError: depositError,
  } = usePhotographyDepositPercentage();

  const {
    data: referralOverview,
    isLoading: rewardsLoading,
    isError: rewardsError,
  } = useReferralOverview();

  const availableRewardBalance = Number(
    referralOverview?.availableRewardBalance ?? 0,
  );

  const selectedPricingOption = pricingService?.pricingOptions?.find(
    (option) => option.id === selectedPricingOptionId,
  );

  const selectedPackage = selectedPricingOption?.packages?.find(
    (pkg) => pkg.id === selectedPricingPackageId,
  );

  const availableAddons = [
    ...(pricingService?.addons ?? []),
    ...(pricingService?.pricingAddons ?? []),
    ...(selectedPricingOption?.addons ?? []),
    ...(selectedPackage?.addons ?? []),
  ].filter(
    (addon, index, self) =>
      self.findIndex((item) => item.id === addon.id) === index,
  );

  const selectedAddons = availableAddons.filter((addon) =>
    addonIds.includes(addon.id),
  );

  const selectedMoodItems = (service.moods ?? []).filter((mood) =>
    moodIds.includes(mood.id),
  );

  const selectedMakeupServices = (makeupServices ?? []).filter((item) =>
    makeupIds.includes(item.id),
  );

  const inclusions = [...(selectedPackage?.inclusions ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );

  const packagePrice = selectedPackage?.price ?? 0;

  const addonsTotal = selectedAddons.reduce(
    (total, addon) => total + addon.price,
    0,
  );

  const makeupTotal = selectedMakeupServices.reduce(
    (total, item) => total + (item.startingPrice ?? 0),
    0,
  );

  const total = packagePrice + addonsTotal + makeupTotal;

  const hasUnpricedMakeup = selectedMakeupServices.some(
    (item) => item.startingPrice === null,
  );

  const depositPercentage = depositSetting?.value;

  const hasValidDepositPercentage =
    typeof depositPercentage === "number" &&
    Number.isFinite(depositPercentage) &&
    depositPercentage > 0 &&
    depositPercentage <= 100;

  const minimumDeposit =
    hasValidDepositPercentage && !hasUnpricedMakeup
      ? Math.round(((total * depositPercentage) / 100) * 100) / 100
      : null;

  const hasUnresolvedPricing =
    !pricingLoading && (!selectedPricingOption || !selectedPackage);

  // Selected makeup can arrive after the package, which changes the total.
  const makeupReady = selectedMakeupServices.length >= makeupIds.length;

  // Keep the highlighted option and the actual payment amount in step.
  useEffect(() => {
    if (minimumDeposit === null || total <= 0 || !makeupReady) return;

    // Never overwrite what the user is typing.
    if (paymentOption === "custom") return;

    if (
      paymentAmount === null ||
      paymentAmount < minimumDeposit ||
      paymentAmount > total
    ) {
      setPaymentOption("deposit");
      onPaymentAmountChange(minimumDeposit);
    } else if (paymentAmount === total) {
      setPaymentOption("full");
    } else if (paymentAmount > minimumDeposit) {
      setPaymentOption("custom");
    } else {
      setPaymentOption("deposit");
    }
  }, [
    paymentAmount,
    paymentOption,
    minimumDeposit,
    total,
    makeupReady,
    onPaymentAmountChange,
  ]);

  const hasValidPaymentAmount =
    minimumDeposit !== null &&
    paymentAmount !== null &&
    Number.isFinite(paymentAmount) &&
    paymentAmount >= minimumDeposit &&
    paymentAmount <= total;

  const remainingBalance = hasValidPaymentAmount
    ? Math.max(0, total - paymentAmount)
    : total;

  const rewardsCanCoverPayment =
    hasValidPaymentAmount &&
    availableRewardBalance >= paymentAmount;

  const cannotConfirm =
    isSubmitting ||
    isSubmittingRewards ||
    pricingLoading ||
    pricingError ||
    hasUnresolvedPricing ||
    depositLoading ||
    depositError ||
    !hasValidDepositPercentage ||
    hasUnpricedMakeup ||
    !hasValidPaymentAmount;

  const packageName =
    selectedPackage?.description || selectedPackage?.name || "Not selected";

  const handleSelectDeposit = () => {
    if (minimumDeposit === null) return;

    setPaymentOption("deposit");
    setUseRewards(false);
    onPaymentAmountChange(minimumDeposit);
  };

  const handleSelectFullPayment = () => {
    setPaymentOption("full");
    setUseRewards(false);
    onPaymentAmountChange(total);
  };

  const handleSelectCustom = () => {
    setPaymentOption("custom");
    setUseRewards(false);

    if (
      minimumDeposit !== null &&
      (paymentAmount === null ||
        paymentAmount < minimumDeposit ||
        paymentAmount >= total)
    ) {
      onPaymentAmountChange(minimumDeposit);
    }
  };

  const handleCustomAmountChange = (value: string) => {
    setUseRewards(false);

    if (value === "") {
      onPaymentAmountChange(0);
      return;
    }

    const amount = Number(value);

    if (Number.isFinite(amount)) {
      onPaymentAmountChange(Math.round(amount * 100) / 100);
    }
  };

  const handleSubmit = async () => {
    if (cannotConfirm) return;

    try {
      setIsSubmitting(true);
      setSubmitError(false);

      await onConfirm(useRewards);
    } catch {
      setSubmitError(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirm = () => {
    if (cannotConfirm) return;

    if (authenticated) {
      void handleSubmit();
      return;
    }

    setLoginOpen(true);
  };

  const paymentOptions: {
    value: PaymentOption;
    title: string;
    description: string;
  }[] = [
    {
      value: "deposit",
      title: `${depositPercentage ?? 20}% deposit`,
      description: "Pay the minimum amount required to secure your booking.",
    },
    {
      value: "custom",
      title: "Choose an amount",
      description: "Pay more than the minimum deposit, if you prefer.",
    },
    {
      value: "full",
      title: "Pay in full",
      description: "Settle the entire booking cost now.",
    },
  ];

  return (
    <div className="anim-fade-up">
      <header className="mb-8">
        <h2 className="font-['Fraunces'] text-3xl font-light italic text-[#2C2825]">
          Review your booking
        </h2>
        <p className="mt-2 font-['Outfit'] text-sm text-[#6F655B]">
          Check everything below. To change something, use Back.
        </p>
      </header>

      <div className="mb-5 bg-[#2C2825] p-6 text-[#F7F0E8] sm:p-8">
        <p className="font-['Outfit'] text-sm capitalize text-[#F7F0E8]/70">
          {service.name}
        </p>

        <p className="mt-2 font-['Fraunces'] text-2xl font-light leading-snug sm:text-3xl">
          {selectedDate?.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          }) ?? "Date not selected"}
        </p>

        <p className="mt-1 font-['Outfit'] text-lg">
          {selectedTime ?? "Time not selected"}
        </p>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[#F7F0E8]/20 pt-5 font-['Outfit'] sm:grid-cols-3">
          {[
            ["Duration", formatDuration(service.durationMinutes)],
            ["Location", details.location || "To be confirmed"],
            ["Number of people", details.people || "To be confirmed"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-[#F7F0E8]/60">{label}</dt>
              <dd className="mt-1 break-words text-sm">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="space-y-5">
        {selectedPackage && (
          <Section title="Your package">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-['Fraunces'] text-xl text-[#2C2825]">
                  {packageName}
                </p>
                <p className="mt-1 font-['Outfit'] text-sm text-[#7D7265]">
                  {selectedPricingOption?.name}
                </p>
              </div>

              <p className="font-['Fraunces'] text-2xl tabular-nums text-[#9B654B]">
                {formatPrice(selectedPackage.price)}
              </p>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3">
              <div className="bg-[#F1E8DE] p-4">
                <Field
                  label="Outfits"
                  value={selectedPackage.outfitCount ?? "Not specified"}
                />
              </div>

              <div className="bg-[#F1E8DE] p-4">
                <Field
                  label="Soft copies included"
                  value={selectedPackage.includedSoftCopyCount}
                />
              </div>
            </dl>

            {inclusions.length > 0 && (
              <div className="mt-6">
                <p className="mb-3 font-['Outfit'] text-sm font-medium text-[#2C2825]">
                  What&apos;s included
                </p>

                <ul className="grid gap-3 sm:grid-cols-2">
                  {inclusions.map((inclusion) => (
                    <li
                      key={inclusion.id}
                      className="flex gap-2 font-['Outfit'] text-sm text-[#2C2825]"
                    >
                      <span aria-hidden="true" className="text-[#9B654B]">
                        ✓
                      </span>

                      <span>
                        {inclusion.name}
                        {inclusion.description && (
                          <span className="block text-xs leading-5 text-[#7D7265]">
                            {inclusion.description}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Section>
        )}

        {selectedMoodItems.length > 0 && (
          <Section title="Your moods">
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {selectedMoodItems.map((mood) => (
                <li key={mood.id}>
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#DDD4C5]">
                    {mood.imageUrl && (
                      <Image
                        src={mood.imageUrl}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 30vw, 180px"
                        className="object-cover"
                      />
                    )}
                  </div>

                  <p className="mt-2 font-['Outfit'] text-xs capitalize text-[#2C2825]">
                    {mood.name}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Your details">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Email address"
              value={details.email || "Not provided"}
            />

            <Field
              label="Phone number"
              value={details.phoneNumber || "Not provided"}
            />

            {details.requests && (
              <Field label="Special requests" value={details.requests} wide />
            )}

            {details.notes && (
              <Field label="Additional notes" value={details.notes} wide />
            )}
          </dl>
        </Section>

        <Section title="Price summary">
          {pricingLoading || depositLoading ? (
            <p role="status" className="font-['Outfit'] text-sm text-[#7D7265]">
              Loading your prices...
            </p>
          ) : (
            <>
              <ul className="divide-y divide-[#DDD4C5]">
                {selectedPackage && (
                  <PriceLine
                    label="Photography package"
                    note={packageName}
                    amount={formatPrice(packagePrice)}
                  />
                )}

                {selectedAddons.map((addon) => (
                  <PriceLine
                    key={addon.id}
                    label={addon.name}
                    note={addon.description}
                    amount={formatPrice(addon.price)}
                  />
                ))}

                {selectedMakeupServices.map((item) => (
                  <PriceLine
                    key={item.id}
                    label={item.name}
                    note="Makeup service"
                    amount={
                      item.startingPrice !== null
                        ? formatPrice(item.startingPrice)
                        : "To be confirmed"
                    }
                  />
                ))}
              </ul>

              <div className="mt-3 flex items-end justify-between gap-4 border-t-2 border-[#2C2825] pt-4">
                <span className="font-['Outfit'] text-sm font-medium text-[#2C2825]">
                  {hasUnpricedMakeup ? "Estimated total" : "Total booking cost"}
                </span>

                <span className="font-['Fraunces'] text-3xl tabular-nums text-[#2C2825]">
                  {selectedPackage ? formatPrice(total) : "—"}
                </span>
              </div>

              {hasUnpricedMakeup && (
                <p className="mt-3 font-['Outfit'] text-xs leading-5 text-[#7D7265]">
                  Some makeup services have no listed price. The final booking
                  total and required initial payment will be confirmed after
                  pricing is finalized.
                </p>
              )}
            </>
          )}
        </Section>

        <Section title="Choose your payment amount">
          {pricingLoading || depositLoading ? (
            <p role="status" className="font-['Outfit'] text-sm text-[#7D7265]">
              Calculating your payment options...
            </p>
          ) : hasUnpricedMakeup ? (
            <p className="font-['Outfit'] text-sm leading-6 text-[#7D7265]">
              Your payment options will be available once all selected services
              have confirmed prices.
            </p>
          ) : minimumDeposit === null ? (
            <p className="font-['Outfit'] text-sm text-[#7D7265]">
              We couldn't calculate your payment options. Please try again.
            </p>
          ) : (
            <>
              <p className="mb-5 font-['Outfit'] text-sm leading-6 text-[#6F655B]">
                You can pay the minimum deposit, choose a higher amount, or
                settle your booking in full. The minimum amount required to
                secure your booking is {depositPercentage}% of your total.
              </p>

              <div className="space-y-3">
                {paymentOptions.map((option) => {
                  const isSelected = paymentOption === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        if (option.value === "deposit") {
                          handleSelectDeposit();
                        } else if (option.value === "custom") {
                          handleSelectCustom();
                        } else {
                          handleSelectFullPayment();
                        }
                      }}
                      aria-pressed={isSelected}
                      className={`w-full border p-4 text-left transition-colors sm:p-5 ${
                        isSelected
                          ? "border-[#9B654B] bg-[#F1E8DE]"
                          : "border-[#DDD4C5] bg-[#FFFEFC] hover:border-[#B69A81]"
                      } ${focusRing}`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? "border-[#9B654B]"
                              : "border-[#BEB2A4]"
                          }`}
                        >
                          {isSelected && (
                            <span className="h-2.5 w-2.5 rounded-full bg-[#9B654B]" />
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-['Outfit'] text-sm font-semibold text-[#2C2825]">
                              {option.title}
                            </span>

                            <span className="font-['Fraunces'] text-lg tabular-nums text-[#9B654B]">
                              {option.value === "deposit"
                                ? formatPrice(minimumDeposit)
                                : option.value === "full"
                                  ? formatPrice(total)
                                  : "Your choice"}
                            </span>
                          </span>

                          <span className="mt-1 block font-['Outfit'] text-xs leading-5 text-[#7D7265]">
                            {option.description}
                          </span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {paymentOption === "custom" && (
                <div className="mt-5 border border-[#DDD4C5] bg-[#FFFEFC] p-4 sm:p-5">
                  <label
                    htmlFor="custom-payment-amount"
                    className="font-['Outfit'] text-sm font-medium text-[#2C2825]"
                  >
                    Enter the amount you want to pay
                  </label>

                  <p className="mt-1 font-['Outfit'] text-xs leading-5 text-[#7D7265]">
                    You can enter any amount from {formatPrice(minimumDeposit)}{" "}
                    up to {formatPrice(total)}.
                  </p>

                  <div className="mt-4 flex items-center border border-[#CDBFAE] bg-white focus-within:border-[#9B654B]">
                    <span className="border-r border-[#DDD4C5] px-4 py-3 font-['Outfit'] text-sm text-[#7D7265]">
                      ₦
                    </span>

                    <input
                      id="custom-payment-amount"
                      type="number"
                      inputMode="decimal"
                      min={minimumDeposit}
                      max={total}
                      step="0.01"
                      value={
                        paymentAmount !== null && paymentAmount > 0
                          ? paymentAmount
                          : ""
                      }
                      onChange={(event) =>
                        handleCustomAmountChange(event.target.value)
                      }
                      placeholder={String(minimumDeposit)}
                      className="min-w-0 flex-1 bg-transparent px-4 py-3 font-['Outfit'] text-base text-[#2C2825] outline-none placeholder:text-[#B7AA9B]"
                    />
                  </div>

                  {paymentAmount !== null &&
                    paymentAmount > 0 &&
                    paymentAmount < minimumDeposit && (
                      <p role="alert" className="mt-2 font-['Outfit'] text-xs text-red-700">
                        Your payment must be at least {formatPrice(minimumDeposit)}.
                      </p>
                    )}

                  {paymentAmount !== null && paymentAmount > total && (
                    <p role="alert" className="mt-2 font-['Outfit'] text-xs text-red-700">
                      Your payment cannot exceed the total booking cost.
                    </p>
                  )}

                  {paymentAmount === 0 && (
                    <p role="alert" className="mt-2 font-['Outfit'] text-xs text-red-700">
                      Please enter a payment amount.
                    </p>
                  )}
                </div>
              )}

              <div className="mt-6 border border-[#DDD4C5] bg-[#F1E8DE] p-5 sm:p-6">
                <p className="font-['Outfit'] text-xs font-semibold uppercase tracking-[0.15em] text-[#7D7265]">
                  Your payment breakdown
                </p>

                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-['Outfit'] text-sm text-[#6F655B]">
                      Total booking cost
                    </span>
                    <span className="font-['Outfit'] text-sm tabular-nums text-[#2C2825]">
                      {formatPrice(total)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <span className="font-['Outfit'] text-sm text-[#6F655B]">
                      Minimum required payment
                    </span>
                    <span className="font-['Outfit'] text-sm tabular-nums text-[#2C2825]">
                      {formatPrice(minimumDeposit)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-[#D7CABB] pt-3">
                    <span className="font-['Outfit'] text-sm font-semibold text-[#2C2825]">
                      Amount you&apos;ll pay
                    </span>
                    <span className="font-['Fraunces'] text-2xl tabular-nums text-[#9B654B]">
                      {hasValidPaymentAmount
                        ? formatPrice(paymentAmount)
                        : "—"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <span className="font-['Outfit'] text-sm text-[#6F655B]">
                      Remaining balance
                    </span>
                    <span className="font-['Outfit'] text-sm font-medium tabular-nums text-[#2C2825]">
                      {hasValidPaymentAmount
                        ? formatPrice(remainingBalance)
                        : "—"}
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-4 font-['Outfit'] text-xs leading-5 text-[#7D7265]">
                Your selected amount will be used for this payment. Any
                remaining balance will still be due on your booking.
              </p>

              {/* Rewards payment */}
           {/* Rewards payment */}
{authenticated && (
  <div
    className={`mb-6 border-2 border-[#B89562] transition-colors ${
      useRewards ? "bg-[#EDE3D6]" : "bg-[#F7F0E8]"
    }`}
  >
    <div className="flex flex-wrap items-center justify-between gap-4 p-5">
      <div className="flex items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2C2825] text-[#F7F0E8]">
          <Gift aria-hidden="true" className="h-5 w-5" />
        </span>
        <div>
          <p className="font-['Fraunces'] text-lg text-[#2C2825]">
            Your rewards
          </p>
          <p className="font-['Outfit'] text-xs text-[#6F655B]">
            Available to spend
          </p>
        </div>
      </div>

      <p className="font-['Fraunces'] text-3xl tabular-nums text-[#2C2825]">
        {rewardsLoading || rewardsError
          ? "—"
          : formatPrice(availableRewardBalance)}
      </p>
    </div>

    <div className="border-t border-[#B89562]/50 px-5 py-4">
      {rewardsLoading ? (
        <p role="status" className="font-['Outfit'] text-sm text-[#6F655B]">
          Checking your rewards...
        </p>
      ) : rewardsError ? (
        <p className="font-['Outfit'] text-sm text-red-700">
          We couldn&apos;t load your rewards. Please try again later.
        </p>
      ) : rewardsCanCoverPayment ? (
        <button
          type="button"
          role="switch"
          aria-checked={useRewards}
          onClick={() => setUseRewards((previous) => !previous)}
          className={`flex w-full items-center justify-between gap-4 text-left ${focusRing}`}
        >
          <span className="font-['Outfit'] text-sm font-medium text-[#2C2825]">
            Pay {formatPrice(paymentAmount)} with rewards
          </span>
          <span
            className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${
              useRewards ? "bg-[#9B654B]" : "bg-[#BEB2A4]"
            }`}
          >
            <span
              className={`h-5 w-5 rounded-full bg-white transition-transform ${
                useRewards ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </span>
        </button>
      ) : (
        <p className="font-['Outfit'] text-sm leading-6 text-[#6F655B]">
          {availableRewardBalance <= 0
            ? "You don't have any rewards yet."
            : hasValidPaymentAmount
              ? `You need ${formatPrice(paymentAmount - availableRewardBalance)} more to cover this payment. You can use your rewards on a later payment.`
              : "Enter a valid payment amount to use your rewards."}
        </p>
      )}
    </div>
  </div>
)}
            </>
          )}
        </Section>
      </div>

      {(pricingError ||
        hasUnresolvedPricing ||
        depositError ||
        (!hasValidDepositPercentage && !depositLoading) ||
        submitError) && (
        <p
          role="alert"
          className="mt-5 border border-red-200 bg-red-50 px-5 py-4 font-['Outfit'] text-sm text-red-800"
        >
          {pricingError
            ? "We couldn't load your pricing details. Please try again before confirming your booking."
            : hasUnresolvedPricing
              ? "Your selected package could not be found. Go back and select your package again."
              : depositError || !hasValidDepositPercentage
                ? "We couldn't retrieve the booking deposit percentage. Please try again before confirming your booking."
                : "Your booking wasn't submitted. Please try again."}
        </p>
      )}

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting || isSubmittingRewards}
          className={`border border-[#CDBFAE] px-8 py-4 font-['Outfit'] text-sm text-[#2C2825] transition-colors hover:border-[#2C2825] disabled:opacity-60 ${focusRing}`}
        >
          Back
        </button>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={cannotConfirm}
          className={`bg-[#2C2825] px-10 py-4 font-['Outfit'] text-sm font-medium text-[#F7F0E8] transition-colors hover:bg-[#51463D] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
        >
          {isSubmitting || isSubmittingRewards
            ? "Submitting..."
            : useRewards
              ? "Confirm & use rewards"
              : "Confirm booking"}
        </button>
      </div>

      <LoginModal
        open={loginOpen}
        onOpenChange={setLoginOpen}
        onSuccess={handleSubmit}
      />
    </div>
  );
};

export default ReviewStep;