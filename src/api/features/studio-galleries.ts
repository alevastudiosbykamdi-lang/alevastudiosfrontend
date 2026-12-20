
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut } from "../requests/auth";
import { useAuth } from "@/src/providers/query-provider";

// ------------------------------------------
// Gallery summary
// ------------------------------------------

export interface StudioGallerySummary {
  id: string;
  bookingId: string;
  status: "draft" | "available" | "archived";
  selectionSubmittedAt: string | null;
  title: string | null;
  isEdited:boolean;
  customer: {
    id: string;
    fullName: string;
    email: string;
  };
  service: {
    id: string;
    name: string;
  } | null;
  bookingDate: string;
  createdAt: string;
  updatedAt: string;
  originalPhotoCount: number;
  editedPhotoCount: number;
  originalPreview: {
    imageUrl: string;
  } | null;
  editedPreview: {
    imageUrl: string;
  } | null;
}

// ------------------------------------------
// Gallery photos
// ------------------------------------------

export interface StudioGalleryPhoto {
  id: string;
  imageUrl: string;
  imagePublicId: string;
  caption: string | null;
  sortOrder: number;
  isSelected: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface StudioGalleryFinancialSummary {
  totalBookingCost: number;
  initialDepositRequired: number;
  totalPaidApproved: number;
  totalOutstanding: number;
}
// ------------------------------------------
// Edited photos
// ------------------------------------------

export interface StudioGalleryEdit {
  id: string;
  originalPhotoId: string | null;
  imageUrl: string;
  imagePublicId: string;
  caption: string | null;
  createdAt: string;
  updatedAt: string;
}

// ------------------------------------------
// Draft selection
// ------------------------------------------

export interface CustomerStudioGalleryDraftSelection {
  galleryId: string;
  photoIds: string[];
  updatedAt: string | null;
}

// ------------------------------------------
// Full gallery
// ------------------------------------------

export interface StudioGallery extends StudioGallerySummary {
  customer: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
  service: {
    id: string;
    name: string;
    slug: string;
  } | null;
  bookingTime: {
    startTime: string;
    endTime: string;
  };
  includedPhotoAllowance: number;
  additionalPhotoRate: number;
  draftSelection?: CustomerStudioGalleryDraftSelection | null;
  originalPhotos: StudioGalleryPhoto[];
  editedPhotos: StudioGalleryEdit[];
    financialSummary: StudioGalleryFinancialSummary;

}

// ------------------------------------------
// Selection payloads
// ------------------------------------------

export interface SaveStudioGallerySelectionsPayload {
  photoIds: string[];
}

// ------------------------------------------
// API requests
// ------------------------------------------

export const getStudioGalleries = () =>
  apiGet<StudioGallerySummary[]>("/api/studio/galleries");

export const getStudioGalleryById = (id: string) =>
  apiGet<StudioGallery>(`/api/studio/galleries/${id}`);

export const getStudioGalleryDraftSelection = (id: string) =>
  apiGet<CustomerStudioGalleryDraftSelection>(
    `/api/studio/galleries/${id}/selections/draft`,
  );

// Save or replace the customer's draft selection.
// Sending an empty photoIds array clears the draft.
export const saveStudioGallerySelections = (
  id: string,
  payload: SaveStudioGallerySelectionsPayload,
) =>
  apiPut<StudioGallery>(
    `/api/studio/galleries/${id}/selections`,
    payload,
  );

// Submit the currently saved draft as the final selection.
export const submitStudioGallerySelections = (id: string) =>
  apiPost<StudioGallery>(
    `/api/studio/galleries/${id}/selections/submit`,
  );

// ------------------------------------------
// React Query hooks
// ------------------------------------------

export const useStudioGalleries = () => {
  const { isAuthenticated, isInitializing } = useAuth();

  return useQuery({
    queryKey: ["studio-galleries"],
    queryFn: getStudioGalleries,
    enabled: !isInitializing && isAuthenticated,
  });
};

export const useStudioGallery = (id: string) => {
  const { isAuthenticated, isInitializing } = useAuth();

  return useQuery({
    queryKey: ["studio-gallery", id],
    queryFn: () => getStudioGalleryById(id),
    enabled: !!id && !isInitializing && isAuthenticated,
  });
};

export const useStudioGalleryDraftSelection = (id: string) => {
  const { isAuthenticated, isInitializing } = useAuth();

  return useQuery({
    queryKey: ["studio-gallery-draft-selection", id],
    queryFn: () => getStudioGalleryDraftSelection(id),
    enabled: !!id && !isInitializing && isAuthenticated,
  });
};

// Save draft selections.
export const useSaveStudioGallerySelections = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SaveStudioGallerySelectionsPayload) =>
      saveStudioGallerySelections(id, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(["studio-gallery", id], data);

      queryClient.setQueryData(
        ["studio-gallery-draft-selection", id],
        data.draftSelection ?? null,
      );

      queryClient.invalidateQueries({
        queryKey: ["studio-galleries"],
      });
    },
  });
};

// Submit the saved draft as the final selection.
export const useSubmitStudioGallerySelections = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => submitStudioGallerySelections(id),
    onSuccess: (data) => {
      queryClient.setQueryData(["studio-gallery", id], data);

      queryClient.setQueryData(
        ["studio-gallery-draft-selection", id],
        data.draftSelection ?? null,
      );

      queryClient.invalidateQueries({
        queryKey: ["studio-galleries"],
      });
    },
  });
};
