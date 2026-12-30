import { formatPrice } from "@/lib/utils";
import { StudioService } from "@/src/api/features/services";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

type ServiceStepProps = {
  service: StudioService;
  selectedPricingOptionId: string;
  selectedPricingPackageId: string;
  selectedPricingAddonIds: string[];
  onPricingOptionChange: (id: string) => void;
  onPricingPackageChange: (id: string) => void;
  onPricingAddonToggle: (id: string) => void;
  onContinue: () => void;
};

const ServiceStep = ({
  service,
  selectedPricingOptionId,
  selectedPricingPackageId,
  selectedPricingAddonIds,
  onPricingOptionChange,
  onPricingPackageChange,
  onPricingAddonToggle,
  onContinue,
}: ServiceStepProps) => {
  const [viewingAddonId, setViewingAddonId] = useState("");

  const pricingOptions = (service.pricingOptions ?? [])
    .filter((option) => option.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const selectedOption = pricingOptions.find(
    (option) => option.id === selectedPricingOptionId
  );

  const packages = (selectedOption?.packages ?? [])
    .filter((pkg) => pkg.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const selectedPackage = packages.find(
    (pkg) => pkg.id === selectedPricingPackageId
  );

  const availableAddons = Array.from(
    new Map(
      [
        ...(service.addons ?? []),
        ...(selectedOption?.addons ?? []),
        ...(selectedPackage?.addons ?? []),
      ]
        .filter(
          (addon) =>
            addon.isActive &&
            (!addon.pricingOptionId ||
              addon.pricingOptionId === selectedOption?.id) &&
            (!addon.packageId ||
              addon.packageId === selectedPackage?.id)
        )
        .map((addon) => [addon.id, addon])
    ).values()
  ).sort((a, b) => a.sortOrder - b.sortOrder);

  const viewingAddon = availableAddons.find(
    (addon) => addon.id === viewingAddonId
  );

  const addonTotal = availableAddons
    .filter((addon) => selectedPricingAddonIds.includes(addon.id))
    .reduce((total, addon) => total + addon.price, 0);

  const handleOptionChange = (id: string) => {
    onPricingOptionChange(id);
    onPricingPackageChange("");
    selectedPricingAddonIds.forEach(onPricingAddonToggle);
  };

  const handlePackageChange = (id: string) => {
    onPricingPackageChange(id);
    selectedPricingAddonIds.forEach(onPricingAddonToggle);
  };

  const canContinue =
    pricingOptions.length === 0 ||
    (!!selectedOption && !!selectedPackage);

  return (
    <div className="anim-fade-up">
      <h2 className="mb-8 font-['Fraunces'] text-[26px] font-light italic text-[#2C2825]">
        Your selected service
      </h2>

      <div className="mb-8 bg-[#EDE3D6] p-6 md:p-8">
        <div className="flex items-start gap-6">
          <div className="relative h-[120px] w-[100px] shrink-0 overflow-hidden bg-[#DDD4C5]">
            {service.coverImageUrl && (
              <Image
                src={service.coverImageUrl}
                alt={service.name}
                width={120}
                height={100}
                className="h-full w-full object-cover"
              />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="mb-1 font-['Fraunces'] text-[22px] font-light italic text-[#2C2825]">
              {service.name}
            </h3>

            <p className="mb-4 font-['Outfit'] text-sm italic text-[#9E9180]">
              {service.tagline}
            </p>

            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <div>
                <p className="font-['Outfit'] text-[10px] uppercase tracking-[0.12em] text-[#9E9180]">
                  Starting price
                </p>
                <p className="font-['Outfit'] text-sm font-semibold text-[#2C2825]">
                  {formatPrice(service.startingPrice)}
                </p>
              </div>

              <div>
                <p className="font-['Outfit'] text-[10px] uppercase tracking-[0.12em] text-[#9E9180]">
                  Duration
                </p>
                <p className="font-['Outfit'] text-sm font-semibold text-[#2C2825]">
                  {service.durationMinutes}
                </p>
              </div>

              <div>
                <p className="font-['Outfit'] text-[10px] uppercase tracking-[0.12em] text-[#9E9180]">
                  Photos
                </p>
                <p className="font-['Outfit'] text-sm font-semibold text-[#2C2825]">
                  {service.estimatedPhotoCount}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {pricingOptions.length > 0 && (
        <>
          <div className="mb-8">
            <h3 className="mb-2 font-['Fraunces'] text-xl font-light italic text-[#2C2825]">
              Choose your pricing option
            </h3>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {pricingOptions.map((option) => {
                const active = selectedPricingOptionId === option.id;

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleOptionChange(option.id)}
                    className={`border p-5 text-left transition-colors ${
                      active
                        ? "border-[#2c2825] bg-[#EDE3D6]"
                        : "border-[#E5DDD3] bg-white hover:border-[#2c2825]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-['Fraunces'] text-lg text-[#2C2825]">
                        {option.name}
                      </span>
                      <span className="text-[#2c2825]">
                        {active ? "✓" : ""}
                      </span>
                    </div>

                    {option.description && (
                      <p className="mt-2 font-['Outfit'] text-sm text-[#9E9180]">
                        {option.description}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

        {selectedOption && (
  <div className="mb-8">
    <h3 className="mb-2 font-['Fraunces'] text-xl font-light italic text-[#2C2825]">
      Choose your package
    </h3>

    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      {packages.map((pkg) => {
        const active = selectedPricingPackageId === pkg.id;

        return (
          <button
            key={pkg.id}
            type="button"
            onClick={() => handlePackageChange(pkg.id)}
            className={`border p-5 text-left transition-colors ${
              active
                ? "border-[#2c2825] bg-[#EDE3D6]"
                : "border-[#E5DDD3] bg-white hover:border-[#2c2825]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-['Outfit'] text-lg font-semibold text-[#2c2825]">
                  {formatPrice(pkg.price)}
                </p>

                {pkg.description && (
                  <p className="mt-2 font-['Outfit'] text-sm text-[#9E9180]">
                    {pkg.description}
                  </p>
                )}
              </div>

              <span className="text-[#2c2825]">
                {active ? "✓" : ""}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="bg-[#F7F0E8] p-3">
                <p className="font-['Outfit'] text-[10px] uppercase tracking-[0.12em] text-[#9E9180]">
                  Outfits
                </p>
                <p className="mt-1 font-['Outfit'] text-sm font-semibold text-[#2C2825]">
                  {pkg.outfitCount ?? "Not specified"}
                </p>
              </div>

              <div className="bg-[#F7F0E8] p-3">
                <p className="font-['Outfit'] text-[10px] uppercase tracking-[0.12em] text-[#9E9180]">
                  Soft copies
                </p>
                <p className="mt-1 font-['Outfit'] text-sm font-semibold text-[#2C2825]">
                  {pkg.includedSoftCopyCount}
                </p>
              </div>
            </div>

            {pkg.inclusions.length > 0 && (
              <ul className="mt-4 space-y-2 border-t border-[#E5DDD3] pt-4">
                {pkg.inclusions.map((inclusion) => (
                  <li
                    key={inclusion.id}
                    className="flex gap-2 font-['Outfit'] text-sm text-[#6F655B]"
                  >
                    <span className="text-[#2c2825]">✓</span>
                    {inclusion.name}
                  </li>
                ))}
              </ul>
            )}
          </button>
        );
      })}
    </div>

    {packages.length === 0 && (
      <p className="mt-4 font-['Outfit'] text-sm text-[#9E9180]">
        No packages are currently available for this option.
      </p>
    )}
  </div>
)}
          {selectedPackage && availableAddons.length > 0 && (
            <div className="mb-8">
              <h3 className="mb-2 font-['Fraunces'] text-xl font-light italic text-[#2C2825]">
                Optional add-ons
              </h3>

              <div className="mt-4 space-y-3">
                {availableAddons.map((addon) => (
                  <label
                    key={addon.id}
                    className="flex cursor-pointer items-center justify-between gap-4 border border-[#E5DDD3] bg-white p-4"
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedPricingAddonIds.includes(addon.id)}
                        onChange={() => onPricingAddonToggle(addon.id)}
                        className="mt-1 accent-[#2c2825]"
                      />

                      <div>
                        <p className="font-['Outfit'] text-sm font-medium text-[#2C2825]">
                          {addon.name}
                        </p>
                        {addon.description && (
                          <p className="mt-1 font-['Outfit'] text-xs text-[#9E9180]">
                            {addon.description}
                          </p>
                        )}
                        {addon.images?.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setViewingAddonId(addon.id)}
                            className="mt-2 font-['Outfit'] text-xs text-[#2C2825] underline underline-offset-2"
                          >
                            View images
                          </button>
                        )}
                      </div>
                    </div>

                    <span className="shrink-0 font-['Outfit'] text-sm font-semibold text-[#2C2825]">
                      +{formatPrice(addon.price)}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <p className="mb-8 font-['Outfit'] text-sm text-[#9E9180]">
        Want a different service?{" "}
        <Link
          href="/services/photography"
          className="text-[#2C2825] underline underline-offset-2"
        >
          Browse all Photography services
        </Link>
      </p>

      {selectedPackage && (
        <div className="mb-6 flex items-center justify-between border-t border-[#E5DDD3] pt-5">
          <span className="font-['Outfit'] text-sm text-[#6F655B]">
            Package total
          </span>
          <span className="font-['Outfit'] text-lg font-semibold text-[#2C2825]">
            {formatPrice(selectedPackage.price + addonTotal)}
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={onContinue}
        disabled={!canContinue}
        className="bg-[#2C2825] px-10 py-4 font-['Outfit'] text-xs font-medium uppercase tracking-[0.16em] text-[#F7F0E8] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Continue
      </button>

      {viewingAddon && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setViewingAddonId("")}
          onKeyDown={(e) => e.key === "Escape" && setViewingAddonId("")}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={viewingAddon.name}
            className="max-h-[80vh] w-full max-w-md overflow-y-auto bg-[#F7F0E8] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-['Fraunces'] text-lg italic text-[#2C2825]">
                {viewingAddon.name}
              </h3>
              <button
                type="button"
                autoFocus
                onClick={() => setViewingAddonId("")}
                aria-label="Close"
                className="text-xl text-[#2C2825]"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {viewingAddon.images?.map((image, index) => (
                <div
                  key={image}
                  // key={image.url}
                  className="relative aspect-square bg-[#DDD4C5]"
                >
                  <Image
                    src={image}
                    // src={image.url}
                    alt={`${viewingAddon.name} ${index + 1}`}
                    fill
                    sizes="200px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServiceStep;