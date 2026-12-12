import dayjs from "dayjs";
import {
  CreateTournamentPayload,
  EstimateTournamentPayload,
  Fixture,
  PitchDaysInput,
  PublicUser,
  TournamentCreateForm,
  TournamentFormat,
  TournamentGroups,
  TournamentPitch,
  TournamentSnapshot,
  TournamentStatus,
} from "@/components/typings/tournament";
import { Toast } from "toastify-react-native";
import { formatKoboAsNaira } from "@/utils/currency";

export const formatLabel: Record<TournamentFormat, string> = {
  KNOCKOUT: "Knockout",
  LEAGUE: "League",
  GROUPS_KNOCKOUT: "Groups + KO",
};

export const statusLabel: Record<TournamentStatus, string> = {
  DRAFT: "Draft",
  PENDING_PITCH_APPROVAL: "Waiting for pitch owners",
  OPEN: "Entries open",
  AWAITING_DECISION: "Entries closed",
  TEAMS_LOCKED: "Teams confirmed",
  SCHEDULED: "Fixtures out",
  LIVE: "Live",
  COMPLETED: "Finished",
  CANCELLED: "Cancelled",
};

/** The organiser can edit (name, description, prize) and cancel until play starts. */
export const EDITABLE_STATUSES: TournamentStatus[] = [
  "DRAFT",
  "PENDING_PITCH_APPROVAL",
  "OPEN",
  "AWAITING_DECISION",
  "TEAMS_LOCKED",
  "SCHEDULED",
];

// ── Dates ──
export const fDay = (iso?: string) =>
  iso && dayjs(iso).isValid() ? dayjs(iso).format("ddd, MMM D") : "Date TBC";
export const fTime = (iso?: string) =>
  iso && dayjs(iso).isValid() ? dayjs(iso).format("h:mm A") : "";
/** "Thu, Nov 19 · 9 PM" */
export const fDayTime = (iso: string) => {
  const d = dayjs(iso);
  return `${fDay(iso)} · ${d.format(d.minute() ? "h:mm A" : "h A")}`;
};
/** "2–5 PM" */
export const fWindow = (from: string, to: string) => {
  const a = dayjs(from);
  const b = dayjs(to);
  if (!a.isValid() || !b.isValid()) return "";
  const t = (d: dayjs.Dayjs) => d.format(d.minute() ? "h:mm" : "h");
  return a.format("A") === b.format("A")
    ? `${t(a)}–${t(b)} ${b.format("A")}`
    : `${t(a)} ${a.format("A")}–${t(b)} ${b.format("A")}`;
};
/** "2:00 – 5:00 PM" */
export const fWindowLong = (from?: string, to?: string) => {
  const a = dayjs(from);
  const b = dayjs(to);
  if (!from || !to || !a.isValid() || !b.isValid()) return "";
  return a.format("A") === b.format("A")
    ? `${a.format("h:mm")} – ${b.format("h:mm A")}`
    : `${a.format("h:mm A")} – ${b.format("h:mm A")}`;
};
/** 840 → "2:00 PM" */
export const fMinutes = (m: number) =>
  dayjs()
    .startOf("day")
    .hour(Math.floor(m / 60))
    .minute(m % 60)
    .format("h:mm A");
