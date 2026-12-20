"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  Heart,
  Loader2,
  Plus,
  Sparkles,
  Tag,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  useGetSharedService,
  SharedServiceType,
} from "@/src/api/features/shared-service";
import Container from "@/src/components/shared/Container";

// How long each image stays on screen before moving to the next (ms).
const AUTOPLAY_MS = 4500;

const validServiceTypes: SharedServiceType[] = [
  "makeup",
  "videography",
  "rentals",
];

const typeContent: Record<
  SharedServiceType,
  {
    categoryLabel: string;
    backText: string;
    eyebrow: string;
    fallbackDescription: string;
    bookText: string;
  }
> = {
  makeup: {
    categoryLabel: "Makeup",
    backText: "Back to makeup services",
    eyebrow: "Aleva Beauty Collection",
    fallbackDescription:
      "Every detail is considered to create a makeup experience that feels personal, effortless and beautifully suited to you.",
    bookText: "Book this service",
  },
  videography: {
    categoryLabel: "Videography",
    backText: "Back to videography services",
    eyebrow: "Aleva Studio Films",
    fallbackDescription:
      "Every moment is thoughtfully captured to create a film that preserves your story beautifully.",
    bookText: "Book this service",
  },
  rentals: {
    categoryLabel: "Studio rental",
    backText: "Back to rentals",
    eyebrow: "Aleva Studio Rentals",
    fallbackDescription:
      "Carefully selected pieces and studio essentials to make your next creative experience even more special.",
    bookText: "Book this rental",
  },
};

const pricingUnitLabels: Record<string, string> = {
  person: "person",
  hour: "hour",
  rental_hour: "rental hour",
};

const getBookingHref = (type: SharedServiceType, slug: string) =>
  `/shared-service/booking?type=${type}&service=${slug}`;

const formatCurrency = (amount: number | null) => {
  if (amount === null) return "Contact us";

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDuration = (minutes: number | null) => {
  if (!minutes) return null;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours && remainingMinutes) {
    return `${hours} hr ${remainingMinutes} mins`;
  }

  if (hours) return `${hours} ${hours === 1 ? "hour" : "hours"}`;

  return `${minutes} mins`;
};

