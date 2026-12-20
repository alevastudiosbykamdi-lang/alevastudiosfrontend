"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Container from "@/src/components/shared/Container";

const services = [
  {
    number: "01",
    title: "Photography",
    description:
      "Thoughtfully captured moments, portraits and stories, created to preserve the things that matter.",
    image: "/preg.jpg",
    href: "/services/photography",
    label: "Explore photography",
    imagePosition: "object-center",
  },
  {
    number: "02",
    title: "Makeup",
    description:
      "Beauty looks tailored to you, bringing out your features and complementing every occasion.",
    image: "/bridal.jpg",
    href: "/shared-service/makeup",
    label: "Explore makeup",
    imagePosition: "object-center",
  },
  {
    number: "03",
    title: "Videography",
    description:
      "Moving images that capture the atmosphere, emotion and details that make every story unique.",
    image: "/services/videography.jpg",
    href: "/shared-service/videography",
    label: "Explore videography",
    imagePosition: "object-center",
  },
  {
    number: "04",
    title: "Studio Rentals",
    description:
      "A thoughtfully designed creative space for photographers, creators and visual storytellers.",
    image: "/services/rentals.jpg",
    href: "/shared-service/rentals",
    label: "Explore rentals",
    imagePosition: "object-center",
  },
];

const ServicePage = () => {
  return (
    <main className=" text-[#29251f]">
      {/* Hero */}
      <section className="relative flex  mt-40 items-end overflow-hidden x">
     


           <Container>
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              {/* <p className="mb-4 font-sans text-[0.7rem] font-medium uppercase tracking-[0.2em] text-[#7B6B52]">
                Bring your
              </p> */}
              <h1 className="font-serif text-[clamp(2.75rem,7vw,5.5rem)] font-light italic leading-[1.02] text-[#2C2825]">
              Our Services
              </h1>
            </div>

            {/* <p className="max-w-md font-sans text-sm leading-7 text-[#6B6257] md:text-right md:text-[0.95rem]">
            Every detail matters. Whether you're looking to capture a
            special moment, get ready for an occasion, create a film or
            find the perfect creative space, there's a place for you here.
            </p> */}
          </div>
        </Container>
      </section>

      {/* Introduction */}
      {/* <section
        id="our-services"
        className="mx-auto max-w-7xl px-6 py-20 sm:px-10 lg:px-16 lg:py-28"
      >
        <div className="grid gap-8 md:grid-cols-[1fr_1fr] md:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9b654b]">
              What we do
            </p>

            <h2 className="mt-4 max-w-lg font-serif text-4xl leading-tight sm:text-5xl">
              Everything you need to bring your vision to life.
            </h2>
          </div>

          <p className="max-w-md text-sm leading-7 text-[#887a6d] md:justify-self-end">
            Every detail matters. Whether you're looking to capture a
            special moment, get ready for an occasion, create a film or
            find the perfect creative space, there's a place for you here.
          </p>
        </div>
      </section> */}

      {/* Services */}
      <Container className="space-y-16 mt-4 lg:py-20 ">
        {services.map((service, index) => (
          <Link
            href={service.href}
            key={service.number}
            className="group grid items-center gap-8 md:grid-cols-2 md:gap-14"
          >
            <div
              className={`relative aspect-[4/3] overflow-hidden bg-[#eee8e0] ${
                index % 2 === 1 ? "md:order-2" : ""
              }`}
            >
              <img
                src={service.image}
                alt={service.title}
                className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${service.imagePosition}`}
              />

              <div className="absolute inset-0 bg-black/5 transition group-hover:bg-black/15" />

              <span className="absolute left-5 top-5 text-xs font-medium tracking-[0.2em] text-white">
                {service.number}
              </span>

              <span className="absolute bottom-5 right-5 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#29251f] transition duration-300 group-hover:bg-[#9b654b] group-hover:text-white">
                <ArrowUpRight size={20} />
              </span>
            </div>

            <div
              className={`py-4 md:py-10 ${index % 2 === 1 ? "md:order-1" : ""}`}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9b654b]">
                {service.number} / Our services
              </p>

              <h3 className="mt-5 font-serif text-4xl leading-tight sm:text-5xl lg:text-6xl">
                {service.title}
              </h3>

              <p className="mt-5 max-w-md text-sm leading-7 text-[#887a6d]">
                {service.description}
              </p>

              <div className="mt-9 inline-flex items-center gap-4 border-b border-[#9b654b] pb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9b654b] transition group-hover:gap-6">
                {service.label}
                <ArrowUpRight size={15} />
              </div>
            </div>
          </Link>
        ))}
      </Container>

      {/* Closing section */}
      <section className="bg-[#29251f] px-6 py-20 text-center sm:px-10 lg:py-28">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#d8ad91]">
          Let&apos;s create something meaningful
        </p>

        <h2 className="mx-auto mt-5 max-w-3xl font-serif text-4xl leading-tight text-white sm:text-6xl">
          Your vision deserves the Aleva touch.
        </h2>

        <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-white/60">
          Tell us what you have in mind. We&apos;d love to be part of it.
        </p>

        <Link
          href="/contact"
          className="mt-9 inline-flex items-center gap-3 border border-white/50 px-7 py-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-white transition hover:border-white hover:bg-white hover:text-[#29251f]"
        >
          Get in touch
          <ArrowUpRight size={15} />
        </Link>
      </section>
    </main>
  );
};
export default ServicePage;
