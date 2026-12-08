import { formatInTimeZone } from "date-fns-tz";
import { id as localeId } from "date-fns/locale";

export const TZ = "Asia/Jakarta";

export function formatDate(date: Date | string, pattern = "d MMM yyyy"): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return formatInTimeZone(value, TZ, pattern, { locale: localeId });
}

export function formatDateTime(date: Date | string): string {
  return formatDate(date, "d MMM yyyy, HH.mm");
}

export function formatShortDate(date: Date | string): string {
  return formatDate(date, "d MMM");
}

export function formatLocalInput(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return formatInTimeZone(value, TZ, "yyyy-MM-dd'T'HH:mm");
}

export function formatRelativePeriod(end: Date, now = new Date()): number {
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86_400_000));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function jakartaDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return { year: get("year"), month: get("month"), day: get("day") };
}

export function jakartaDateISO(date = new Date()): string {
  const { year, month, day } = jakartaDateParts(date);
  return `${year}-${month}-${day}`;
}

export function isoDay(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function startOfJakartaDay(date = new Date()): Date {
  const iso = jakartaDateISO(date);
  return new Date(`${iso}T00:00:00+07:00`);
}

export function timeUntil(date: Date, now = new Date()): string {
  const ms = Math.max(0, date.getTime() - now.getTime());
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}j ${minutes}m`;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
