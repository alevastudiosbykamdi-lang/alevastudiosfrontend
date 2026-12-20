"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
  ArrowRight,
  Clock3,
  Eye,
  Loader2,
  Plus,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  useGetSharedServices,
  SharedService,
  SharedServiceType,
} from "@/src/api/features/shared-service";

import Container from "@/src/components/shared/Container";
import ServicePageHeader from "@/src/components/shared/ServiceHeader";

const validServiceTypes: SharedServiceType[] = [
  "makeup",
  "videography",
  "rentals",
];

const serviceContent: Record<
  SharedServiceType,
  {
    label: string;
    title: React.ReactNode;
    description: string;
    collectionLabel: string;
    loadingText: string;
    emptyTitle: string;
    emptyDescription: string;
    imageLabel: string;
    modalBrand: string;
    modalDescription: string;
    addonsDescription: string;
    exploreText: string;
    continueText: string;
  }
> = {
  makeup: {
    label: "Makeup Service",
    title: (
      <>
        Find your
        <br />
        perfect look
      </>
    ),
    description:
      "Every session is thoughtfully tailored to tell your unique story — beautifully, authentically, and always with care.",
    collectionLabel: "Our Makeup Collection",
    loadingText: "Preparing our makeup collection...",
    emptyTitle: "Something beautiful is coming",
    emptyDescription: "Our makeup services will be available here soon.",
    imageLabel: "Makeup experience",
    modalBrand: "Aleva Beauty",
    modalDescription: "Discover this makeup experience from Aleva Studio.",
    addonsDescription: "Enhance your experience with these extras.",
    exploreText: "Explore service",
    continueText: "View service & continue",
  },

  videography: {
    label: "Videography",
    title: (
      <>
        Every moment,
        <br />
        beautifully captured
      </>
    ),
    description:
      "From meaningful celebrations to unforgettable milestones, we create films that preserve your moments and bring your stories to life.",
    collectionLabel: "Our Videography Collection",
    loadingText: "Preparing our videography collection...",
    emptyTitle: "Your story starts here",
    emptyDescription: "Our videography services will be available here soon.",
    imageLabel: "Videography experience",
    modalBrand: "Aleva Studio Films",
    modalDescription:
      "Discover this videography experience from Aleva Studio.",
    addonsDescription:
      "Make your film even more memorable with these additions.",
    exploreText: "Explore service",
    continueText: "View service & continue",
  },

  rentals: {
    label: "Studio Rentals",
    title: (
      <>
        Find the perfect
        <br />
        finishing touch
      </>
    ),
    description:
      "Explore our collection of carefully selected pieces and studio essentials, available to make your next creative experience even more special.",
    collectionLabel: "Our Rental Collection",
    loadingText: "Preparing our rental collection...",
    emptyTitle: "Something special is coming",
    emptyDescription: "Our rental collection will be available here soon.",
    imageLabel: "Rental collection",
    modalBrand: "Aleva Studio Rentals",
    modalDescription: "Discover this rental item from Aleva Studio.",
    addonsDescription: "Complete your rental with these optional additions.",
    exploreText: "View rental",
    continueText: "View rental & continue",
  },
};

const pricingUnitLabels: Record<string, string> = {
  person: "per person",
  hour: "per hour",
  rental_hour: "per rental hour",
};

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

