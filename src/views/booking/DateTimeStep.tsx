import { useStudioAvailability } from "@/src/api/features/availability";

type DateTimeStepProps = {
  days: (Date | null)[];
  monthName: string;
  selectedDate: Date | null;
  selectedTime: string | null;
  makeupDurationMinutes: number;
  serviceDurationMinutes: number | null;
  onSelectDate: (date: Date) => void;
  onSelectTime: (time: string) => void;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  onBack: () => void;
  onContinue: () => void;
};

const formatDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours && remainingMinutes) {
    return `${hours} hour${hours > 1 ? "s" : ""} ${remainingMinutes} minutes`;
  }

  if (hours) {
    return `${hours} hour${hours > 1 ? "s" : ""}`;
  }

  return `${minutes} minutes`;
};

const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

// Monday–Saturday: 09:00–19:00
// Sunday: 13:00–19:00
// Only start times that let the session finish by closing time are listed.
const getOperatingHours = (date: Date, durationMinutes: number) => {
  const startHour = date.getDay() === 0 ? 13 : 9;
  const closingHour = 19;
  const lastStartHour = closingHour - Math.ceil(durationMinutes / 60);

  return Array.from(
    { length: Math.max(0, lastStartHour - startHour + 1) },
    (_, index) => {
      const hour = startHour + index;

      return {
        startTime: `${String(hour).padStart(2, "0")}:00`,
        endTime: `${String(hour + 1).padStart(2, "0")}:00`,
      };
    },
  );
};

