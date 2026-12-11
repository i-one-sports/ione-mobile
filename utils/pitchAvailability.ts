import dayjs from "dayjs";
import { PitchAvailability } from "@/components/typings/tournament";
import { fWindow, minutesOf, PlayingDay } from "@/utils/tournament";

// Pitch calendars (GET /location/:id/availability) are in Lagos time.
// Africa/Lagos is UTC+1 all year (no daylight saving), so a fixed offset is
// exact, whatever the phone's time zone.
const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const DAY_MIN = 24 * 60;

/** Today in Lagos, YYYY-MM-DD. */
export const lagosToday = () =>
  new Date(Date.now() + LAGOS_OFFSET_MS).toISOString().slice(0, 10);

/** "2026-12" for every month the days touch, in order. */
export const monthsOf = (days: PlayingDay[]) => [
  ...new Set(days.map((d) => d.date.slice(0, 7))),
];

export interface Busy {
  /** Minutes after Lagos midnight on that day (0–1440). */
  start: number;
  end: number;
  kind: "SESSION" | "TOURNAMENT";
}

/** The busy times on one Lagos day. One that crosses midnight is on both. */
export function busyOn(av: PitchAvailability, date: string): Busy[] {
  const midnight = Date.parse(`${date}T00:00:00Z`) - LAGOS_OFFSET_MS;
  return av.busy
    .map((b) => ({
      start: (Date.parse(b.start) - midnight) / 60000,
      end: (Date.parse(b.end) - midnight) / 60000,
      kind: b.kind,
    }))
    .filter((b) => b.end > 0 && b.start < DAY_MIN)
    .map((b) => ({
      ...b,
      start: Math.max(0, b.start),
      end: Math.min(DAY_MIN, b.end),
    }));
}

/** Are these hours inside the pitch's opening hours? Unset = yes. */
export function insideOpening(
  av: PitchAvailability,
  start: number,
  end: number,
) {
  if (!av.openingHour || !av.closingHour) return true;
  const open = minutesOf(av.openingHour);
  const close = minutesOf(av.closingHour);
  if (open === close) return true; // open 24 hours
  if (close > open) return start >= open && end <= close;
  // Open overnight, e.g. 18:00–02:00.
  return start >= open || end <= close;
}

export type DayStatus = "FREE" | "PARTLY" | "CLASH" | "CLOSED" | "PAST";

export interface DayCheck {
  status: DayStatus;
  /** Busy times overlapping the organiser's hours. */
  clashes: Busy[];
  /** The longest free stretch inside the organiser's hours (whole half hours). */
  gap: { start: number; end: number } | null;
}

/**
 * The docs' rules: free = nothing that day; partly booked = something that
 * day, none of it in your hours; clash = something overlaps your hours.
 * Also: outside the pitch's opening hours (submit refuses it), and past days.
 */
export function checkDay(av: PitchAvailability, day: PlayingDay): DayCheck {
  const busy = busyOn(av, day.date);
  const clashes = busy.filter((b) => b.start < day.end && b.end > day.start);
  const status: DayStatus =
    day.date < lagosToday()
      ? "PAST"
      : !insideOpening(av, day.start, day.end)
        ? "CLOSED"
        : clashes.length
          ? "CLASH"
          : busy.length
            ? "PARTLY"
            : "FREE";
  return { status, clashes, gap: clashes.length ? freeGap(day, busy) : null };
}

function freeGap(day: PlayingDay, busy: Busy[]) {
  let best: { start: number; end: number } | null = null;
  let from = day.start;
  const taken = [...busy].sort((a, b) => a.start - b.start);
  for (const b of [...taken, { start: day.end, end: day.end }]) {
    const to = Math.min(b.start, day.end);
    // Whole half hours, as the hours pickers offer.
    const s = Math.ceil(from / 30) * 30;
    const e = Math.floor(to / 30) * 30;
    if (e - s >= 30 && (!best || e - s > best.end - best.start))
      best = { start: s, end: e };
    from = Math.max(from, b.end);
    if (from >= day.end) break;
  }
  return best;
}

/** 840, 960 → "2–4 PM" */
export const fSpan = (start: number, end: number) => {
  const base = dayjs().startOf("day");
  return fWindow(
    base.add(start, "minute").toISOString(),
    base.add(end, "minute").toISOString(),
  );
};

/** The pitch's opening hours, e.g. "6 AM–11 PM", or null if not set. */
export const fOpening = (av: PitchAvailability) =>
  av.openingHour && av.closingHour
    ? fSpan(minutesOf(av.openingHour), minutesOf(av.closingHour))
    : null;
