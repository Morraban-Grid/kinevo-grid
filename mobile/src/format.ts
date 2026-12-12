/** "45" -> "45 min", "90" -> "1h 30m", "120" -> "2h". */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** "2026-12-12" -> "Sat" (always evaluated in UTC, like the API). */
export function weekdayLabel(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  });
}

/** "weight-loss" -> "Weight loss", "beginner" -> "Beginner". */
export function humanize(value: string): string {
  const text = value.replace(/-/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "ana.smith@example.com" -> "ana.smith". */
export function emailName(email: string): string {
  return email.split('@')[0] ?? email;
}

/** ISO timestamp -> "Dec 12, 11:00 PM" in the device locale/time zone. */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
