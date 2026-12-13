import { addDays, format } from "date-fns";

/**
 * Returns YYYY-MM-DD in the user's IANA timezone (defaults to browser/UTC).
 */
export function getTodayDateString(
  timezone?: string | null,
  now: Date = new Date()
): string {
  if (timezone) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(now);
      const year = parts.find((p) => p.type === "year")?.value;
      const month = parts.find((p) => p.type === "month")?.value;
      const day = parts.find((p) => p.type === "day")?.value;
      if (year && month && day) {
        return `${year}-${month}-${day}`;
      }
    } catch {
      // Fallback to local date formatting if timezone is invalid
    }
  }
  return format(now, "yyyy-MM-dd");
}

/**
 * Returns YYYY-MM-DD offset by N days from a YYYY-MM-DD base date.
 */
export function addDaysToDateString(baseDate: string, days: number): string {
  const [y, m, d] = baseDate.split("-").map(Number);
  if (!y || !m || !d) return baseDate;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return format(addDays(dt, days), "yyyy-MM-dd");
}

/**
 * Returns a calm time-of-day greeting.
 */
export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/**
 * Formats YYYY-MM-DD for display (e.g., "Sun, Dec 13").
 */
export function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return format(dt, "EEE, MMM d");
}
