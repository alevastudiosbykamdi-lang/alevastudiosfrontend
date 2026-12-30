import { useRef, useState, useEffect, ReactNode } from "react";

export const useInView = <T extends HTMLElement>(threshold = 0.2) => {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return [ref, inView] as const;
};

export const Reveal = ({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) => {
  const [ref, inView] = useInView<HTMLDivElement>(0.15);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none ${
        inView
          ? "translate-y-0 opacity-100"
          : "translate-y-5 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100"
      } ${className}`}
    >
      {children}
    </div>
  );
};


export const Polaroid = ({
  src,
  alt,
  caption,
  className = "",
}: {
  src: string;
  alt: string;
  caption: string;
  className?: string;
}) => (
  <figure
    className={`bg-[#FBF7F1] p-3 pb-4 shadow-[0_18px_40px_-18px_rgba(44,40,37,0.35)] transition-transform duration-500 ease-out motion-reduce:transition-none ${className}`}
  >
    <div className="aspect-[4/5] overflow-hidden bg-[#DDD4C5]">
      <img
        src={src}
        alt={alt}
        className="h-full w-full object-cover"
        decoding="async"
      />
    </div>
    <figcaption className="mt-3 text-center font-serif text-sm italic text-[#2C2825]">
      {caption}
    </figcaption>
  </figure>
);