const ServiceTypePage = () => {
  const params = useParams<{ type?: string }>();
  const pathname = usePathname();

  // The service type comes from the URL: /shared-service/[type].
  // If the route folder is static there is no `type` param, so fall back
  // to the second path segment of /shared-service/<type>.
  const typeFromUrl = params.type ?? pathname?.split("/")[2];

  const serviceType = validServiceTypes.includes(
    typeFromUrl as SharedServiceType,
  )
    ? (typeFromUrl as SharedServiceType)
    : null;

  const {
    data: services = [],
    isLoading,
    isError,
    refetch,
  } = useGetSharedServices(serviceType ?? "makeup");

  const [selectedService, setSelectedService] =
    useState<SharedService | null>(null);

  if (!serviceType) {
    return (
      <Container className="min-h-screen py-32">
        <div className="rounded-2xl border border-[#eee5dc] bg-white px-6 py-16 text-center">
          <p className="font-serif text-xl text-[#29251f]">
            Service category not found
          </p>

          <p className="mt-2 text-sm text-[#81776f]">
            The service category you&apos;re looking for doesn&apos;t exist.
          </p>

          <Link
            href="/shared-service/makeup"
            className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#9b654b]"
          >
            Back to services
            <ArrowRight size={16} />
          </Link>
        </div>
      </Container>
    );
  }

  const content = serviceContent[serviceType];

  const getServiceLink = (slug: string) => `/shared-service/${serviceType}/${slug}`;

  return (
    <Container className="min-h-screen space-y-10 py-12 pt-32">
      {/* SECTION INTRO */}
      <section className="w-full border-b border-[#eae1d8] pb-6">
        <ServicePageHeader
          label={content.label}
          title={content.title}
          description={content.description}
          backHref={`/shared-service/${serviceType}`}
          backText="Back to services"
        />
      </section>

      {/* LOADING */}
      {isLoading && (
        <div className="flex min-h-[280px] items-center justify-center">
          <div className="flex items-center gap-3 text-sm text-[#81776f]">
            <Loader2 className="h-5 w-5 animate-spin text-[#9b654b]" />
            {content.loadingText}
          </div>
        </div>
      )}

      {/* ERROR */}
      {isError && !isLoading && (
        <div className="rounded-2xl border border-[#eee5dc] bg-white px-6 py-16 text-center">
          <p className="font-serif text-xl text-[#29251f]">
            Something went wrong
          </p>

          <p className="mt-2 text-sm text-[#81776f]">
            We couldn&apos;t load the {content.label.toLowerCase()} right now.
          </p>

          <Button
            onClick={() => refetch()}
            className="mt-5 bg-[#29251f] text-white hover:bg-[#40382f]"
          >
            Try Again
          </Button>
        </div>
      )}

      {/* EMPTY STATE */}
      {!isLoading && !isError && services.length === 0 && (
        <div className="rounded-2xl border border-[#eee5dc] bg-[#fbf8f4] px-6 py-20 text-center">
          <Sparkles className="mx-auto h-9 w-9 text-[#b68b70]" />

          <h2 className="mt-5 font-serif text-2xl text-[#29251f]">
            {content.emptyTitle}
          </h2>

          <p className="mt-2 text-sm text-[#81776f]">
            {content.emptyDescription}
          </p>
        </div>
      )}

      {/* SERVICE COLLECTION */}
      {!isLoading && !isError && services.length > 0 && (
        <section>
          <div className="mb-7">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#9b654b]">
              {content.collectionLabel}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-x-7 gap-y-10 md:grid-cols-2">
            {services.map((service, index) => (
              <article key={service.id} className="group min-w-0">
                {/* IMAGE */}
                <div className="relative aspect-[5/4] overflow-hidden rounded-xl bg-[#eee5dc]">
                  {service.images?.[0] ? (
                    <Image
                      src={service.images[0]}
                      alt={service.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Sparkles className="h-12 w-12 text-[#b68b70]" />
                    </div>
                  )}

                  <div className="absolute left-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/50 bg-black/20 text-xs text-white backdrop-blur-sm">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/65 via-black/15 to-transparent p-5 pt-16">
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-white/70">
                        {content.imageLabel}
                      </p>

                      <p className="mt-1 font-serif text-2xl text-white">
                        {service.name}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedService(service)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#29251f]"
                      aria-label={`Quick view ${service.name}`}
                    >
                      <Eye size={19} />
                    </button>
                  </div>
                </div>

                {/* SERVICE INFORMATION */}
                <div className="px-1 pt-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="font-serif text-2xl text-[#29251f]">
                        {service.name}
                      </h3>

                      {service.description && (
                        <p className="mt-2 line-clamp-2 max-w-lg text-sm leading-6 text-[#81776f]">
                          {service.description}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-[10px] uppercase tracking-wider text-[#94877d]">
                        Starting from
                      </p>

                      <p className="mt-1 text-sm font-semibold text-[#29251f]">
                        {formatCurrency(service.startingPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#eae1d8] pt-4">
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#81776f]">
                      {service.durationMinutes !== null && (
                        <span className="flex items-center gap-1.5">
                          <Clock3 size={14} className="text-[#9b654b]" />
                          {formatDuration(service.durationMinutes)}
                        </span>
                      )}

                      {service.addons.length > 0 && (
                        <span className="flex items-center gap-1.5">
                          <Plus size={14} className="text-[#9b654b]" />
                          {service.addons.length} optional add-ons
                        </span>
                      )}
                    </div>

                    <Link
                      href={getServiceLink(service.slug)}
                      className="inline-flex items-center gap-2 text-sm font-medium text-[#9b654b] transition-colors hover:text-[#29251f]"
                    >
                      {content.exploreText}

                      <ArrowRight
                        size={16}
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* QUICK VIEW MODAL */}
      <Dialog
        open={!!selectedService}
        onOpenChange={(open) => {
          if (!open) setSelectedService(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-[80vw]! overflow-y-auto border-[#eee5dc] bg-[#fcfaf7] p-0">
          {selectedService && (
            <div className="grid grid-cols-1 sm:grid-cols-2">
              {/* MODAL IMAGE */}
              <div className="relative min-h-[260px] bg-[#eee5dc] sm:min-h-[520px]">
                {selectedService.images?.[0] ? (
                  <Image
                    src={selectedService.images[0]}
                    alt={selectedService.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Sparkles className="h-12 w-12 text-[#b68b70]" />
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent p-6 pt-16">
                  <p className="text-xs uppercase tracking-[0.2em] text-white/70">
                    {content.modalBrand}
                  </p>

                  <p className="mt-1 font-serif text-2xl text-white">
                    {selectedService.name}
                  </p>
                </div>
              </div>

              {/* MODAL DETAILS */}
              <div className="flex flex-col p-6 sm:p-8">
                <div className="mb-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b654b]">
                    Quick view
                  </p>

                  <DialogTitle className="mt-3 font-serif text-3xl text-[#29251f]">
                    {selectedService.name}
                  </DialogTitle>

                  <DialogDescription className="mt-3 text-sm leading-7 text-[#81776f]">
                    {selectedService.description || content.modalDescription}
                  </DialogDescription>
                </div>

                <div className="border-y border-[#eae1d8] py-5">
                  <p className="text-xs uppercase tracking-wider text-[#94877d]">
                    Starting price
                  </p>

                  <p className="mt-2 font-serif text-3xl text-[#29251f]">
                    {formatCurrency(selectedService.startingPrice)}

                    {selectedService.pricingUnit &&
                      pricingUnitLabels[selectedService.pricingUnit] && (
                        <span className="ml-2 font-sans text-xs text-[#81776f]">
                          {pricingUnitLabels[selectedService.pricingUnit]}
                        </span>
                      )}
                  </p>

                  {selectedService.durationMinutes !== null && (
                    <div className="mt-4 flex items-center gap-2 text-sm text-[#81776f]">
                      <Clock3 size={16} className="text-[#9b654b]" />
                      {formatDuration(selectedService.durationMinutes)}
                    </div>
                  )}
                </div>

                {/* ADD-ONS */}
                {selectedService.addons.length > 0 && (
                  <div className="py-5">
                    <h3 className="font-serif text-lg text-[#29251f]">
                      Optional additions
                    </h3>

                    <p className="mt-1 text-xs text-[#94877d]">
                      {content.addonsDescription}
                    </p>

                    <div className="mt-4 space-y-4">
                      {selectedService.addons.map((addon) => (
                        <div
                          key={addon.id}
                          className="flex items-start justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-medium text-[#29251f]">
                              {addon.name}
                            </p>

                            {addon.description && (
                              <p className="mt-1 text-xs leading-5 text-[#81776f]">
                                {addon.description}
                              </p>
                            )}
                          </div>

                          <p className="shrink-0 text-sm font-medium text-[#29251f]">
                            {formatCurrency(addon.price)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-auto pt-5">
                  <Link
                    href={getServiceLink(selectedService.slug)}
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-[#29251f] px-5 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#40382f]"
                  >
                    {content.continueText}
                    <ArrowRight size={17} />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setSelectedService(null)}
                    className="mt-4 w-full text-center text-sm text-[#81776f] hover:text-[#29251f]"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Container>
  );
};

export default ServiceTypePage;
