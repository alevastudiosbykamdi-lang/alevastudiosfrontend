"use client";

import { useState } from "react";

export type TimeSlot = {
  /** 24-hour value, e.g. "14:30". This is what gets passed to onTimeChange. */
  value: string;
  /** Optional custom label. Defaults to "2:30 PM". */
  label?: string;
  disabled?: boolean;
  /** Small note shown on a disabled slot. Defaults to "Full". */
  note?: string;
};

type DateTimePickerProps = {
  /** Selected date as "YYYY-MM-DD", or "" for none. */
  date: string;
  /** Selected time as "HH:mm", or "" for none. */
  time: string;
  onDateChange: (date: string) => void;
  onTimeChange: (time: string) => void;
  /** Earliest selectable date. Defaults to today. */
  min?: string;
  /** Latest selectable date. */
  max?: string;
  /** 0 = Sunday (default), 1 = Monday. */
  weekStartsOn?: 0 | 1;
  /** Return true to block a specific date (days off, fully booked, etc). */
  isDateDisabled?: (date: Date) => boolean;
  /**
   * Time slots to offer. Pass an array for the same slots every day, or a
   * function that returns slots for a given "YYYY-MM-DD" date.
   */
  timeSlots?: TimeSlot[] | ((dateKey: string) => TimeSlot[]);
  /** Fires when the visible month changes, e.g. to fetch availability. Month is 0-11. */
  onMonthChange?: (year: number, month: number) => void;
  isLoading?: boolean;
  isError?: boolean;
  /** Makes native form validation require both a date and a time. */
  required?: boolean;
  className?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

const toISO = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const parseISO = (value?: string): Date | null => {
  if (!value) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const parsed = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );

  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

const formatTime = (value: string) => {
  const [hours, minutes] = value.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;

  return `${hour}:${pad(minutes)} ${period}`;
};

/** Builds slots like 08:00, 09:00 ... 18:00. */
export const generateTimeSlots = (
  start = "08:00",
  end = "18:00",
  stepMinutes = 60,
): TimeSlot[] => {
  const toMinutes = (value: string) => {
    const [h, m] = value.split(":").map(Number);
    return h * 60 + m;
  };

  const slots: TimeSlot[] = [];

  for (let t = toMinutes(start); t <= toMinutes(end); t += stepMinutes) {
    slots.push({ value: `${pad(Math.floor(t / 60))}:${pad(t % 60)}` });
  }

  return slots;
};

const DEFAULT_SLOTS = generateTimeSlots();

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});

const fullDateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

const ariaDateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export const DateTimePicker = ({
  date,
  time,
  onDateChange,
  onTimeChange,
  min,
  max,
  weekStartsOn = 0,
  isDateDisabled,
  timeSlots = DEFAULT_SLOTS,
  onMonthChange,
  isLoading = false,
  isError = false,
  required = false,
  className = "",
}: DateTimePickerProps) => {
  const selectedDate = parseISO(date);
  const minISO = min ?? toISO(new Date());
  const maxISO = max ?? null;
  const unavailableState = isLoading || isError;

  const [view, setView] = useState(() => {
    const initial = selectedDate ?? parseISO(minISO) ?? new Date();
    return monthStart(initial);
  });

  const resolveSlots = (dateKey: string) =>
    typeof timeSlots === "function" ? timeSlots(dateKey) : timeSlots;

  const isDayDisabled = (day: Date) => {
    const iso = toISO(day);

    return (
      unavailableState ||
      iso < minISO ||
      Boolean(maxISO && iso > maxISO) ||
      Boolean(isDateDisabled?.(day))
    );
  };

  const changeMonth = (delta: number) => {
    const next = new Date(view.getFullYear(), view.getMonth() + delta, 1);

    setView(next);
    onMonthChange?.(next.getFullYear(), next.getMonth());
  };

  const handleSelectDate = (day: Date) => {
    const iso = toISO(day);
    onDateChange(iso);

    // Drop the chosen time if it isn't offered on the new date.
    if (time) {
      const match = resolveSlots(iso).find((slot) => slot.value === time);

      if (!match || match.disabled) onTimeChange("");
    }
  };

  // Month grid
  const year = view.getFullYear();
  const month = view.getMonth();
  const offset = (new Date(year, month, 1).getDay() - weekStartsOn + 7) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days: (Date | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from(
      { length: daysInMonth },
      (_, index) => new Date(year, month, index + 1),
    ),
  ];

  const weekdayLabels = [
    ...WEEKDAYS.slice(weekStartsOn),
    ...WEEKDAYS.slice(0, weekStartsOn),
  ];

  const prevDisabled = toISO(new Date(year, month, 0)) < minISO;
  const nextDisabled = Boolean(
    maxISO && toISO(new Date(year, month + 1, 1)) > maxISO,
  );

  const todayISO = toISO(new Date());
  const slots = selectedDate ? resolveSlots(date) : [];

  return (
    <div className={`relative grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10 ${className}`}>
      {/* Calendar */}
      <div className="bg-[#EDE3D6] p-6 md:p-7">
        <div className="mb-5 flex items-center justify-between">
          <button
            type="button"
            aria-label="Previous month"
            disabled={prevDisabled}
            onClick={() => changeMonth(-1)}
            className="text-xl text-[#2C2825] transition-opacity hover:opacity-60 disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:opacity-25"
          >
            ←
          </button>

          <p
            aria-live="polite"
            className="font-['Outfit'] text-xs font-semibold uppercase tracking-[0.1em] text-[#2C2825]"
          >
            {monthFormat.format(view)}
          </p>

          <button
            type="button"
            aria-label="Next month"
            disabled={nextDisabled}
            onClick={() => changeMonth(1)}
            className="text-xl text-[#2C2825] transition-opacity hover:opacity-60 disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:opacity-25"
          >
            →
          </button>
        </div>

        <div className="mb-2 grid grid-cols-7">
          {weekdayLabels.map((label) => (
            <div
              key={label}
              className="py-2 text-center font-['Outfit'] text-[10px] tracking-[0.08em] text-[#9E9180]"
            >
              {label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {days.map((day, index) => {
            if (!day) return <div key={`blank-${index}`} />;

            const iso = toISO(day);
            const disabled = isDayDisabled(day);
            const isSelected = iso === date;
            const isToday = iso === todayISO;

            return (
              <button
                key={iso}
                type="button"
                disabled={disabled}
                aria-label={ariaDateFormat.format(day)}
                aria-pressed={isSelected}
                aria-current={isToday ? "date" : undefined}
                onClick={() => handleSelectDate(day)}
                className={`flex aspect-square items-center justify-center rounded-full font-['Outfit'] text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B6B52]/50 ${
                  isSelected
                    ? "bg-[#2C2825] text-[#F7F0E8]"
                    : disabled
                      ? "cursor-default text-[#9E9180] opacity-35"
                      : `text-[#2C2825] hover:bg-[#DDD4C5] ${isToday ? "font-bold" : ""}`
                }`}
              >
                {day.getDate()}
              </button>
            );
          })}
        </div>

        <div className="mt-4 font-['Outfit'] text-[10px] text-[#9E9180]">
          {isLoading
            ? "Loading availability..."
            : isError
              ? "Unable to load availability"
              : "Greyed dates are unavailable"}
        </div>
      </div>

      {/* Time slots */}
      <div>
        <p className="mb-4 font-['Outfit'] text-xs font-medium uppercase tracking-[0.1em] text-[#9E9180]">
          {selectedDate
            ? fullDateFormat.format(selectedDate)
            : "Select a date first"}
        </p>

        {selectedDate && (
          <>
            {isLoading ? (
              <p className="font-['Outfit'] text-sm text-[#9E9180]">
                Loading time slots...
              </p>
            ) : isError ? (
              <p className="font-['Outfit'] text-sm text-red-600">
                Could not load available time slots. Please try again.
              </p>
            ) : slots.length > 0 ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-2">
                {slots.map((slot) => {
                  const isSelected = time === slot.value;

                  return (
                    <button
                      key={slot.value}
                      type="button"
                      disabled={slot.disabled}
                      aria-pressed={isSelected}
                      onClick={() => onTimeChange(slot.value)}
                      className={`border px-3 py-3 font-['Outfit'] text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B6B52]/50 ${
                        isSelected
                          ? "border-[#2C2825] bg-[#2C2825] text-[#F7F0E8]"
                          : slot.disabled
                            ? "cursor-not-allowed border-[#DDD4C5] text-[#9E9180] opacity-40"
                            : "border-[#DDD4C5] bg-transparent text-[#2C2825] hover:bg-[#EDE3D6]"
                      }`}
                    >
                      {slot.label ?? formatTime(slot.value)}

                      {slot.disabled && (
                        <span className="ml-1 text-[10px]">
                          {slot.note ?? "Full"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="font-['Outfit'] text-sm text-[#9E9180]">
                No available time slots for this date.
              </p>
            )}
          </>
        )}
      </div>

      {/* Lets native form validation work with the custom controls. */}
      {required && (
        <>
          <input
            tabIndex={-1}
            aria-hidden="true"
            required
            value={date}
            onChange={() => undefined}
            className="pointer-events-none absolute bottom-0 left-1/4 h-px w-px opacity-0"
          />
          <input
            tabIndex={-1}
            aria-hidden="true"
            required
            value={time}
            onChange={() => undefined}
            className="pointer-events-none absolute bottom-0 left-3/4 h-px w-px opacity-0"
          />
        </>
      )}
    </div>
  );
};

export default DateTimePicker;