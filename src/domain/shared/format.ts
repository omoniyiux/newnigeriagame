// Locale-independent formatting so explanations are identical on server, client and in tests.

function groupThousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** 4_050_000 kobo to "₦40,500". Shows kobo only when non-zero. */
export function formatNaira(kobo: number): string {
  const abs = Math.abs(kobo);
  const naira = Math.floor(abs / 100);
  const rem = abs % 100;
  const body = `₦${groupThousands(naira)}${rem === 0 ? "" : `.${String(rem).padStart(2, "0")}`}`;
  return kobo < 0 ? `-${body}` : body;
}

export function formatSignedNaira(kobo: number): string {
  return kobo > 0 ? `+${formatNaira(kobo)}` : formatNaira(kobo);
}

/** 1000 to "16 h 40 min". */
export function formatDuration(minutes: number): string {
  const abs = Math.round(Math.abs(minutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const body = h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
  return minutes < 0 && abs > 0 ? `-${body}` : body;
}

export function formatSignedDuration(minutes: number): string {
  return minutes > 0 ? `+${formatDuration(minutes)}` : formatDuration(minutes);
}

const UNIT_SUFFIX: Record<string, string> = {
  kobo_per_day: " a day",
  kobo_per_trip: " a trip",
  minutes_per_day: " a day",
  minutes_per_trip: " a trip",
};

/** Human-readable parameter value, e.g. ("kobo_per_trip", 70000) to "₦700 a trip". */
export function formatParameterValue(unit: string, value: number): string {
  switch (unit) {
    case "kobo":
    case "kobo_per_day":
    case "kobo_per_trip":
      return formatNaira(value) + (UNIT_SUFFIX[unit] ?? "");
    case "minutes":
    case "minutes_per_day":
    case "minutes_per_trip":
      return formatDuration(value) + (UNIT_SUFFIX[unit] ?? "");
    case "days":
      return `${value} ${value === 1 ? "day" : "days"}`;
    case "trips_per_day":
      return `${value} ${value === 1 ? "trip" : "trips"} a day`;
    case "skill_levels":
      return `${value} ${value === 1 ? "level" : "levels"}`;
    case "kobo_per_hour":
      return `${formatNaira(value)} an hour`;
    case "clock_minutes":
      return formatClock(value);
    case "sessions":
      return `${value} ${value === 1 ? "session" : "sessions"}`;
    case "energy":
      return `${value} energy`;
    case "energy_per_hour":
      return `${value} energy an hour`;
    case "percent":
      return `${value}%`;
    default:
      return String(value);
  }
}

/** Minutes since midnight to "16:40". */
export function formatClock(minuteOfDay: number): string {
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
