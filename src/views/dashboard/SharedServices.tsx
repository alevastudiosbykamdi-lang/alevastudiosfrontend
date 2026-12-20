"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"; 
import {
  useCustomerSharedServiceBookings,
  type SharedServiceBooking,
  type SharedServiceBookingStatus,
  type SharedServicePayment,
  type SharedServicePaymentStatus,
  type SharedServiceType,
} from "@/src/api/features/shared-service";
import { DataTable } from "@/src/components/shared/Table";

type Booking = SharedServiceBooking & {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  specialRequests?: string | null;
};

interface SharedServiceBookingsProps {
  type: SharedServiceType;
  title?: string;
  description?: string;
  /** Where the "Book a service" link goes in the empty state. */
  browseHref?: string;
}

// ------------------------------------------------------------
// Static content
// ------------------------------------------------------------

const defaults: Record<
  SharedServiceType,
  { title: string; description: string; noun: string }
> = {
  makeup: {
    title: "Makeup bookings",
    description: "Your makeup appointments and their payment status.",
    noun: "makeup",
  },
  videography: {
    title: "Videography bookings",
    description: "Your videography sessions and their payment status.",
    noun: "videography",
  },
  rentals: {
    title: "Rental bookings",
    description: "Your equipment and space rentals and their payment status.",
    noun: "rental",
  },
};

const bookingStatusStyles: Record<
  SharedServiceBookingStatus,
  { label: string; className: string }
> = {
  pending_review: {
    label: "Pending review",
    className: "bg-amber-100 text-amber-800",
  },
  in_progress: {
    label: "In progress",
    className: "bg-sky-100 text-sky-800",
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-100 text-emerald-800",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-stone-200 text-stone-600",
  },
};

const paymentStatusStyles: Record<
  SharedServicePaymentStatus,
  { label: string; className: string }
> = {
  initializing: {
    label: "Initializing",
    className: "bg-stone-200 text-stone-600",
  },
  pending: { label: "Pending", className: "bg-amber-100 text-amber-800" },
  pending_approval: {
    label: "Awaiting approval",
    className: "bg-amber-100 text-amber-800",
  },
  paid: { label: "Paid", className: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "Rejected", className: "bg-red-100 text-red-700" },
  failed: { label: "Failed", className: "bg-red-100 text-red-700" },
};

// ------------------------------------------------------------
// Formatters
// ------------------------------------------------------------

const formatMoney = (value: number | null | undefined) =>
  `₦${Number(value ?? 0).toLocaleString("en-NG")}`;

// bookingDate is "YYYY-MM-DD". Build the date from parts so the timezone
// can never shift it by a day.
const formatDate = (value: string) => {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return value;

  return new Date(y, m - 1, d).toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return value;

  const period = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${period}`;
};

const formatDateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Africa/Lagos",
      })
    : "-";

const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

const getQuantityLine = (booking: Booking) => {
  switch (booking.type) {
    case "makeup":
      return booking.numberOfPeople
        ? {
            label: "People",
            value: String(booking.numberOfPeople),
          }
        : null;

    case "videography":
    case "rentals": {
      const hours =
        booking.durationHours ??
        (booking.endTime
          ? (minutes(booking.endTime) - minutes(booking.startTime)) / 60
          : null);

      return hours ? { label: "Duration", value: `${hours} hr` } : null;
    }

    default:
      return null;
  }
};

// The most relevant payment to show in the table: latest first.
const getLatestPayment = (booking: Booking): SharedServicePayment | null =>
  [...(booking.payments ?? [])].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0] ?? null;

// ------------------------------------------------------------
// Small pieces
// ------------------------------------------------------------

const Pill = ({
  label,
  className,
}: {
  label: string;
  className: string;
}) => (
  <span
    className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium ${className}`}
  >
    {label}
  </span>
);

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="border-t border-[#e5dacd] pt-5">
    <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2c2825]">
      {title}
    </h3>
    {children}
  </section>
);