/** 840 → "14:00" */
export const hhmm = (m: number) =>
  `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/** "14:00" → 840 */
export const minutesOf = (clock: string) => {
  const [h, m] = clock.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
/** 6:00 AM to 11:00 PM in half hours, for the start/finish pickers. */
export const TIME_OPTIONS = Array.from(
  { length: 35 },
  (_, i) => 360 + i * 30,
).map((n) => ({ value: String(n), label: fMinutes(n) }));
/** "2d 4h", "4h 10m", "9m" */
export const fCountdown = (ms: number) => {
  const mins = Math.max(0, Math.ceil(ms / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  if (d) return `${d}d ${h}h`;
  return h ? `${h}h ${mins % 60}m` : `${mins}m`;
};
export const atMinute = (day: string, minutes: number) =>
  dayjs(day)
    .startOf("day")
    .hour(Math.floor(minutes / 60))
    .minute(minutes % 60);

// ── Playing days (create form) ──
/** The backend takes 1–14 days. */
export const MAX_DAYS = 14;
/** How far a range can reach, so its days fit on screen. */
export const MAX_RANGE_DAYS = 60;

/** Every date (YYYY-MM-DD) from one to the other, both included. */
export const datesBetween = (from: string, to: string) => {
  const first = dayjs(from).startOf("day");
  const n = Math.min(
    MAX_RANGE_DAYS,
    Math.max(1, dayjs(to).startOf("day").diff(first, "day") + 1),
  );
  return Array.from({ length: n }, (_, i) =>
    first.add(i, "day").format("YYYY-MM-DD"),
  );
};

export interface PlayingDay {
  date: string;
  /** Minutes after midnight. */
  start: number;
  end: number;
}

/** Is this date of the range played (its weekday, unless tapped off)? */
export const isPlayed = (d: TournamentCreateForm, date: string) =>
  d.addedDates.includes(date) ||
  (d.weekdays.includes(dayjs(date).day()) && !d.removedDates.includes(date));

/** The days the form describes, in order, each with its hours. */
export function playingDays(d: TournamentCreateForm): PlayingDay[] {
  if (d.when === "ONE") return [{ date: d.date, start: d.start, end: d.end }];
  return datesBetween(d.date, d.endDate)
    .filter((date) => isPlayed(d, date))
    .map((date) => {
      const h = d.hours[dayjs(date).day()];
      return { date, start: h?.start ?? d.start, end: h?.end ?? d.end };
    });
}

/** The playing days this pitch is asked for (all, unless ticked off). */
export const pitchDays = (d: TournamentCreateForm, pitchId: string) => {
  const off = d.offDays?.[pitchId] ?? [];
  return playingDays(d).filter((x) => !off.includes(x.date));
};

const toDayInput = (x: PlayingDay) => ({
  date: x.date,
  startTime: hhmm(x.start),
  mustFinishBy: hhmm(x.end),
});

/** Each picked pitch with its own days. Pitches with none are left out. */
export const pitchesInput = (d: TournamentCreateForm): PitchDaysInput[] =>
  d.pitches
    .map((p) => ({
      locationId: p.id,
      days: pitchDays(d, p.id).map(toDayInput),
    }))
    .filter((p) => p.days.length);

/** When the first match can start, for the entries-close check. */
export const firstKickOff = (d: TournamentCreateForm) => {
  const first = playingDays(d)[0];
  return first ? atMinute(first.date, first.start).valueOf() : 0;
};

type Dated = Pick<TournamentSnapshot, "days" | "startsAt" | "endsAt">;
/** "Sat, Dec 19", or "Fri, Dec 18 – Wed, Dec 30" over several days. */
export const fDates = (t: Dated) => {
  const days = t.days ?? [];
  return days.length > 1
    ? `${fDay(days[0].startsAt)} – ${fDay(days[days.length - 1].startsAt)}`
    : fDay(t.startsAt);
};
/** One day's hours; "… daily" when every day matches; else "times vary". */
export const fHours = (t: Dated, short = false) => {
  const days = t.days ?? [];
  const f = short ? fWindow : fWindowLong;
  if (days.length < 2)
    return f(days[0]?.startsAt ?? t.startsAt, days[0]?.endsAt ?? t.endsAt);
  const same = days.every(
    (x) =>
      x.startTime === days[0].startTime &&
      x.mustFinishBy === days[0].mustFinishBy,
  );
  return same ? `${f(days[0].startsAt, days[0].endsAt)} daily` : "times vary";
};

// ── Labels ──
export const naira = formatKoboAsNaira;
export const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export const feeLabel = (entry: TournamentSnapshot["entry"], sep = " / ") =>
  entry.mode === "FREE" ? "Free" : `${naira(entry.amount)}${sep}team`;

export const prizeTotal = (prize: TournamentSnapshot["prize"]) =>
  prize.places.reduce((sum, p) => sum + p.amount, 0);
export const prizeText = (prize: TournamentSnapshot["prize"]) =>
  prizeTotal(prize) > 0
    ? naira(prizeTotal(prize))
    : (prize.description ?? "Trophy");
export const placeName = (place: number) =>
  place === 1 ? "Champions" : place === 2 ? "Runners-up" : "Third place";

export const pitchesShort = (pitches: Pick<TournamentPitch, "name">[]) =>
  pitches.length > 2
    ? `${pitches.length} pitches`
    : pitches.length === 2
      ? `${pitches[0].name} + 1`
      : (pitches[0]?.name ?? "Pitch TBC");

/** "Lekki Lions" → "LL", "Team 6" → "T6" */
export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

export const personName = (u?: PublicUser | string | null) =>
  !u || typeof u === "string"
    ? "Player"
    : [u.firstName, u.lastName].filter(Boolean).join(" ") ||
      u.nickname ||
      "Player";

/** A side of a fixture: the team, or where it comes from ("Winner QF1"). */
export function sideName(
  f: Fixture,
  side: "teamOne" | "teamTwo",
  all: Fixture[],
): string {
  const team = f[side];
  if (team) return team.name;
  const from = f[side === "teamOne" ? "teamOneFrom" : "teamTwoFrom"];
  if (!from) return "TBC";
  if ("groupKey" in from) return `Group ${from.groupKey} #${from.place}`;
  const source = all.find((x) => x._id === from.matchId);
  const label = source?.label.split(" · ")[0] ?? "previous match";
  return `${from.result === "LOSER" ? "Loser" : "Winner"} ${label}`;
}

// ── Create form (T02–T04) ──
export const toKobo = (typed: string) =>
  (parseInt(typed.replace(/\D/g, ""), 10) || 0) * 100;
/** "10000" → "10,000" while typing. */
export const commas = (typed: string) => {
  const n = parseInt(typed.replace(/\D/g, ""), 10);
  return n ? n.toLocaleString("en-US") : "";
};

/** Groups of about four; the top two of each go through. */
export const groupsFor = (teamCount: number): TournamentGroups => ({
  count: Math.min(8, Math.max(2, Math.round(teamCount / 4))),
  advancePerGroup: 2,
});

