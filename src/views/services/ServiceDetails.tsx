
"use client";

import {
  useStudioService,
  useStudioServices,
  StudioService,
} from "@/src/api/features/services";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  getStudioBooking,
  saveStudioBooking,
} from "@/studio-booking-storage";

import { initialBookingDetails } from "@/data/booking";

interface ServiceDetailProps {
  slug: string;
}

interface Addon {
  id: string | number;
  name: string;
  description?: string | null;
  price: number | null;
}

const faqs = [
  {
    q: "How far in advance should I book?",
    a: "We recommend booking at least 2–3 weeks in advance to secure your preferred date. However, feel free to reach out for last-minute availability.",
  },
  {
    q: "What should I wear to my session?",
    a: "Once your booking is confirmed, we'll guide you through outfit choices and styling to ensure you feel comfortable and confident.",
  },
  {
    q: "When will I receive my edited photos?",
    a: "Your edited photographs will typically be delivered within 2–3 weeks after your session.",
  },
  {
    q: "Can I request additional edited photos?",
    a: "Absolutely! Additional edited images can be requested after your session for an additional fee.",
  },
];

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9B654B]";

const primaryButton = `inline-flex items-center justify-center bg-[#29231F] px-7 py-4 font-sans text-sm text-white transition-colors hover:bg-[#51463D] ${focusRing}`;

const sectionTitle =
  "font-serif text-3xl leading-tight text-[#29231F] md:text-4xl";

const formatDuration = (minutes: number | null) => {
  if (!minutes) return "Not specified";
  if (minutes < 60) return `${minutes} minutes`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes
    ? `${hours} hr ${remainingMinutes} min`
    : `${hours} ${hours === 1 ? "hour" : "hours"}`;
};

const formatPrice = (price: number | null) => {
  if (price === null || price === undefined) return "Contact us";
  return `₦${price.toLocaleString("en-NG")}`;
};

const AddonList = ({ addons }: { addons: Addon[] }) => (
  <ul className="divide-y divide-[#DCD1C5] border-y border-[#DCD1C5]">
    {addons.map((addon) => (
      <li key={addon.id} className="flex items-start justify-between gap-6 py-4">
        <div>
          <p className="font-sans text-sm text-[#29231F]">{addon.name}</p>
          {addon.description && (
            <p className="mt-1 font-sans text-xs leading-5 text-[#71675E]">
              {addon.description}
            </p>
          )}
        </div>
        <span className="shrink-0 font-sans text-sm tabular-nums text-[#29231F]">
          {addon.price === null || addon.price === undefined
            ? "Contact us"
            : `+${formatPrice(addon.price)}`}
        </span>
      </li>
    ))}
  </ul>
);

