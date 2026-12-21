const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseLocalDateParts(
  isoDate: string,
): { year: number; month: number; day: number } | null {
  const match = ISO_DATE_PATTERN.exec(isoDate.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/**
 * Formats a hotel-local YYYY-MM-DD date string without timezone shift.
 */
export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const trimmed = isoDate.trim();
  const parts = parseLocalDateParts(trimmed);
  if (ISO_DATE_PATTERN.test(trimmed)) {
    if (!parts) return "—";
    const monthLabel = MONTHS_SHORT[parts.month - 1];
    return `${parts.day} ${monthLabel} ${parts.year}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

/**
 * Formats an Asia/Kolkata schedule timestamp (e.g., for the 4 daily monitoring windows).
 */
export function formatScheduleTimeIST(isoTimestamp: string | null | undefined): string {
  if (!isoTimestamp) return "—";
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return "—";
  return `${new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).format(parsed)} IST`;
}

export function formatDateRange(
  checkIn: string | null | undefined,
  checkOut: string | null | undefined,
): string {
  if (!checkIn || !checkOut) return "—";
  const start = parseLocalDateParts(checkIn);
  const end = parseLocalDateParts(checkOut);
  if (!start || !end) {
    return `${formatDate(checkIn)} – ${formatDate(checkOut)}`;
  }

  const startMonth = MONTHS_SHORT[start.month - 1];
  const endMonth = MONTHS_SHORT[end.month - 1];

  if (start.year === end.year && start.month === end.month) {
    return `${start.day}–${end.day} ${startMonth} ${start.year}`;
  }
  if (start.year === end.year) {
    return `${start.day} ${startMonth}–${end.day} ${endMonth} ${start.year}`;
  }
  return `${start.day} ${startMonth} ${start.year}–${end.day} ${endMonth} ${end.year}`;
}

export function getNightsCount(
  checkIn: string | null | undefined,
  checkOut: string | null | undefined,
): number | null {
  if (!checkIn || !checkOut) return null;
  const start = parseLocalDateParts(checkIn);
  const end = parseLocalDateParts(checkOut);
  if (!start || !end) return null;

  const startUtc = Date.UTC(start.year, start.month - 1, start.day);
  const endUtc = Date.UTC(end.year, end.month - 1, end.day);
  const diffDays = Math.round((endUtc - startUtc) / 86_400_000);
  return diffDays > 0 ? diffDays : null;
}

export function formatRelativeTime(
  observedAtIso: string | null | undefined,
  now: Date = new Date(),
): string {
  if (!observedAtIso) return "unknown";
  const observed = new Date(observedAtIso);
  if (Number.isNaN(observed.getTime())) return "unknown";

  const diffSeconds = Math.floor((now.getTime() - observed.getTime()) / 1000);
  if (diffSeconds < 0) return "just now";
  if (diffSeconds < 60) return "just now";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
