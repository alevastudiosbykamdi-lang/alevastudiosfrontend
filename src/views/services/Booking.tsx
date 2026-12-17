
"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  useGetSharedService,
  SharedServiceType,
} from "@/src/api/features/shared-service";
import { DateTimePicker } from "@/src/components/shared/DatePicker";
import Container from "@/src/components/shared/Container";
import {
  getSharedServiceBooking,
  saveSharedServiceBooking,
} from "@/shared-service-booking-storage";
import { useAuth } from "@/src/providers/query-provider";
import LoginModal from "@/src/components/shared/modals/LoginModal";
const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price);

const validServiceTypes: SharedServiceType[] = [
  "makeup",
  "videography",
  "rentals",
];

const typeContent: Record<
  SharedServiceType,
  {
    label: string;
    locationLabel: string;
    locationPlaceholder: string;
    intro: string;
    quantityLabel: string;
    priceLabel: string;
  }
> = {
  makeup: {
    label: "Makeup",
    locationLabel: "Makeup location",
    locationPlaceholder: "Where would you like your makeup done?",
    intro:
      "Tell us a little about your plans so we can prepare the perfect makeup experience for you.",
    quantityLabel: "Number of people",
    priceLabel: "Price per person",
  },
  videography: {
    label: "Videography",
    locationLabel: "Event location",
    locationPlaceholder: "Where will the filming take place?",
    intro:
      "Tell us a little about your plans so we can capture your moments beautifully.",
    quantityLabel: "Number of hours",
    priceLabel: "Price per hour",
  },
  rentals: {
    label: "Rentals",
    locationLabel: "Location",
    locationPlaceholder: "Where will the rental be used?",
    intro:
      "Tell us a little about your plans so we can get your rental ready.",
    quantityLabel: "Number of hours",
    priceLabel: "Price per hour",
  },
};

const inputClass =
  "h-12 rounded-xl border-[#e8e1da] bg-[#fdfbf9] text-sm placeholder:text-[#b0a79e] focus-visible:border-[#9b654b] focus-visible:ring-[#9b654b]/20";

const SectionCard = ({
  step,
  title,
  description,
  children,
}: {
  step: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) => (
  <section className="rounded-3xl border border-[#eee6de] bg-white p-5 shadow-sm shadow-[#9b654b]/5 sm:p-8">
    <div className="mb-7 flex items-start gap-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f7f0e8] text-xs font-semibold text-[#9b654b]">
        {step}
      </span>

      <div>
        <h2 className="font-serif text-2xl text-[#29251f]">{title}</h2>

        {description && (
          <p className="mt-1 text-sm text-[#77716b]">{description}</p>
        )}
      </div>
    </div>

    {children}
  </section>
);

const MakeupBookingContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slug = searchParams.get("service") || "";
const { isAuthenticated } = useAuth();
const [loginOpen, setLoginOpen] = useState(false);
  const typeParam = searchParams.get("type");

  const serviceType: SharedServiceType = validServiceTypes.includes(
    typeParam as SharedServiceType,
  )
    ? (typeParam as SharedServiceType)
    : "makeup";

  const content = typeContent[serviceType];
  const isMakeup = serviceType === "makeup";

  const {
    data: service,
    isLoading,
    isError,
  } = useGetSharedService(serviceType, slug);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [location, setLocation] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [specialRequests, setSpecialRequests] = useState("");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);

  const [loadedSlug, setLoadedSlug] = useState("");
  const [isContinuing, setIsContinuing] = useState(false);

  const activeAddons =
    service?.addons?.filter((addon) => addon.isActive) ?? [];

  const selectedAddonItems = activeAddons.filter((addon) =>
    selectedAddons.includes(addon.id),
  );

  const addonsTotal = selectedAddonItems.reduce(
    (total, addon) => total + addon.price,
    0,
  );

  const estimatedTotal =
    (service?.startingPrice ?? 0) * quantity + addonsTotal;

  const hasPrice = service?.startingPrice !== null;

  // Restore saved booking when the selected service changes.
  useEffect(() => {
    if (!slug) return;

    const savedBooking = getSharedServiceBooking();

    if (
      savedBooking &&
      savedBooking.serviceSlug === slug &&
      savedBooking.serviceType === serviceType
    ) {
      setName(savedBooking.details.name);
      setEmail(savedBooking.details.email);
      setPhone(savedBooking.details.phone);
      setLocation(savedBooking.details.location);
      setSpecialRequests(savedBooking.details.specialRequests);

      setBookingDate(savedBooking.selectedDate ?? "");
      setBookingTime(savedBooking.selectedTime ?? "");

      setQuantity(savedBooking.quantity ?? 1);
      setSelectedAddons(savedBooking.selectedAddons ?? []);
    } else {
      setName("");
      setEmail("");
      setPhone("");
      setLocation("");
      setSpecialRequests("");
      setBookingDate("");
      setBookingTime("");
      setQuantity(1);
      setSelectedAddons([]);
    }

    setLoadedSlug(slug);
  }, [slug, serviceType]);

  // Automatically save booking progress.
  useEffect(() => {
    if (!slug || loadedSlug !== slug || !service) return;

    saveSharedServiceBooking({
      serviceId: service.id,
      serviceSlug: service.slug,
      serviceType,
      step: 1,

      selectedAddons,
      quantity,

      selectedDate: bookingDate || null,
      selectedTime: bookingTime || null,

      totalAmount: hasPrice ? estimatedTotal : undefined,

      details: {
        name,
        email,
        phone,
        location,
        specialRequests,
      },
    });
  }, [
    slug,
    serviceType,
    loadedSlug,
    service,
    name,
    email,
    phone,
    location,
    specialRequests,
    bookingDate,
    bookingTime,
    quantity,
    selectedAddons,
    estimatedTotal,
    hasPrice,
  ]);

  const toggleAddon = (addonId: string) => {
    setSelectedAddons((current) =>
      current.includes(addonId)
        ? current.filter((id) => id !== addonId)
        : [...current, addonId],
    );
  };