export const toEstimatePayload = (
  d: TournamentCreateForm,
): EstimateTournamentPayload => ({
  format: d.format,
  teamCount: d.teamCount,
  ...(d.format === "GROUPS_KNOCKOUT" && { groups: groupsFor(d.teamCount) }),
  matchLengthMin: d.matchLengthMin,
  // The days give "you need at least N pitches"; the pitches with their own
  // days give pickedFits (the real scheduler, as submit runs it).
  days: playingDays(d).map(toDayInput),
  ...(d.pitches.length && {
    pitchCount: d.pitches.length,
    pitches: pitchesInput(d),
  }),
});

/** Prize amounts as typed (naira), in the create form and the edit screen. */
export type PrizeInput = Pick<
  TournamentCreateForm,
  "champions" | "runnersUp" | "third"
>;

const placesOf = (d: PrizeInput) =>
  [d.champions, d.runnersUp, d.third].map(toKobo);

/** Why the prizes can't be sent as typed, or null. */
export function prizeProblem(d: PrizeInput): string | null {
  const [first, second, third] = placesOf(d);
  if (!first && (second || third)) return "Add a prize for the champions";
  if (second && !third)
    return "Add a third-place prize too, or clear runners-up";
  if (third && !second)
    return "Add a runners-up prize too, or clear third place";
  if (second > first || third > second)
    return "Prizes must not go up from 1st to 3rd";
  return null;
}

export function prizeOf(d: PrizeInput): CreateTournamentPayload["prize"] {
  const [first, second, third] = placesOf(d);
  if (first && second && third)
    return {
      type: "TOP_THREE",
      places: [
        { place: 1, amount: first },
        { place: 2, amount: second },
        { place: 3, amount: third },
      ],
    };
  if (first)
    return { type: "WINNER_TAKES_ALL", places: [{ place: 1, amount: first }] };
  return { type: "OTHER", description: "Trophy" };
}

export function toCreatePayload(
  d: TournamentCreateForm,
): CreateTournamentPayload {
  const prize = prizeOf(d);
  // Send pitches (each with its days), not days: the server refuses both.
  const {
    pitchCount: _,
    days: __,
    pitches: ___,
    ...format
  } = toEstimatePayload(d);
  return {
    ...format,
    name: d.name.trim(),
    squadSize: d.squadSize,
    playersPerSide: d.playersPerSide,
    city: d.city.trim(),
    pitches: pitchesInput(d),
    entry: {
      mode: d.feeMode,
      amount: d.feeMode === "FREE" ? 0 : toKobo(d.fee),
      closesAt: d.closesAt,
    },
    prize,
  };
}

/** Display only: the organiser pays pitch owners directly. */
export function budget(d: TournamentCreateForm) {
  // Each pitch is booked only on its own days.
  const hoursOf = (days: PlayingDay[]) =>
    days.reduce(
      (sum, x) => sum + Math.ceil(Math.max(0, x.end - x.start) / 60),
      0,
    );
  const perPitch = d.pitches.map((p) => hoursOf(pitchDays(d, p.id)));
  /** Pitch-hours across every pitch. */
  const hours = perPitch.reduce((a, b) => a + b, 0);
  const fee = d.feeMode === "FREE" ? 0 : toKobo(d.fee);
  const pot = fee * d.teamCount;
  const hire = d.pitches.reduce(
    (sum, p, i) => sum + (p.hirePerHour ?? 0) * perPitch[i],
    0,
  );
  const prizes = placesOf(d).reduce((a, b) => a + b, 0);
  return { hours, fee, pot, hire, prizes, earns: pot - hire - prizes };
}

/** A rejected thunk's message (`payload.msg`) as a toast. */
export const showError = (e: unknown, title = "Something went wrong") =>
  Toast.show({
    type: "error",
    text1: title,
    text2: (e as { msg?: string } | undefined)?.msg,
  });

/** A saved prize back into typed naira, for editing. */
export const prizeInputOf = (
  prize: TournamentSnapshot["prize"],
): PrizeInput => {
  const at = (place: number) => {
    const amount = prize.places.find((p) => p.place === place)?.amount;
    return amount ? commas(String(amount / 100)) : "";
  };
  return { champions: at(1), runnersUp: at(2), third: at(3) };
};

/**
 * LU01: the captain's next match whose team sheet still isn't in and is
 * still open (lineupDueAt ahead). entryId is the captain's entry.
 */
export function nextSheetDue(fixtures: Fixture[], entryId?: string) {
  if (!entryId) return undefined;
  const now = Date.now();
  return fixtures
    .filter((f) => {
      const side =
        f.teamOne?._id === entryId
          ? "teamOne"
          : f.teamTwo?._id === entryId
            ? "teamTwo"
            : null;
      return (
        !!side &&
        !!f.teamOne &&
        !!f.teamTwo &&
        f.status === "SCHEDULED" &&
        f.lineupStatus?.[side] === "MISSING" &&
        new Date(f.lineupDueAt).getTime() > now
      );
    })
    .sort((a, b) => a.slotStart.localeCompare(b.slotStart))[0];
}
