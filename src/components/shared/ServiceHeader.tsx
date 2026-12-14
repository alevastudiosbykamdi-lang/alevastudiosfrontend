
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface ServicePageHeaderProps {
  label: string;
  title: React.ReactNode;
  description: string;
  backHref?: string;
  backText?: string;
}

const ServicePageHeader = ({
  label,
  title,
  description,
  backHref = "/services",
  backText = "Back to services",
}: ServicePageHeaderProps) => {
  return (
    <div className="w-full">
      <Link
        href={backHref}
        className="mb-8 inline-flex items-center gap-2 font-['Outfit'] text-sm text-[#7B6B52] transition-colors hover:text-[#2C2825]"
      >
        <ArrowLeft size={16} />
        {backText}
      </Link>

      <p className="mb-4 font-['Outfit'] text-xs font-medium uppercase tracking-[0.22em] text-[#7B6B52]">
        {label}
      </p>

      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <h1 className="font-serif text-4xl font-normal leading-tight text-[#2C2825] md:text-7xl lg:text-8xl lg:leading-[5.5rem]">
          {title}
        </h1>

        <p className="max-w-md font-['Outfit'] text-sm font-light leading-relaxed text-[#4A4540]">
          {description}
        </p>
      </div>
    </div>
  );
};

export default ServicePageHeader;
