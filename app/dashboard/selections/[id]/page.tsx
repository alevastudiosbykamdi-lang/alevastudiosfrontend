
"use client";

import { useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ImageIcon,
  Send,
  AlertCircle,
  Loader2,
  Info,
  CreditCard,
} from "lucide-react";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import {
  useStudioGallery,
  useSaveStudioGallerySelections,
  useSubmitStudioGallerySelections,
} from "@/src/api/features/studio-galleries";
import { useStudioBookings } from "@/src/api/features/booking";
import { PayNowButton } from "@/src/components/shared/PayNowButton";

import { formatDate, formatCurrency } from "@/utils/dashboard";

const PhotoSelectionDetailsPage = () => {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const galleryId = params.id;

  const [isPaymentExpanded, setIsPaymentExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState("unselected");

  const {
    data: gallery,
    isLoading,
    isError,
  } = useStudioGallery(galleryId);

  const { data: bookings = [] } = useStudioBookings();

  const saveSelections = useSaveStudioGallerySelections(galleryId);
  const submitSelections = useSubmitStudioGallerySelections(galleryId);

  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[] | null>(
    null,
  );

  const [isDraftSaving, setIsDraftSaving] = useState(false);
  const [draftSaveError, setDraftSaveError] = useState(false);

  // Keep draft saves in sequence to prevent older requests
  // from overwriting more recent selections.
  const saveQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const saveVersionRef = useRef(0);

  const booking = bookings.find((item) => item.id === gallery?.bookingId);
  const financialSummary = booking?.financialSummary;

  // Prefer the saved draft. If no draft exists, fall back to
  // the final selection flags returned by the backend.
  const selectedPhotos =
    selectedPhotoIds ??
    gallery?.draftSelection?.photoIds ??
    gallery?.originalPhotos
      .filter((photo) => photo.isSelected)
      .map((photo) => photo.id) ??
    [];

  const isSubmitted = Boolean(gallery?.selectionSubmittedAt);
  const isSaving = saveSelections.isPending;
  const isSubmitting = submitSelections.isPending;

  const includedPhotoAllowance = Math.max(
    0,
    Number(
      gallery?.includedPhotoAllowance ??
        financialSummary?.includedPhotoAllowance ??
        0,
    ),
  );

  const additionalPhotoRate = Math.max(
    0,
    Number(
      gallery?.additionalPhotoRate ??
        financialSummary?.additionalPhotoRate ??
        0,
    ),
  );

  // Live additional-photo calculation.
  const extraPhotoCount = Math.max(
    0,
    selectedPhotos.length - includedPhotoAllowance,
  );

  const extraPhotoCost = extraPhotoCount * additionalPhotoRate;
  const isOverAllowance = extraPhotoCount > 0;

  const originalOutstanding = Number(
    financialSummary?.totalOutstanding ?? 0,
  );

  const updatedOutstanding = originalOutstanding + extraPhotoCost;

  const updatedTotalBookingCost =
    Number(financialSummary?.totalBookingCost ?? 0) + extraPhotoCost;

  // Photos are separated into two groups.
  const selectedPhotoSet = new Set(selectedPhotos);

  const unselectedPhotos =
    gallery?.originalPhotos.filter(
      (photo) => !selectedPhotoSet.has(photo.id),
    ) ?? [];

  const selectedGalleryPhotos =
    gallery?.originalPhotos.filter(
      (photo) => selectedPhotoSet.has(photo.id),
    ) ?? [];

  // Save each updated selection to the draft.
  const saveDraft = (photoIds: string[]) => {
    const currentVersion = ++saveVersionRef.current;

    setIsDraftSaving(true);
    setDraftSaveError(false);

    saveQueueRef.current = saveQueueRef.current
      .catch(() => undefined)
      .then(() =>
        saveSelections.mutateAsync({
          photoIds,
        }),
      )
      .then(() => {
        if (saveVersionRef.current === currentVersion) {
          setIsDraftSaving(false);
          setDraftSaveError(false);
        }
      })
      .catch(() => {
        if (saveVersionRef.current === currentVersion) {
          setIsDraftSaving(false);
          setDraftSaveError(true);
        }
      });
  };

  const togglePhoto = (photoId: string) => {
    if (isSubmitted) return;

    const currentSelection =
      selectedPhotoIds ??
      gallery?.draftSelection?.photoIds ??
      gallery?.originalPhotos
        .filter((photo) => photo.isSelected)
        .map((photo) => photo.id) ??
      [];

    const nextSelection = currentSelection.includes(photoId)
      ? currentSelection.filter((id) => id !== photoId)
      : [...currentSelection, photoId];

    // Update the UI immediately.
    setSelectedPhotoIds(nextSelection);

    // Automatically save the updated selection as a draft.
    saveDraft(nextSelection);
  };

  const handleSubmit = async () => {
    if (selectedPhotos.length === 0 || isSubmitted) return;

    try {
      // Wait for all queued autosaves to finish.
      await saveQueueRef.current;

      // Save the latest selection before final submission.
      await saveSelections.mutateAsync({
        photoIds: selectedPhotos,
      });

      await submitSelections.mutateAsync();

      setSelectedPhotoIds(null);
    } catch {
      setDraftSaveError(true);
    }
  };

  if (isLoading) {
    return (
      <p className="py-20 text-center text-xs text-[#887a6d]">
        Loading your gallery...
      </p>
    );
  }

  if (isError || !gallery) {
    return (
      <div className="py-20 text-center">
        <p className="text-sm text-[#ae5d50]">
          We couldn't load this gallery. Please try again.
        </p>

        <button
          type="button"
          onClick={() => router.back()}
          className="mt-4 text-xs font-semibold text-[#9b654b]"
        >
          Go back
        </button>
      </div>
    );
  }

  const renderPhotoGrid = (
    photos: typeof gallery.originalPhotos,
    emptyTitle: string,
    emptyDescription: string,
  ) => {
    if (photos.length === 0) {
      return (
        <div className="flex flex-col items-center py-16 text-center">
          <ImageIcon size={30} className="text-[#b39a85]" />

          <h3 className="mt-4 font-serif text-lg text-[#29251f]">
            {emptyTitle}
          </h3>

          <p className="mt-2 max-w-sm text-xs leading-5 text-[#887a6d]">
            {emptyDescription}
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((photo) => {
          const isSelected = selectedPhotoSet.has(photo.id);

          return (
            <button
              key={photo.id}
              type="button"
              disabled={isSubmitted}
              aria-pressed={isSelected}
              onClick={() => togglePhoto(photo.id)}
              className={`group relative aspect-[3/4] overflow-hidden rounded-xl border-2 bg-[#f3eee8] text-left transition ${
                isSelected
                  ? "border-[#9b654b]"
                  : "border-transparent hover:border-[#d8ad91]"
              } ${isSubmitted ? "cursor-default" : "cursor-pointer"}`}
            >
              <img
                src={photo.imageUrl}
                alt={photo.caption || "Original studio photo"}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />

              <div
                className={`absolute inset-0 transition ${
                  isSelected ? "bg-[#29251f]/20" : "bg-transparent"
                }`}
              />

              <span
                className={`absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full border transition ${
                  isSelected
                    ? "border-[#9b654b] bg-[#9b654b] text-white"
                    : "border-white/80 bg-black/20 text-transparent"
                }`}
              >
                <Check size={15} />
              </span>

              {photo.caption && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-3 pb-3 pt-8 text-[10px] text-white">
                  {photo.caption}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={() => router.push("/dashboard/selections")}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#887a6d] transition hover:text-[#9b654b]"
      >
        <ArrowLeft size={15} />
        Back to photo selections
      </button>

      {/* Gallery heading */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9b654b]">
          Your studio moments
        </p>

        <h1 className="mt-2 font-serif text-3xl text-[#29251f] sm:text-4xl">
          {gallery.title || "Choose your photos"}
        </h1>

        <p className="mt-2 text-sm text-[#887a6d]">
          {gallery.service?.name || "Studio session"}
          <span className="mx-2">·</span>
          {formatDate(gallery.bookingDate)}
        </p>
      </div>

      {/* Payment summary */}
      {financialSummary && (
        <div className="overflow-hidden rounded-2xl border border-[#e8dfd5] bg-white">
          <button
            type="button"
            onClick={() => setIsPaymentExpanded((current) => !current)}
            aria-expanded={isPaymentExpanded}
            className="w-full p-5 text-left transition hover:bg-[#fcfaf8] sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9b654b]">
                  Your booking
                </p>

                <h2 className="mt-1 font-serif text-xl text-[#29251f]">
                  Payment summary
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {updatedOutstanding > 0 ? (
                  <span className="rounded-full bg-[#fbf1e8] px-3 py-1.5 text-[9px] font-semibold text-[#9b654b]">
                    Balance due
                  </span>
                ) : (
                  <span className="rounded-full bg-[#f0f6ed] px-3 py-1.5 text-[9px] font-semibold text-[#58734d]">
                    Fully paid
                  </span>
                )}

                <ChevronDown
                  size={18}
                  className={`shrink-0 text-[#9b654b] transition-transform duration-200 ${
                    isPaymentExpanded ? "rotate-180" : ""
                  }`}
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[#f7f8f5] p-4">
                <p className="text-[9px] uppercase tracking-wider text-[#887a6d]">
                  Amount paid
                </p>

                <p className="mt-2 text-lg font-semibold text-[#58734d]">
                  {formatCurrency(financialSummary.totalPaidApproved ?? 0)}
                </p>

                <p className="mt-1 text-[10px] text-[#887a6d]">
                  Approved payments
                </p>
              </div>

              <div className="rounded-xl bg-[#f8f2ed] p-4">
                <p className="text-[9px] uppercase tracking-wider text-[#887a6d]">
                  Outstanding balance
                </p>

                <p className="mt-2 text-lg font-semibold text-[#9b654b]">
                  {formatCurrency(updatedOutstanding)}
                </p>

                <p className="mt-1 text-[10px] text-[#887a6d]">
                  {isOverAllowance
                    ? `Includes ${formatCurrency(extraPhotoCost)} for extra photos`
                    : "Current balance due"}
                </p>
              </div>

              <div className="rounded-xl bg-[#f5f0e9] p-4">
                <p className="text-[9px] uppercase tracking-wider text-[#887a6d]">
                  Photos selected
                </p>

                <p className="mt-2 text-lg font-semibold text-[#29251f]">
                  {selectedPhotos.length}
                  <span className="ml-1 text-xs font-normal text-[#887a6d]">
                    / {includedPhotoAllowance}
                  </span>
                </p>

                <p
                  className={`mt-1 text-[10px] font-medium ${
                    isOverAllowance ? "text-[#ae684b]" : "text-[#58734d]"
                  }`}
                >
                  {extraPhotoCount} extra{" "}
                  {extraPhotoCount === 1 ? "photo" : "photos"}
                </p>
              </div>
            </div>

            <p className="mt-4 flex items-center gap-1.5 text-[10px] font-medium text-[#9b654b]">
              {isPaymentExpanded
                ? "Hide cost breakdown"
                : "View full cost breakdown"}
            </p>
          </button>

          {/* Always-visible Pay Now section */}
          {updatedOutstanding > 0 && (
            <div className="border-t border-[#eee6de] bg-[#fdfaf7] px-5 py-4 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eee3d8] text-[#9b654b]">
                    <CreditCard size={18} />
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#29251f]">
                      Outstanding payment
                    </p>
                    <p className="mt-1 text-[10px] text-[#887a6d]">
                      Complete your payment securely.
                    </p>
                  </div>
                </div>

                <div className="sm:min-w-[190px]">
                  <PayNowButton bookingId={gallery.bookingId} className="bg-[#29251f]! text-white" />
                </div>
              </div>
            </div>
          )}

          {isPaymentExpanded && (
            <div className="border-t border-[#eee6de] bg-[#fcfaf8] p-5 sm:p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-[#887a6d]">
                    Original shoot cost
                  </span>

                  <span className="font-medium text-[#29251f]">
                    {formatCurrency(financialSummary.originalShootCost ?? 0)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-[#887a6d]">
                    Photos included in package
                  </span>

                  <span className="font-medium text-[#29251f]">
                    {includedPhotoAllowance} photos
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-[#887a6d]">
                    Total photos selected
                  </span>

                  <span className="font-medium text-[#29251f]">
                    {selectedPhotos.length} photos
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-[#887a6d]">
                    Additional photos
                  </span>

                  <span className="font-medium text-[#29251f]">
                    {extraPhotoCount} photos
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-[#887a6d]">
                    Price per additional photo
                  </span>

                  <span className="font-medium text-[#29251f]">
                    {formatCurrency(additionalPhotoRate)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-xl bg-[#f3ebe2] p-4">
                  <div>
                    <p className="text-xs font-semibold text-[#29251f]">
                      Estimated additional photo charges
                    </p>

                    <p className="mt-1 text-[10px] text-[#887a6d]">
                      {extraPhotoCount} × {formatCurrency(additionalPhotoRate)}
                    </p>
                  </div>

                  <span className="text-sm font-semibold text-[#9b654b]">
                    {formatCurrency(extraPhotoCost)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-[#e8dfd5] pt-4 text-xs">
                  <span className="font-semibold text-[#29251f]">
                    Updated total booking cost
                  </span>

                  <span className="font-semibold text-[#29251f]">
                    {formatCurrency(updatedTotalBookingCost)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-[#887a6d]">Amount paid</span>

                  <span className="font-semibold text-[#58734d]">
                    {formatCurrency(financialSummary.totalPaidApproved ?? 0)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-xl bg-[#f3ebe2] p-4">
                  <div>
                    <p className="text-xs font-semibold text-[#29251f]">
                      Estimated outstanding balance
                    </p>

                    <p className="mt-1 text-[10px] text-[#887a6d]">
                      Existing balance + additional photo charges
                    </p>
                  </div>

                  <span className="text-sm font-semibold text-[#9b654b]">
                    {formatCurrency(updatedOutstanding)}
                  </span>
                </div>
              </div>

              {updatedOutstanding <= 0 && (
                <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#58734d]">
                  <CheckCircle2 size={16} />
                  Your booking is fully paid.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Photo selection */}
      <div className="rounded-2xl border border-[#e8dfd5] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl text-[#29251f]">
              Select your favourite photos
            </h2>

            <p className="mt-1 text-xs leading-5 text-[#887a6d]">
              Choose the original photos you would like our studio to edit.
              Your package includes {includedPhotoAllowance} photos.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start rounded-full bg-[#f7f1eb] px-4 py-2 text-xs font-semibold text-[#9b654b] sm:self-auto">
            <CheckCircle2 size={14} />
            {selectedPhotos.length} saved to draft
          </div>
        </div>

        {/* Draft status */}
        {!isSubmitted && (
          <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px]">
            {isDraftSaving ? (
              <span className="inline-flex items-center gap-2 text-[#9b654b]">
                <Loader2 size={13} className="animate-spin" />
                Saving your draft...
              </span>
            ) : draftSaveError ? (
              <span className="text-[#ae5d50]">
                Your latest changes couldn't be saved. Please try again.
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 text-[#58734d]">
                <CheckCircle2 size={13} />
                Your selections are saved as a draft.
              </span>
            )}
          </div>
        )}

        {/* Extra photo warning */}
        {isOverAllowance && !isSubmitted && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#ead4c5] bg-[#fcf5ef] p-4">
            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0 text-[#a45e3e]"
            />

            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#8e4f34]">
                You've exceeded your package photo allowance.
              </p>

              <p className="mt-1 text-[11px] leading-5 text-[#9b654b]">
                Your package includes {includedPhotoAllowance} photos. You've
                selected {extraPhotoCount} additional{" "}
                {extraPhotoCount === 1 ? "photo" : "photos"}.
              </p>

              <p className="mt-2 text-xs font-semibold text-[#8e4f34]">
                Estimated additional charge: {formatCurrency(extraPhotoCost)}
              </p>

              <p className="mt-1 text-[10px] text-[#9b654b]">
                Each additional photo costs {formatCurrency(additionalPhotoRate)}.
                Your displayed outstanding balance includes this estimate.
              </p>
            </div>
          </div>
        )}

        {isSubmitted && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#d9e5d8] bg-[#f3f8f1] p-4">
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-[#527b52]"
            />

            <div>
              <p className="text-xs font-semibold text-[#426442]">
                Your selections have been submitted
              </p>

              <p className="mt-1 text-[11px] leading-5 text-[#668166]">
                The studio has received your chosen photos and can begin
                working on them.
              </p>
            </div>
          </div>
        )}

        {gallery.originalPhotos.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <ImageIcon size={30} className="text-[#b39a85}" />

            <h3 className="mt-4 font-serif text-lg text-[#29251f]">
              No original photos yet
            </h3>

            <p className="mt-2 text-xs text-[#887a6d]">
              Your photos will appear here once they're uploaded by the studio.
            </p>
          </div>
        ) : (
          <>
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="mt-7"
            >
              <TabsList className="grid w-full grid-cols-2 gap-1 h-12! rounded-full border border-[#e8dfd5] bg-[#f5f0e9] p-1">
                <TabsTrigger
                  value="unselected"
                  className="group min-w-0 gap-2 rounded-full px-3 py-1 text-[11px] font-medium text-[#887a6d] transition-all hover:text-[#29251f] data-[state=active]:bg-[#29251f] data-[state=active]:text-white data-[state=active]:shadow-sm"
                >
                  <span className="truncate">
                    <span className="hidden text-sm sm:inline">Unselected Photos</span>
                    <span className="sm:hidden">Unselected</span>
                  </span>

                  <span className="shrink-0 rounded-full bg-[#e9dfd5] px-2 py-0.5 text-[10px] font-semibold text-[#6f6154] transition-colors group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white">
                    {unselectedPhotos.length}
                  </span>
                </TabsTrigger>

                <TabsTrigger
                  value="selected"
                  className="group min-w-0 gap-2 rounded-full px-3 py-1 text-[11px] font-medium text-[#887a6d] transition-all hover:text-[#29251f] data-[state=active]:bg-[#29251f] data-[state=active]:text-white data-[state=active]:shadow-sm"
                >
                  <span className="truncate">
                    <span className="hidden text-sm sm:inline">Selected Photos</span>
                    <span className="sm:hidden">Selected</span>
                  </span>

                  <span className="shrink-0 rounded-full bg-[#e9dfd5] px-2 py-0.5 text-[10px] font-semibold text-[#6f6154] transition-colors group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white">
                    {selectedPhotos.length}
                  </span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="unselected" className="mt-6">
                <div className="mb-4">
                  <h3 className="text-sm font-semibold text-[#29251f]">
                    Photos available for selection
                  </h3>

                  <p className="mt-1 text-[11px] text-[#887a6d]">
                    Click any photo to add it to your selected photos. It will
                    automatically be saved to your draft.
                  </p>
                </div>

                {renderPhotoGrid(
                  unselectedPhotos,
                  "All photos have been selected",
                  "You've added every available photo to your selection. You can review or remove photos in the Selected Photos tab.",
                )}
              </TabsContent>

              <TabsContent value="selected" className="mt-6">
                <div className="mb-4">
                  <h3 className="text-sm font-semibold text-[#29251f]">
                    Your selected photos
                  </h3>

                  <p className="mt-1 text-[11px] text-[#887a6d]">
                    These photos are currently saved in your draft. Click a
                    photo to remove it and move it back to Unselected Photos.
                  </p>
                </div>

                {renderPhotoGrid(
                  selectedGalleryPhotos,
                  "No photos selected yet",
                  "Choose photos from the Unselected Photos tab. Every photo you select will appear here automatically.",
                )}
              </TabsContent>
            </Tabs>
          </>
        )}

        {/* Submission actions */}
        {gallery.originalPhotos.length > 0 && !isSubmitted && (
          <>
            {draftSaveError && (
              <p className="mt-5 text-xs text-[#ae5d50]">
                Your draft has not been fully saved. Please try selecting again
                before submitting.
              </p>
            )}

            <div className="mt-7 flex flex-col gap-4 border-t border-[#eee6de] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-[#29251f]">
                  {selectedPhotos.length}{" "}
                  {selectedPhotos.length === 1 ? "photo" : "photos"} in your
                  draft
                </p>

                <p className="mt-1 flex items-center gap-1 text-[10px] text-[#887a6d]">
                  <Info size={14} className="animate-bounce" /> Review your selected photos before submitting.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={
                  selectedPhotos.length === 0 ||
                  isDraftSaving ||
                  isSaving ||
                  isSubmitting ||
                  !!draftSaveError
                }
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#29251f] px-7 py-3.5 text-xs font-semibold text-white transition hover:bg-[#493b30] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isDraftSaving || isSaving || isSubmitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    {isDraftSaving
                      ? "Saving your draft..."
                      : isSaving
                        ? "Saving your photos..."
                        : "Submitting your photos..."}
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    Submit Your Photos
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PhotoSelectionDetailsPage;