const Row = ({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) => (
  <div className="flex items-start justify-between gap-6 py-2 text-[13px]">
    <span className="shrink-0 text-[#6f6459]">{label}</span>
    <span className="text-right font-medium text-[#2c2825]">
      {value || "-"}
    </span>
  </div>
);

// ------------------------------------------------------------
// Details dialog
// ------------------------------------------------------------

const BookingDetailsDialog = ({
  booking,
  onClose,
}: {
  booking: Booking | null;
  onClose: () => void;
}) => {
  const quantity = booking ? getQuantityLine(booking) : null;
  const summary = booking?.financialSummary;

  return (
    <Dialog open={!!booking} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-[#e5dacd] bg-white font-['Outfit'] text-[#2C2825] sm:max-w-xl">
        {booking && (
          <>
            <DialogHeader className="text-left">
              <Pill {...bookingStatusStyles[booking.status]} />
              <DialogTitle className="break-all pt-1 text-base font-semibold">
                {booking.bookingReference}
              </DialogTitle>
              <DialogDescription className="text-[13px] text-[#6f6459]">
                {booking.service?.name}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              <Section title="Schedule">
                <div className="divide-y divide-[#f0e8dc]">
                  <Row label="Date" value={formatDate(booking.bookingDate)} />
                  <Row
                    label="Time"
                    value={`${formatTime(booking.startTime)}${
                      booking.endTime
                        ? ` - ${formatTime(booking.endTime)}`
                        : ""
                    }`}
                  />
                  {quantity && (
                    <Row label={quantity.label} value={quantity.value} />
                  )}
                </div>
              </Section>

              {booking.items?.length > 0 && (
                <Section title="Items">
                  <div className="space-y-2">
                    {booking.items.map((item) => (
                      <div
                        key={`${item.itemType}-${item.id}`}
                        className="flex items-center justify-between gap-4 rounded-md border border-[#e5dacd] bg-[#faf6f0] px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#6f6459]">
                            {item.itemType === "addon" ? "Add-on" : "Service"}
                            {" · "}
                            {item.quantity} × {formatMoney(item.unitPrice)}
                          </p>
                        </div>
                        <span className="shrink-0 text-[14px] font-semibold">
                          {formatMoney(item.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              <Section title="Contact">
                <div className="divide-y divide-[#f0e8dc]">
                  <Row label="Name" value={booking.name} />
                  <Row label="Email" value={booking.email} />
                  <Row label="Phone" value={booking.phone} />
                  <Row label="Location" value={booking.location} />
                  {booking.specialRequests && (
                    <Row
                      label="Special requests"
                      value={booking.specialRequests}
                    />
                  )}
                  {booking.notes &&
                    booking.notes !== booking.specialRequests && (
                      <Row label="Notes" value={booking.notes} />
                    )}
                </div>
              </Section>

              <Section title="Payment summary">
                <div className="divide-y divide-[#f0e8dc]">
                  <Row
                    label="Total"
                    value={formatMoney(
                      summary?.totalBookingCost ?? booking.total,
                    )}
                  />
                  <Row
                    label="Deposit required"
                    value={formatMoney(summary?.initialDepositRequired)}
                  />
                  <Row
                    label="Paid"
                    value={formatMoney(summary?.totalPaidApproved)}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between rounded-md bg-[#2c2825] px-4 py-3 text-white">
                  <span className="text-[12px] uppercase tracking-wider text-white/70">
                    Outstanding
                  </span>
                  <span className="text-[15px] font-semibold">
                    {formatMoney(summary?.totalOutstanding)}
                  </span>
                </div>
              </Section>

              {booking.payments?.length > 0 && (
                <Section title="Payments">
                  <div className="space-y-2">
                    {booking.payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="rounded-md border border-[#e5dacd] bg-[#faf6f0] px-4 py-3 text-[13px]"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold">
                            {payment.method === "paystack"
                              ? "Paystack"
                              : "Bank transfer"}{" "}
                            · {formatMoney(payment.amount)}
                          </span>
                          <Pill
                            {...paymentStatusStyles[payment.paymentStatus]}
                          />
                        </div>

                        <p className="mt-1.5 break-all text-[12px] text-[#6f6459]">
                          {payment.reference}
                        </p>
                        <p className="text-[12px] text-[#6f6459]">
                          {formatDateTime(
                            payment.submittedAt ?? payment.createdAt,
                          )}
                        </p>

                        {payment.paymentRejectionReason && (
                          <p className="mt-2 text-[12px] font-medium text-red-700">
                            Rejected: {payment.paymentRejectionReason}
                          </p>
                        )}

                        {payment.receiptUrl && (
                          <a
                            href={payment.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-block text-[12px] font-medium underline underline-offset-2"
                          >
                            View receipt
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              <p className="border-t border-[#e5dacd] pt-4 text-[12px] text-[#6f6459]">
                Booked {formatDateTime(booking.createdAt)}
              </p>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

// ------------------------------------------------------------
// Main reusable component
// ------------------------------------------------------------

export function SharedServiceBookings({
  type,
  title,
  description,
  browseHref = `/shared-service/${type}`,
}: SharedServiceBookingsProps) {
  const content = defaults[type];
  const [selected, setSelected] = useState<Booking | null>(null);

  const { data, isLoading, isError, refetch, isFetching } =
    useCustomerSharedServiceBookings(type);

  const bookings = (Array.isArray(data) ? data : []) as Booking[];

  const columns = [
    {
      header: "Reference",
      cell: (row: Booking) => (
        <span className="font-medium">{row.bookingReference}</span>
      ),
    },
    {
      header: "Service",
      cell: (row: Booking) => row.service?.name ?? "-",
    },
    {
      header: "Date & time",
      cell: (row: Booking) => (
        <div>
          <p>{formatDate(row.bookingDate)}</p>
          <p className="text-[11px] text-[#887a6d]">
            {formatTime(row.startTime)}
          </p>
        </div>
      ),
    },
    {
      header: "Status",
      cell: (row: Booking) => <Pill {...bookingStatusStyles[row.status]} />,
    },
    {
      header: "Payment",
      cell: (row: Booking) => {
        const payment = getLatestPayment(row);

        return payment ? (
          <Pill {...paymentStatusStyles[payment.paymentStatus]} />
        ) : (
          <span className="text-[11px] text-[#887a6d]">Not paid</span>
        );
      },
    },
    {
      header: "Total",
      cell: (row: Booking) => formatMoney(row.total),
    },
  ];

  return (
    <div className="font-['Outfit'] text-[#2C2825]">
      <div className="mb-6">
        <h1 className="text-2xl font-medium">{title ?? content.title}</h1>
        <p className="mt-1 text-[13px] text-[#887a6d]">
          {description ?? content.description}
        </p>
      </div>

      {isError ? (
        <div className="border border-[#dcd1c2] bg-white/30 px-6 py-14 text-center">
          <p className="text-sm">We couldn&apos;t load your bookings.</p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="mt-4 bg-[#2C2825] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#9b654b] disabled:opacity-50"
          >
            {isFetching ? "Retrying..." : "Try again"}
          </button>
        </div>
      ) : isLoading ? (
      <div className="flex min-h-[180px] items-center justify-center border border-[#dcd1c2] bg-white/30">
    <p className="text-sm text-[#887a6d]">
      Loading your bookings...
    </p>
  </div>
      ) : (
        <DataTable
          columns={columns}
          data={bookings}
          onRowClick={setSelected}
          emptyMessage={`You have no ${content.noun} bookings yet.`}
        />
      )}

      {!isLoading && !isError && bookings.length === 0 && (
        <div className="mt-6 text-center">
          <Link
            href={browseHref}
            className="inline-flex bg-[#2C2825] px-6 py-3 text-xs font-medium text-white transition hover:bg-[#9b654b]"
          >
            Browse {content.noun} services
          </Link>
        </div>
      )}

      <BookingDetailsDialog
        booking={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}

export default SharedServiceBookings;