const DateTimeStep = ({
  days,
  monthName,
  selectedDate,
  selectedTime,
  makeupDurationMinutes,
  serviceDurationMinutes,
  onSelectDate,
  onSelectTime,
  onPreviousMonth,
  onNextMonth,
  onBack,
  onContinue,
}: DateTimeStepProps) => {
  // Fetch availability for the month shown in the calendar.
  const monthDays = days.filter((day): day is Date => day !== null);
  const from = monthDays.length ? formatDateKey(monthDays[0]) : "";
  const to = monthDays.length
    ? formatDateKey(monthDays[monthDays.length - 1])
    : "";

  const { data, isLoading, isError, error, isFetching, refetch } =
    useStudioAvailability(from, to);

  const unavailableHours = data?.unavailableHours ?? [];
  const unavailableDates = data?.unavailableDates ?? [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const selectedDateKey = selectedDate
    ? formatDateKey(selectedDate)
    : null;

  const isHourUnavailable = (dateKey: string, startTime: string) => {
    // Times that have already started cannot be booked.
    if (new Date(`${dateKey}T${startTime}:00`) <= new Date()) return true;

    // Like the backend, check every hour the session would cover.
    const [hour, minute] = startTime.split(":").map(Number);
    const endMinute = hour * 60 + minute + (serviceDurationMinutes ?? 60);

    return unavailableHours.some((item) => {
      const fullHour = Number(item.startTime.slice(0, 2));

      return (
        item.date.slice(0, 10) === dateKey &&
        fullHour >= hour &&
        fullHour < Math.ceil(endMinute / 60)
      );
    });
  };

  const blockedDate = unavailableDates.find(
    (item) => item.date.slice(0, 10) === selectedDateKey,
  );

  const selectedDateHours = selectedDate
    ? getOperatingHours(selectedDate, serviceDurationMinutes ?? 60).map((hour) => ({
        ...hour,
        isUnavailable:
          !!blockedDate ||
          isHourUnavailable(selectedDateKey!, hour.startTime),
      }))
    : [];

  const hasAvailableSelectedHours = selectedDateHours.some(
    (hour) => !hour.isUnavailable,
  );

  const selectedTimeIsAvailable =
    !!selectedTime &&
    selectedDateHours.some(
      (hour) =>
        hour.startTime === selectedTime &&
        !hour.isUnavailable,
    );

  const canContinue =
    !!selectedDate &&
    selectedTimeIsAvailable &&
    hasAvailableSelectedHours &&
    !isLoading &&
    !isError;

  const isDateAvailable = (date: Date) => {
    const dateKey = formatDateKey(date);

    const dateWithoutTime = new Date(date);
    dateWithoutTime.setHours(0, 0, 0, 0);

    const isPast = dateWithoutTime < today;

    const isBlocked = unavailableDates.some(
      (item) => item.date.slice(0, 10) === dateKey,
    );

    if (isPast || isBlocked || isLoading || isError) {
      return false;
    }

    const hours = getOperatingHours(date, serviceDurationMinutes ?? 60);

    const hasAvailableHours = hours.some(
      (hour) => !isHourUnavailable(dateKey, hour.startTime),
    );

    return hasAvailableHours;
  };

  return (
    <div className="anim-fade-up">
      <h2 className="mb-8 font-['Fraunces'] text-[26px] font-light italic text-[#2C2825]">
        Pick your date & time
      </h2>

      {isError && (
        <div
          role="alert"
          className="mb-8 border border-red-200 bg-red-50 p-4 font-['Outfit'] text-sm text-red-700"
        >
          <p>
            {error instanceof Error
              ? error.message
              : "Could not load availability."}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="mt-2 underline underline-offset-2 disabled:opacity-50"
          >
            {isFetching ? "Retrying..." : "Try again"}
          </button>
        </div>
      )}

      {makeupDurationMinutes > 0 && (
        <div className="mb-8 border-2 border-[#7B6B52] bg-[#EDE3D6] p-5">
          <p className="mb-2 font-['Outfit'] text-xs font-bold uppercase tracking-[0.14em] text-[#7B6B52]">
            Important: Makeup Scheduling
          </p>

          <h3 className="mb-3 font-['Fraunces'] text-2xl font-semibold text-[#2C2825]">
            Your makeup time takes {formatDuration(makeupDurationMinutes)}.
          </h3>

          <p className="font-['Outfit'] text-sm leading-relaxed text-[#2C2825]">
            Please choose your photoshoot start time with your makeup
            preparation time in mind. Your makeup will be scheduled to
            finish just before your photoshoot begins.
          </p>

          <p className="mt-3 font-['Outfit'] text-sm font-bold text-[#7B6B52]">
            IMPORTANT: The time slots below are for your PHOTOSHOOT
            start time, NOT your makeup start time.
          </p>
        </div>
      )}

      <div className="mb-10 grid grid-cols-1 gap-10 md:grid-cols-2">
        {/* Calendar */}
        <div className="bg-[#EDE3D6] p-6 md:p-7">
          <div className="mb-5 flex items-center justify-between">
            <button
              onClick={onPreviousMonth}
              className="text-xl text-[#2C2825] transition-opacity hover:opacity-60"
            >
              ←
            </button>

            <p className="font-['Outfit'] text-xs font-semibold uppercase tracking-[0.1em] text-[#2C2825]">
              {monthName}
            </p>

            <button
              onClick={onNextMonth}
              className="text-xl text-[#2C2825] transition-opacity hover:opacity-60"
            >
              →
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
              <div
                key={day}
                className="py-2 text-center font-['Outfit'] text-[10px] tracking-[0.08em] text-[#9E9180]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              if (!day) {
                return <div key={index} />;
              }

              const available =
                !isLoading && !isError && isDateAvailable(day);

              const isSelected =
                selectedDate?.toDateString() === day.toDateString();

              return (
                <button
                  key={index}
                  disabled={!available}
                  onClick={() => onSelectDate(day)}
                  className={`flex aspect-square items-center justify-center rounded-full font-['Outfit'] text-xs transition-colors ${
                    isSelected
                      ? "bg-[#2C2825] text-[#F7F0E8]"
                      : available
                        ? "text-[#2C2825] hover:bg-[#DDD4C5]"
                        : "cursor-default text-[#9E9180] opacity-35"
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
              ? selectedDate.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })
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
                  Could not load time slots. Please try again.
                </p>
              ) : (
                <>
                  {selectedTime &&
                    !selectedTimeIsAvailable &&
                    hasAvailableSelectedHours && (
                      <p
                        role="alert"
                        className="mb-4 border border-red-200 bg-red-50 p-4 font-['Outfit'] text-sm text-red-700"
                      >
                        {formatTime(selectedTime)} is no longer available.
                        Please choose another time.
                      </p>
                    )}

                  {!hasAvailableSelectedHours && (
                    <p className="mb-4 border border-red-200 bg-red-50 p-4 font-['Outfit'] text-sm leading-relaxed text-red-700">
                      {blockedDate?.notes ??
                        "Sorry, this date has no available times."}{" "}
                      Please select another date.
                    </p>
                  )}

                  {selectedDateHours.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      {selectedDateHours.map((hour) => {
                        const isSelected =
                          selectedTime === hour.startTime;

                        return (
                          <button
                            key={hour.startTime}
                            disabled={hour.isUnavailable}
                            onClick={() => onSelectTime(hour.startTime)}
                            className={`border px-3 py-3 font-['Outfit'] text-sm transition-all ${
                              isSelected
                                ? "border-[#2C2825] bg-[#2C2825] text-[#F7F0E8]"
                                : hour.isUnavailable
                                  ? "cursor-not-allowed border-[#DDD4C5] text-[#9E9180] opacity-40"
                                  : "border-[#DDD4C5] bg-transparent text-[#2C2825] text-[#2C2825] hover:bg-[#EDE3D6]"
                            }`}
                          >
                            {formatTime(hour.startTime)}
                            {hour.isUnavailable && (
                              <span className="ml-1 text-[10px]">
                                Unavailable
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="font-['Outfit'] text-sm text-[#9E9180]">
                      No time slots available for this date.
                    </p>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex gap-4">
        <button
          onClick={onBack}
          className="border border-[#DDD4C5] bg-transparent px-7 py-3.5 font-['Outfit'] text-xs font-medium uppercase tracking-[0.14em] text-[#2C2825]"
        >
          Back
        </button>

        <button
          onClick={onContinue}
          disabled={!canContinue}
          className={`px-10 py-3.5 font-['Outfit'] text-xs font-medium uppercase tracking-[0.16em] text-[#F7F0E8] ${
            canContinue
              ? "cursor-pointer bg-[#2C2825]"
              : "cursor-not-allowed bg-[#DDD4C5]"
          }`}
        >
          Continue
        </button>
      </div>
    </div>
  );
};

export default DateTimeStep;