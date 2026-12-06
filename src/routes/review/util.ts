export function truncate(str: string, maxLength: number) {
  return str.length > maxLength ? str.slice(0, maxLength) : str;
}

/**
 * "10 July 2026 11:49:03 AM", in the viewer's local time. Spelled-out month so day/month order
 * can't be misread; the time is en-US for the uppercase AM/PM (en-GB writes "am").
 *
 * Returns `fallback` for a missing or unparseable value instead of throwing: callers run inside
 * render/useMemo, where a throw blanks the screen, and the API sends these timestamps as nullable.
 */
export function formatDateTime(
  value: string | null | undefined,
  fallback = "—",
): string {
  if (!value) return fallback;
  const date = new Date(value);
  if (isNaN(date.getTime())) return fallback;

  const day = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const time = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  return `${day} ${time}`;
}
