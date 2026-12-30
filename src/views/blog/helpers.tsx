import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { formatDate, getExcerpt, getReadTime } from "@/utils/blogUtils";

export const Cover = ({
  src,
  alt,
  sizes,
}: {
  src: string | null;
  alt: string;
  sizes: string;
}) =>
  src ? (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
    />
  ) : (
    <div className="flex h-full w-full items-center justify-center">
      <span className="font-serif text-xl font-light uppercase tracking-[0.3em] text-[#7B6B52]/50">
        Aleva
      </span>
    </div>
  );

export const ReadMore = () => (
  <span className="inline-flex items-center gap-2 border-b border-transparent pb-1 font-sans text-[0.68rem] font-medium uppercase tracking-[0.18em] text-[#2C2825] transition-colors duration-300 group-hover:border-[#2C2825]">
    Read more
    <ArrowRight
      size={14}
      className="transition-transform duration-300 group-hover:translate-x-1"
    />
  </span>
);

export const Meta = ({
  date,
  content,
}: {
  date: string | null;
  content: string;
}) => (
  <p className="flex items-center gap-3 font-sans text-[0.65rem] font-medium uppercase tracking-[0.2em] text-[#7B6B52]">
    {date && <span>{formatDate(date)}</span>}
    {date && <span className="h-[3px] w-[3px] rounded-full bg-[#B89562]" />}
    <span>{getReadTime(content)}</span>
  </p>
);
