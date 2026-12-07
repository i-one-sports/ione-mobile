import dayjs from "dayjs";
import {
  CreateDraft,
  FeeMode,
  Tournament,
  TournamentFormat,
} from "@/components/typings/tournament";
import { formatKoboAsNaira } from "@/utils/currency";

export const formatLabel: Record<TournamentFormat, string> = {
  KNOCKOUT: "Knockout",
  LEAGUE: "League",
  GROUPS_KNOCKOUT: "Groups + KO",
};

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

// ── Labels ──
export const naira = formatKoboAsNaira;
export const feeLabel = (
  t: { feeMode: FeeMode; feeAmount: number },
  sep = " / ",
) =>
  t.feeMode === "FREE"
    ? "Free"
    : `${naira(t.feeAmount)}${sep}${t.feeMode === "PER_TEAM" ? "team" : "player"}`;
export const prizeTotal = (t: Tournament) =>
  t.prizes.reduce((sum, p) => sum + p.amount, 0);
export const prizeText = (t: Tournament) =>
  prizeTotal(t) > 0 ? naira(prizeTotal(t)) : (t.prizeLabel ?? "Trophy");
export const pitchesShort = (t: Tournament) =>
  t.pitches.length > 2
    ? `${t.pitches.length} pitches`
    : t.pitches.length === 2
      ? `${t.pitches[0].name} + 1`
      : (t.pitches[0]?.name ?? "Pitch TBC");
/** "Lekki Lions" → "LL", "Team 6" → "T6" */
export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

// ── Schedule estimate ──
export const CHANGEOVER = 10;

/** Matches in each round; a round can't start until the one before ends. */
export function roundsOf(format: TournamentFormat, teams: number): number[] {
  const knockout = (n: number) => {
    const rounds: number[] = [];
    if (n < 2) return rounds;
    let size = 1;
    while (size * 2 <= n) size *= 2;
    if (n > size) rounds.push(n - size); // play-off round; the rest get byes
    for (let m = size / 2; m >= 1; m /= 2) rounds.push(m);
    return rounds;
  };
  const roundRobin = (n: number) =>
    Array.from({ length: n % 2 ? n : n - 1 }, () => Math.floor(n / 2));

  if (format === "KNOCKOUT") return knockout(teams);
  if (format === "LEAGUE") return roundRobin(teams);
  const groups = Math.max(2, Math.floor(teams / 4));
  const perGroup = Math.floor(teams / groups);
  return [
    ...roundRobin(perGroup).map((m) => m * groups),
    ...knockout(groups * 2),
  ];
}

export function estimate(
  d: Pick<
    CreateDraft,
    "format" | "teamCount" | "halfMinutes" | "start" | "end"
  >,
) {
  const rounds = roundsOf(d.format, d.teamCount);
  const play = d.halfMinutes * 2;
  const slot = play + CHANGEOVER;
  const finish = (pitches: number) =>
    d.start + rounds.reduce((n, m) => n + Math.ceil(m / pitches), 0) * slot;
  const most = Math.max(1, ...rounds);
  let minPitches: number | null = null;
  for (let p = 1; p <= most; p++)
    if (finish(p) <= d.end) {
      minPitches = p;
      break;
    }
  return {
    matches: rounds.reduce((a, b) => a + b, 0),
    play,
    slot,
    finish,
    /** null: can't finish in time however many pitches are used. */
    minPitches,
    most,
  };
}

// ── Budget (kobo) ──
export const toKobo = (typed: string) =>
  (parseInt(typed.replace(/\D/g, ""), 10) || 0) * 100;

export function budget(d: CreateDraft, rates: (number | null)[]) {
  const hours = Math.ceil(Math.max(0, d.end - d.start) / 60);
  const players = d.teamCount * d.squadSize;
  const fee = toKobo(d.fee);
  const pot =
    d.feeMode === "FREE"
      ? 0
      : fee * (d.feeMode === "PER_PLAYER" ? players : d.teamCount);
  const hire = rates.reduce<number>((sum, r) => sum + (r ?? 0) * hours, 0);
  const prizes = toKobo(d.champions) + toKobo(d.runnersUp);
  return { hours, players, fee, pot, hire, prizes, earns: pot - hire - prizes };
}