const MakeupServiceDetailsPage = () => {
  const params = useParams<{ type: string; slug: string }>();
  const slug = params.slug;

  // The service type comes from the URL: /shared-service/[type]/[slug]
  const serviceType = validServiceTypes.includes(
    params.type as SharedServiceType,
  )
    ? (params.type as SharedServiceType)
    : null;

  const {
    data: service,
    isLoading,
    isError,
    refetch,
  } = useGetSharedService(serviceType ?? "makeup", slug);

  const [activeImage, setActiveImage] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const imageCount = service?.images?.length ?? 0;

  // Move to the next image automatically when there is more than one.
  // Pauses on hover and is skipped for people who prefer reduced motion.
  useEffect(() => {
    if (imageCount < 2 || isPaused) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = setTimeout(() => {
      setActiveImage((current) => (current + 1) % imageCount);
    }, AUTOPLAY_MS);

    return () => clearTimeout(timer);
  }, [activeImage, imageCount, isPaused]);

  if (!serviceType) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
        <Sparkles className="h-10 w-10 text-[#b68b70]" />

        <h1 className="mt-5 font-serif text-3xl text-[#29251f]">
          Service category not found
        </h1>

        <p className="mt-2 text-sm text-[#81776f]">
          The service category you&apos;re looking for doesn&apos;t exist.
        </p>

        <Link
          href="/shared-service/makeup"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#9b654b]"
        >
          Back to services
          <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-[#81776f]">
          <Loader2 className="h-5 w-5 animate-spin text-[#9b654b]" />
          Loading service details...
        </div>
      </div>
    );
  }

  if (isError || !service) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
        <Sparkles className="h-10 w-10 text-[#b68b70]" />

        <h1 className="mt-5 font-serif text-3xl text-[#29251f]">
          Service unavailable
        </h1>

        <p className="mt-2 text-sm text-[#81776f]">
          We couldn&apos;t find this service.
        </p>

        <div className="mt-6 flex gap-3">
          <Button
            variant="outline"
            onClick={() => refetch()}
            className="border-[#d8ad91] text-[#29251f]"
          >
            Try again
          </Button>

          <Link
            href={`/shared-service/${serviceType}`}
            className="inline-flex items-center rounded-md bg-[#29251f] px-4 py-2 text-sm text-white hover:bg-[#40382f]"
          >
            Back to services
          </Link>
        </div>
      </div>
    );
  }

  const images = service.images ?? [];
  const currentImage = images.length ? activeImage % images.length : 0;
  const addons = service.addons ?? [];
  const duration = formatDuration(service.durationMinutes);
  const content = typeContent[serviceType];
  const unitLabel = service.pricingUnit
    ? pricingUnitLabels[service.pricingUnit]
    : undefined;

  return (
    <div className="py-20">
      <Container>
        {/* BACK LINK */}
        <div className="py-6">
          <Link
            href={`/shared-service/${serviceType}`}
            className="inline-flex items-center gap-2 rounded-full bg-[#f7f0e8]  py-2 text-xs font-medium text-[#81776f] transition-colors hover:bg-[#f0e5d8] hover:text-[#9b654b]"
          >
            <ArrowLeft size={14} />
            {content.backText}
          </Link>
        </div>

        {/* HERO */}
        <section className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Text side */}
          <div className="order-2 lg:order-1">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#f7f0e8] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9b654b]">
              <Sparkles size={12} />
              {content.eyebrow}
            </p>

            <h1 className="mt-6 font-serif text-4xl leading-[1.1] text-[#29251f] sm:text-5xl lg:text-6xl">
              {service.name}
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-8 text-[#81776f] sm:text-base">
              {service.description || content.fallbackDescription}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#eadccf] bg-white px-4 py-2 text-xs font-medium text-[#29251f]">
                <Tag size={14} className="text-[#9b654b]" />
                From {formatCurrency(service.startingPrice)}
                {unitLabel && (
                  <span className="text-[#81776f]">/ {unitLabel}</span>
                )}
              </span>

              {duration && (
                <span className="inline-flex items-center gap-2 rounded-full border border-[#eadccf] bg-white px-4 py-2 text-xs font-medium text-[#29251f]">
                  <Clock3 size={14} className="text-[#9b654b]" />
                  {duration}
                </span>
              )}
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href={getBookingHref(serviceType, slug)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#29251f] px-8 py-4 text-sm font-medium text-white shadow-lg shadow-[#29251f]/15 transition hover:-translate-y-0.5 hover:bg-[#40382f]"
              >
                {content.bookText}
                <ArrowRight size={16} />
              </Link>

              {addons.length > 0 && (
                <a
                  href="#addons"
                  className="text-sm font-medium text-[#9b654b] underline-offset-4 hover:underline"
                >
                  See add-ons
                </a>
              )}
            </div>
          </div>

          {/* Image side */}
          <div className="order-1 lg:order-2">
            <div
              className="relative"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onFocus={() => setIsPaused(true)}
              onBlur={() => setIsPaused(false)}
            >
              {/* Soft decorative shapes */}
              <div className="absolute -right-4 -top-4 h-40 w-40 rounded-full bg-[#f3e2d3] blur-2xl sm:h-56 sm:w-56" />
              <div className="absolute -bottom-6 -left-6 h-36 w-36 rounded-full bg-[#ecd9c8] blur-2xl" />

              <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-[#eee5dc] shadow-xl shadow-[#9b654b]/10 sm:rounded-[2.5rem]">
                {images.length > 0 ? (
                  images.map((image, index) => {
                    const isActive = index === currentImage;

                    return (
                      <Image
                        key={`${image}-${index}`}
                        src={image}
                        alt={isActive ? service.name : ""}
                        aria-hidden={!isActive}
                        fill
                        priority={index === 0}
                        sizes="(min-width: 1024px) 560px, 100vw"
                        className={`object-cover transition-[opacity,transform] duration-[1400ms] ease-in-out ${
                          isActive
                            ? "scale-100 opacity-100"
                            : "scale-105 opacity-0"
                        }`}
                      />
                    );
                  })
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Sparkles className="h-12 w-12 text-[#d8ad91]" />
                  </div>
                )}

                {/* Slide indicators */}
                {images.length > 1 && (
                  <div className="absolute left-5 top-5 flex items-center gap-1.5">
                    {images.map((_, index) => (
                      <button
                        key={index}
                        type="button"
                        aria-label={`Show image ${index + 1}`}
                        aria-current={index === currentImage}
                        onClick={() => setActiveImage(index)}
                        className={`h-1.5 rounded-full bg-white transition-all duration-500 ${
                          index === currentImage
                            ? "w-6 opacity-100"
                            : "w-1.5 opacity-60 hover:opacity-100"
                        }`}
                      />
                    ))}
                  </div>
                )}

                <div className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-[#9b654b] backdrop-blur-sm">
                  <Heart size={18} />
                </div>

                {/* Floating price card */}
                <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-white/85 p-4 backdrop-blur-md sm:bottom-5 sm:left-5 sm:right-auto sm:min-w-[220px]">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9b654b]">
                    Starting from
                  </p>

                  <p className="mt-1 font-serif text-2xl text-[#29251f]">
                    {formatCurrency(service.startingPrice)}
                    {unitLabel && (
                      <span className="ml-1.5 font-sans text-xs text-[#81776f]">
                        / {unitLabel}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                <div className="relative mt-4 flex gap-3 overflow-x-auto pb-1">
                  {images.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      aria-label={`View image ${index + 1}`}
                      aria-pressed={currentImage === index}
                      className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 transition sm:h-20 sm:w-20 ${
                        currentImage === index
                          ? "border-[#9b654b]"
                          : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={image}
                        alt=""
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* QUICK FACTS */}
        <section className="mt-16 grid gap-4 sm:grid-cols-3 lg:mt-24">
          <div className="rounded-3xl bg-[#f7f0e8] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
              <Tag size={18} className="text-[#9b654b]" />
            </div>

            <p className="mt-5 text-xs text-[#81776f]">Starting price</p>

            <p className="mt-1 font-serif text-2xl text-[#29251f]">
              {formatCurrency(service.startingPrice)}
            </p>
          </div>

          <div className="rounded-3xl bg-[#f3ebe2] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
              <Clock3 size={18} className="text-[#9b654b]" />
            </div>

            <p className="mt-5 text-xs text-[#81776f]">Duration</p>

            <p className="mt-1 font-serif text-2xl text-[#29251f]">
              {duration || "To be confirmed"}
            </p>
          </div>

          <div className="rounded-3xl bg-[#f8f2ed] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
              <Sparkles size={18} className="text-[#9b654b]" />
            </div>

            <p className="mt-5 text-xs text-[#81776f]">Category</p>

            <p className="mt-1 font-serif text-2xl text-[#29251f]">
              {content.categoryLabel}
            </p>
          </div>
        </section>

        {/* ADD-ONS */}
        {addons.length > 0 && (
          <section id="addons" className="mt-16 scroll-mt-24 lg:mt-24">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b654b]">
                The finishing touches
              </p>

              <h2 className="mt-3 font-serif text-3xl text-[#29251f] sm:text-4xl">
                Make it yours
              </h2>

              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#81776f]">
                Add something extra to your experience with these optional
                additions.
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {addons.map((addon) => (
                <div
                  key={addon.id}
                  className="group rounded-3xl border border-[#eae1d8] bg-white p-6 transition hover:-translate-y-1 hover:border-[#d8ad91] hover:shadow-lg hover:shadow-[#9b654b]/10"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f7f0e8] transition group-hover:bg-[#9b654b]">
                      <Plus
                        size={18}
                        className="text-[#9b654b] transition group-hover:text-white"
                      />
                    </div>

                    <span className="rounded-full bg-[#f7f0e8] px-3 py-1.5 text-xs font-semibold text-[#9b654b]">
                      {formatCurrency(addon.price)}
                    </span>
                  </div>

                  <h3 className="mt-5 font-serif text-xl text-[#29251f]">
                    {addon.name}
                  </h3>

                  {addon.description && (
                    <p className="mt-2 text-sm leading-7 text-[#81776f]">
                      {addon.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CLOSING CTA */}
        <section className="mt-16 overflow-hidden rounded-[2rem] bg-[#29251f] px-6 py-12 text-center text-white sm:px-12 sm:py-16 lg:mt-24">
          <Sparkles className="mx-auto h-6 w-6 text-[#d8ad91]" />

          <h2 className="mx-auto mt-5 max-w-xl font-serif text-3xl leading-snug sm:text-4xl">
            Ready for your {service.name} moment?
          </h2>

          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-white/70">
            Pick a date that suits you and we&apos;ll take care of the rest.
          </p>

          <Link
            href={getBookingHref(serviceType, slug)}
            className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-4 text-sm font-medium text-[#29251f] transition hover:bg-[#f7f0e8]"
          >
            {content.bookText}
            <ArrowRight size={16} />
          </Link>
        </section>
      </Container>
    </div>
  );
};

export default MakeupServiceDetailsPage;
