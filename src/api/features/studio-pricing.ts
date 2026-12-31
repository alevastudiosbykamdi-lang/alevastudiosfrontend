
export interface StudioPricingInclusion {
  id: string;
  name: string;
  description: string | null;
  sortOrder: number;
}
export interface SharedServiceImage {
  url: string;
  publicId: string;
}
export interface StudioPricingAddon {
  id: string;
  serviceId: string;
  pricingOptionId: string | null;
  packageId: string | null;
  name: string;
  description: string | null;
  price: number;
  isActive: boolean;
  images:SharedServiceImage[]
  sortOrder: number;
}

export interface StudioPricingPackage {
  id: string;
  pricingOptionId: string;
  name: string;
  slug: string | null;
  description: string | null;
  outfitCount: number | null;
  price: number;
  includedSoftCopyCount: number;
  inclusions: StudioPricingInclusion[];
  addons: StudioPricingAddon[];
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudioPricingOption {
  id: string;
  serviceId: string;
  name: string;
  slug: string | null;
  description: string | null;
  packages: StudioPricingPackage[];
  addons: StudioPricingAddon[];
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
