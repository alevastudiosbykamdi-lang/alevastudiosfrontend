"use client";

import { ReactNode, useState } from "react";
import { useRouter } from "next/navigation";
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
  onBack: () => void;
  onConfirm: () => Promise<void>;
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
  onBack,
  onConfirm,
}: ReviewStepProps) => {
  const router = useRouter();
  const { isAuthenticated: authenticated } = useAuth();

  const [loginOpen, setLoginOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  // Always use safe arrays because booking state may not have every field yet.
  const moodIds = selectedMoods ?? [];
  const makeupIds = selectedMakeup ?? [];
  const addonIds = selectedPricingAddonIds ?? [];

  const {
    data: pricingService,
    isLoading: pricingLoading,
    isError: pricingError,
  } = useStudioService(service.slug);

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

  const hasUnresolvedPricing =
    !pricingLoading && (!selectedPricingOption || !selectedPackage);

  const cannotConfirm =
    isSubmitting || pricingLoading || pricingError || hasUnresolvedPricing;

  const packageName =
    selectedPackage?.description || selectedPackage?.name || "Not selected";

  const handleSubmit = async () => {
    if (cannotConfirm) return;

    try {
      setIsSubmitting(true);
      setSubmitError(false);
      await onConfirm();
      router.push("/payment-choice");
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

      {/* Appointment at a glance */}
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
            <div key={label as string}>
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
            <Field label="Email address" value={details.email || "Not provided"} />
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
          {pricingLoading ? (
            <p role="status" className="font-['Outfit'] text-sm text-[#7D7265]">
              Loading your prices...
            </p>
          ) : (
            <>
              <ul className="divide-y divide-[#DDD4C5]">
                {selectedPackage && (
                  <PriceLine
                    label="Package"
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
                  {hasUnpricedMakeup ? "Estimated total" : "Total"}
                </span>
                <span className="font-['Fraunces'] text-3xl tabular-nums text-[#2C2825]">
                  {selectedPackage ? formatPrice(total) : "—"}
                </span>
              </div>

              {hasUnpricedMakeup && (
                <p className="mt-3 font-['Outfit'] text-xs leading-5 text-[#7D7265]">
                  Some makeup services have no listed price. The final amount
                  may be adjusted after confirmation.
                </p>
              )}
            </>
          )}
        </Section>
      </div>

      {(pricingError || hasUnresolvedPricing || submitError) && (
        <p
          role="alert"
          className="mt-5 border border-red-200 bg-red-50 px-5 py-4 font-['Outfit'] text-sm text-red-800"
        >
          {pricingError
            ? "We couldn't load your pricing details. Please try again before confirming your booking."
            : hasUnresolvedPricing
              ? "Your selected package could not be found. Go back and select your package again."
              : "Your booking wasn't submitted. Please try again."}
        </p>
      )}

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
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
          {isSubmitting ? "Submitting..." : "Confirm booking"}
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