const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
  event.preventDefault();

  if (!service || isContinuing) return;

  // Save the latest booking details before authentication/navigation.
  saveSharedServiceBooking({
    serviceId: service.id,
    serviceSlug: service.slug,
    serviceType,
    step: 1,
    selectedAddons,
    quantity,
    selectedDate: bookingDate || null,
    selectedTime: bookingTime || null,
    totalAmount: hasPrice ? estimatedTotal : undefined,
    details: {
      name,
      email,
      phone,
      location,
      specialRequests,
    },
  });

  if (isAuthenticated) {
    setIsContinuing(true);
    router.push("/shared-service/payment");
    return;
  }

  setLoginOpen(true);
};

  if (isLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#9b654b]" />
      </div>
    );
  }

  if (isError || !service) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f7f0e8]">
          <AlertCircle className="h-7 w-7 text-[#9b654b]" />
        </div>

        <h1 className="mt-6 font-serif text-3xl text-[#29251f]">
          Service not found
        </h1>

        <p className="mt-3 max-w-md text-sm leading-7 text-[#77716b]">
          We couldn't find this service. Please go back and select a
          service to continue.
        </p>

        <Link
          href={`/shared-service/${serviceType}`}
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#29251f] px-7 py-3.5 text-sm font-medium text-white transition hover:bg-[#40382f]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to services
        </Link>
      </div>
    );
  }

  return (
    <Container className="min-h-screen bg-[#fcfaf8] py-20 pb-28 lg:pb-0">
      <div className="py-8 md:py-14">
        <Link
          href={`/shared-service/${serviceType}/${service.slug}`}
          className="inline-flex items-center gap-2 rounded-full bg-[#f7f0e8] px-4 py-2 text-xs font-medium text-[#77716b] transition-colors hover:bg-[#f0e5d8] hover:text-[#9b654b]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to service
        </Link>

        <div className="mb-10 mt-8 max-w-2xl md:mb-14">
          <p className="inline-flex items-center gap-2 rounded-full bg-[#f7f0e8] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9b654b]">
            <Sparkles className="h-3 w-3" />
            Aleva Studio · {content.label}
          </p>

          <h1 className="mt-5 font-serif text-4xl text-[#29251f] md:text-5xl">
            Let's get you booked.
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#77716b] md:text-base">
            {content.intro}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_390px] lg:gap-12">
            <div className="space-y-6">
              <SectionCard
                step="01"
                title="Your details"
                description="So we know who to get in touch with."
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-xs text-[#5f5750]">
                      Full name
                    </Label>

                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      required
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-xs text-[#5f5750]">
                      Phone number
                    </Label>

                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter your phone number"
                      required
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="email" className="text-xs text-[#5f5750]">
                      Email address
                    </Label>

                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      required
                      className={inputClass}
                    />
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                step="02"
                title="Your booking"
                description="When, where and for how long."
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label className="text-xs text-[#5f5750]">
                      Preferred date and time
                    </Label>

                    {/* Existing picker intentionally unchanged. */}
                    <DateTimePicker
                      className="mt-3"
                      date={bookingDate}
                      time={bookingTime}
                      onDateChange={setBookingDate}
                      onTimeChange={setBookingTime}
                      required
                    />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label
                      htmlFor="location"
                      className="text-xs text-[#5f5750]"
                    >
                      {content.locationLabel}
                    </Label>

                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b654b]" />

                      <Input
                        id="location"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder={content.locationPlaceholder}
                        required
                        className={`${inputClass} pl-11`}
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <Label className="text-xs text-[#5f5750]">
                      {content.quantityLabel}
                    </Label>

                    <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-[#e8e1da] bg-[#fdfbf9] p-1">
                      <button
                        type="button"
                        aria-label={`Decrease ${content.quantityLabel.toLowerCase()}`}
                        onClick={() =>
                          setQuantity((current) => Math.max(1, current - 1))
                        }
                        disabled={quantity <= 1}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-[#29251f] transition hover:bg-[#f7f0e8] disabled:opacity-40 disabled:hover:bg-transparent"
                      >
                        <Minus className="h-4 w-4" />
                      </button>

                      <span className="w-12 text-center text-sm font-semibold text-[#29251f]">
                        {quantity}
                      </span>

                      <button
                        type="button"
                        aria-label={`Increase ${content.quantityLabel.toLowerCase()}`}
                        onClick={() =>
                          setQuantity((current) => current + 1)
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-full text-[#29251f] transition hover:bg-[#f7f0e8]"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    {!isMakeup && (
                      <p className="mt-2 text-xs text-[#8a837c]">
                        Your booking will run for {quantity}{" "}
                        {quantity === 1 ? "hour" : "hours"} from your selected
                        start time.
                      </p>
                    )}
                  </div>
                </div>
              </SectionCard>

              {activeAddons.length > 0 && (
                <SectionCard
                  step="03"
                  title="Add a little extra"
                  description="Choose any additional services you'd like."
                >
                  <div className="grid gap-3">
                    {activeAddons.map((addon) => {
                      const isChecked = selectedAddons.includes(addon.id);

                      return (
                        <button
                          key={addon.id}
                          type="button"
                          role="checkbox"
                          aria-checked={isChecked}
                          onClick={() => toggleAddon(addon.id)}
                          className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition sm:p-5 ${
                            isChecked
                              ? "border-[#9b654b] bg-[#fbf4ed]"
                              : "border-[#eee6de] bg-white hover:border-[#d8ad91]"
                          }`}
                        >
                          <div className="flex min-w-0 items-start gap-4">
                            <span
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                                isChecked
                                  ? "border-[#9b654b] bg-[#9b654b] text-white"
                                  : "border-[#d9cfc5] bg-white text-transparent"
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </span>

                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#29251f]">
                                {addon.name}
                              </p>

                              {addon.description && (
                                <p className="mt-1 text-xs leading-5 text-[#77716b]">
                                  {addon.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <span className="shrink-0 rounded-full bg-[#f7f0e8] px-3 py-1.5 text-xs font-semibold text-[#9b654b]">
                            {formatPrice(addon.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </SectionCard>
              )}

              <SectionCard
                step={activeAddons.length > 0 ? "04" : "03"}
                title="Additional information"
                description="Anything else we should know? This is optional."
              >
                <div className="space-y-2">
                  <Label htmlFor="requests" className="text-xs text-[#5f5750]">
                    Special requests
                  </Label>

                  <Textarea
                    id="requests"
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Tell us about your preferred look or anything else we should know..."
                    rows={5}
                    className="resize-none rounded-xl border-[#e8e1da] bg-[#fdfbf9] text-sm placeholder:text-[#b0a79e] focus-visible:border-[#9b654b] focus-visible:ring-[#9b654b]/20"
                  />
                </div>
              </SectionCard>
            </div>

            <aside>
              <div className="overflow-hidden rounded-3xl border border-[#eee6de] bg-white shadow-lg shadow-[#9b654b]/5 lg:sticky lg:top-8">
                {service.images?.[0] && (
                  <div className="relative h-52 w-full bg-[#f7f0e8]">
                    <Image
                      src={service.images[0]}
                      alt={service.name}
                      fill
                      unoptimized
                      className="object-cover"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

                    <p className="absolute bottom-4 left-5 rounded-full bg-white/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9b654b] backdrop-blur-sm">
                      Your selection
                    </p>
                  </div>
                )}

                <div className="p-6 sm:p-7">
                  {!service.images?.[0] && (
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9b654b]">
                      Your selection
                    </p>
                  )}

                  <h2 className="font-serif text-2xl text-[#29251f]">
                    {service.name}
                  </h2>

                  {service.description && (
                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#77716b]">
                      {service.description}
                    </p>
                  )}

                  <div className="mt-6 space-y-4 rounded-2xl bg-[#fbf7f2] p-5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#77716b]">
                        {content.priceLabel}
                      </span>

                      <span className="text-[#29251f]">
                        {hasPrice
                          ? formatPrice(service.startingPrice as number)
                          : "To be confirmed"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#77716b]">
                        {content.quantityLabel}
                      </span>

                      <span className="text-[#29251f]">{quantity}</span>
                    </div>

                    {selectedAddonItems.map((addon) => (
                      <div
                        key={addon.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="text-[#77716b]">{addon.name}</span>

                        <span className="text-[#29251f]">
                          {formatPrice(addon.price)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 flex items-end justify-between gap-4">
                    <span className="text-sm text-[#77716b]">
                      Estimated total
                    </span>

                    <span className="font-serif text-3xl text-[#29251f]">
                      {hasPrice ? formatPrice(estimatedTotal) : "TBC"}
                    </span>
                  </div>

                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#8a837c]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#9b654b]" />
                    Final pricing will be confirmed by our team.
                  </p>

                  <button
                    type="submit"
                    disabled={isContinuing}
                    className="mt-7 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#29251f] text-sm font-medium text-white transition hover:bg-[#40382f] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isContinuing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Continuing...
                      </>
                    ) : (
                      "Continue with booking"
                    )}
                  </button>

                  <p className="mt-4 text-center text-[11px] text-[#8a837c]">
                    You'll review your booking before completing payment.
                  </p>
                </div>
              </div>
            </aside>
          </div>

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#eee6de] bg-white/95 px-5 py-3 backdrop-blur-md lg:hidden">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.15em] text-[#77716b]">
                  Estimated total
                </p>

                <p className="font-serif text-xl text-[#29251f]">
                  {hasPrice ? formatPrice(estimatedTotal) : "TBC"}
                </p>
              </div>

              <Button
                type="submit"
                disabled={isContinuing}
                className="h-11 rounded-full bg-[#29251f] px-6 text-sm hover:bg-[#9b654b]"
              >
                {isContinuing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Continue"
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
      <LoginModal
  open={loginOpen}
  onOpenChange={setLoginOpen}
  onSuccess={() => {
    setLoginOpen(false);
    router.push("/shared-service/payment");
  }}
/>
    </Container>
  );
};

const BookingPage = () => (
  <Suspense
    fallback={
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#9b654b]" />
      </div>
    }
  >
    <MakeupBookingContent />
  </Suspense>
);

export default BookingPage;