const ServiceDetail = ({ slug }: ServiceDetailProps) => {
  const router = useRouter();

  const { data: service, isLoading, isError } = useStudioService(slug);
  const { data: servicesResponse } = useStudioServices();

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeOptionIndex, setActiveOptionIndex] = useState(0);

  const services =
    (servicesResponse as { data?: StudioService[] } | undefined)?.data ?? [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7F0E8]" aria-busy="true">
        <span className="sr-only">Loading service</span>
        <div className="h-[70vh] bg-[#DED2C5] motion-safe:animate-pulse" />
        <div className="mx-auto max-w-7xl space-y-4 px-6 py-16 md:px-12">
          <div className="h-8 w-64 bg-[#E6DACD] motion-safe:animate-pulse" />
          <div className="h-4 max-w-2xl bg-[#E6DACD] motion-safe:animate-pulse" />
          <div className="h-4 max-w-xl bg-[#E6DACD] motion-safe:animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !service) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#F7F0E8] px-6 text-center">
        <h2 className={sectionTitle}>Service not found</h2>
        <p className="mt-3 max-w-md font-sans text-sm leading-7 text-[#71675E]">
          We couldn&apos;t find this service. It may have been removed or is
          currently unavailable.
        </p>
        <Link href="/services" className={`mt-8 ${primaryButton}`}>
          View all services
        </Link>
      </div>
    );
  }

  const pricingOptions = (service.pricingOptions ?? [])
    .filter((option) => option.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const activeOption = pricingOptions[activeOptionIndex] ?? pricingOptions[0];

  const packages = (activeOption?.packages ?? [])
    .filter((pkg) => pkg.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const optionAddons = (activeOption?.addons ?? [])
    .filter((addon) => addon.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const serviceAddons = (service.addons ?? [])
    .filter((addon) => addon.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const includes =
    pricingOptions.length === 0 && Array.isArray(service.metadata?.includes)
      ? (service.metadata.includes as string[])
      : [];

  const relatedServices = services
    .filter((item) => item.slug !== service.slug && item.isActive)
    .slice(0, 4);

  const hasPrice =
    service.startingPrice !== null && service.startingPrice !== undefined;
  const bookingHref = `/booking?service=${service.slug}`;

  const handleBookPackage = (
    pricingOptionId: string,
    packageId: string,
  ) => {
    const saved = getStudioBooking();

    const sameServiceDraft =
      saved?.serviceSlug === service.slug && !saved?.bookingId;

    saveStudioBooking({
      serviceSlug: service.slug,
      bookingId: null,
      step: 0,
      selectedMoods: [],
      selectedMakeup: [],
      selectedPricingOptionId: pricingOptionId,
      selectedPricingPackageId: packageId,
      selectedPricingAddonIds: [],
      selectedDate: null,
      selectedTime: null,
      details: sameServiceDraft
        ? saved.details
        : initialBookingDetails,
    });

    router.push(bookingHref);
  };

  const facts = [
    {
      label: "Starting from",
      value: hasPrice ? formatPrice(service.startingPrice) : "Contact us",
    },
    service.durationMinutes
      ? { label: "Session length", value: formatDuration(service.durationMinutes) }
      : null,
    service.estimatedPhotoCount
      ? { label: "Estimated photos", value: String(service.estimatedPhotoCount) }
      : null,
  ].filter((fact): fact is { label: string; value: string } => fact !== null);

  const packageGrid =
    packages.length === 1
      ? "max-w-md"
      : packages.length === 2
        ? "max-w-4xl md:grid-cols-2"
        : "md:grid-cols-2 lg:grid-cols-3";

  return (
    <main className="bg-[#F7F0E8] pb-20 lg:pb-0">
      {/* Hero */}
      <section className="relative flex min-h-[75vh] items-end overflow-hidden bg-[#29231F]">
        {service.coverImageUrl && (
          <img
            src={service.coverImageUrl}
            alt={service.name}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-12 pt-40 md:px-12 lg:pb-20">
          <Link
            href="/services"
            className={`mb-6 inline-block font-sans text-sm text-white/80 underline-offset-4 hover:text-white hover:underline ${focusRing}`}
          >
            ← All services
          </Link>

          <h1 className="max-w-4xl font-serif text-5xl capitalize leading-[1.05] text-white md:text-7xl lg:text-8xl">
            {service.name}
          </h1>

          {service.tagline && (
            <p className="mt-5 max-w-xl font-sans text-base font-light leading-7 text-white/85 md:text-lg">
              {service.tagline}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href={bookingHref}
              className={`inline-flex bg-[#F7F0E8] px-7 py-4 font-sans text-sm text-[#29231F] transition-colors hover:bg-white ${focusRing}`}
            >
              Book this session
            </Link>
            {pricingOptions.length > 0 && (
              <a
                href="#packages"
                className={`font-sans text-sm text-white underline underline-offset-8 ${focusRing}`}
              >
                See packages and prices
              </a>
            )}
          </div>
        </div>
      </section>

      {/* About and key facts */}
      <section className="mx-auto grid max-w-7xl items-start gap-12 px-6 py-16 md:px-12 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-20 lg:py-24">
          <div className="min-w-0">
            <h2 className={`mb-6 ${sectionTitle}`}>About this session</h2>

            {service.description && (
              <div
                className="max-w-2xl whitespace-pre-line font-sans text-base font-light leading-8 text-[#51463D] [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: service.description }}
              />
            )}

            {includes.length > 0 && (
              <div className="mt-10">
                <h3 className="mb-5 font-serif text-2xl text-[#29231F]">
                  What&apos;s included
                </h3>
                <ul className="grid gap-x-10 sm:grid-cols-2">
                  {includes.map((item, index) => (
                    <li
                      key={index}
                      className="border-t border-[#DCD1C5] py-4 font-sans text-sm leading-6 text-[#51463D]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <dl className="divide-y divide-[#DCD1C5] border-y border-[#DCD1C5]">
            {facts.map((fact) => (
              <div key={fact.label} className="py-5">
                <dt className="font-sans text-xs text-[#71675E]">{fact.label}</dt>
                <dd className="mt-1 font-serif text-2xl text-[#29231F]">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
      </section>

      {/* Packages */}
      {activeOption && (
        <section id="packages" className="scroll-mt-24 bg-[#EFE5DA] py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-6 md:px-12">
            <h2 className={sectionTitle}>Choose your package</h2>

            {pricingOptions.length > 1 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {pricingOptions.map((option) => {
                  const selected = option.id === activeOption.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setActiveOptionIndex(pricingOptions.indexOf(option))
                      }
                      className={`border px-5 py-3 font-sans text-sm transition-colors ${focusRing} ${
                        selected
                          ? "border-[#29231F] bg-[#29231F] text-white"
                          : "border-[#C9BAAA] text-[#29231F] hover:border-[#29231F]"
                      }`}
                    >
                      {option.name}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-8">
              {pricingOptions.length === 1 && (
                <h3 className="font-serif text-2xl text-[#29231F]">
                  {activeOption.name}
                </h3>
              )}
              {activeOption.description && (
                <p className="mt-2 max-w-xl font-sans text-sm leading-7 text-[#71675E]">
                  {activeOption.description}
                </p>
              )}
            </div>

            {packages.length === 0 ? (
              <p className="mt-8 font-sans text-sm text-[#51463D]">
                Packages for this option aren&apos;t listed yet.{" "}
                <a href="mailto:hello@alevaphoto.co" className="underline">
                  Email us for pricing
                </a>
                .
              </p>
            ) : (
              <div className={`mt-8 grid gap-5 ${packageGrid}`}>
                {packages.map((pkg) => {
                  const inclusions = [...pkg.inclusions].sort(
                    (a, b) => a.sortOrder - b.sortOrder,
                  );
                  const packageAddons = pkg.addons
                    .filter((addon) => addon.isActive)
                    .sort((a, b) => a.sortOrder - b.sortOrder);

                  return (
                    <article key={pkg.id} className="flex flex-col bg-[#FBF7F2] p-7">
                      <h4 className="font-serif text-4xl tabular-nums text-[#29231F]">
                        {formatPrice(pkg.price)}
                      </h4>

                      <p className="mt-3 font-sans text-sm text-[#7D5A44]">
                        {pkg.outfitCount !== null &&
                          `${pkg.outfitCount} ${pkg.outfitCount === 1 ? "outfit" : "outfits"}, `}
                        {pkg.includedSoftCopyCount} soft{" "}
                        {pkg.includedSoftCopyCount === 1 ? "copy" : "copies"}
                      </p>

                      {pkg.description && (
                        <p className="mt-4 font-sans text-sm leading-6 text-[#71675E]">
                          {pkg.description}
                        </p>
                      )}

                      {inclusions.length > 0 && (
                        <ul className="mt-6 space-y-3 border-t border-[#DCD1C5] pt-6">
                          {inclusions.map((inclusion) => (
                            <li key={inclusion.id} className="flex items-start gap-3">
                              <span aria-hidden="true" className="text-sm text-[#9B654B]">
                                ✓
                              </span>
                              <div>
                                <p className="font-sans text-sm text-[#29231F]">
                                  {inclusion.name}
                                </p>
                                {inclusion.description && (
                                  <p className="mt-1 font-sans text-xs leading-5 text-[#71675E]">
                                    {inclusion.description}
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}

                      {packageAddons.length > 0 && (
                        <div className="mt-6">
                          <p className="mb-3 font-sans text-xs text-[#7D5A44]">
                            Optional add-ons
                          </p>
                          <AddonList addons={packageAddons} />
                        </div>
                      )}

                      <div className="mt-auto pt-8">
                        <button
                          type="button"
                          onClick={() =>
                            handleBookPackage(activeOption.id, pkg.id)
                          }
                          className={`w-full ${primaryButton}`}
                        >
                          Book this package
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {optionAddons.length > 0 && (
              <div className="mt-12 max-w-2xl">
                <h3 className="mb-5 font-serif text-2xl text-[#29231F]">
                  Extras for {activeOption.name}
                </h3>
                <AddonList addons={optionAddons} />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Service-level add-ons */}
      {serviceAddons.length > 0 && (
        <section className="mx-auto max-w-7xl space-y-8 px-6 pt-16 md:px-12 lg:pt-24">
          <h2 className={sectionTitle}>Additional extras</h2>
          <div className="max-w-2xl">
            <AddonList addons={serviceAddons} />
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="mx-auto max-w-7xl space-y-8 px-6 py-16 md:px-12 lg:py-24">
        <div>
          <h2 className={sectionTitle}>Common questions</h2>
          <p className="mt-4 font-sans text-sm text-[#71675E]">
            Something else on your mind?{" "}
            <a
              href="mailto:hello@alevaphoto.co"
              className={`text-[#29231F] underline underline-offset-4 ${focusRing}`}
            >
              Email us
            </a>
          </p>
        </div>

        <div className="max-w-2xl border-t border-[#DCD1C5]">
          {faqs.map((faq, index) => {
            const open = openFaq === index;
            return (
              <div key={faq.q} className="border-b border-[#DCD1C5]">
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`faq-${index}`}
                    onClick={() => setOpenFaq(open ? null : index)}
                    className={`flex w-full items-center justify-between gap-6 py-6 text-left ${focusRing}`}
                  >
                    <span className="font-serif text-lg text-[#29231F]">{faq.q}</span>
                    <span aria-hidden="true" className="text-xl text-[#9B654B]">
                      {open ? "−" : "+"}
                    </span>
                  </button>
                </h3>
                <p
                  id={`faq-${index}`}
                  hidden={!open}
                  className="pb-6 font-sans text-sm leading-7 text-[#71675E]"
                >
                  {faq.a}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Related services */}
      {relatedServices.length > 0 && (
        <section className="border-t border-[#DCD1C5] px-6 py-16 md:px-12 md:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className={sectionTitle}>Other sessions</h2>
              <Link
                href="/services"
                className={`font-sans text-sm text-[#29231F] underline underline-offset-4 ${focusRing}`}
              >
                View all services
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
              {relatedServices.map((item) => (
                <Link
                  href={`/services/${item.slug}`}
                  key={item.id}
                  className={`group ${focusRing}`}
                >
                  <div className="mb-4 aspect-[4/5] overflow-hidden bg-[#DED2C5]">
                    {item.coverImageUrl && (
                      <img
                        src={item.coverImageUrl}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-700 motion-safe:group-hover:scale-105"
                      />
                    )}
                  </div>
                  <h3 className="font-serif text-xl capitalize text-[#29231F] group-hover:underline">
                    {item.name}
                  </h3>
                  {item.tagline && (
                    <p className="mt-2 font-sans text-sm leading-6 text-[#71675E]">
                      {item.tagline}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Mobile booking bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-[#DCD1C5] bg-[#F7F0E8] px-5 py-3 lg:hidden">
        <div>
          {hasPrice && (
            <p className="font-sans text-xs text-[#71675E]">Starting from</p>
          )}
          <p className="font-serif text-lg text-[#29231F]">
            {hasPrice ? formatPrice(service.startingPrice) : "Price on request"}
          </p>
        </div>
        <Link href={bookingHref} className={primaryButton}>
          Book session
        </Link>
      </div>
    </main>
  );
};

export default ServiceDetail;
