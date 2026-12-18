import { Substitution, TeamSide } from "@/components/typings/tournament";
import { QueuedTap } from "@/redux/reducers/recordingQueue";

// Who's on the pitch and who has appeared, worked out the way the server
// does (src/tournaments/lineups/substitutions.ts), so the referee's screen
// is right while subs are still queued. A swap rewrites the sheet itself,
// so only SUBs are replayed on the starters.

export type Change = Pick<
  Substitution,
  "kind" | "team" | "off" | "on" | "undoneBy"
> &
  /** No `at` yet: still queued on this phone. */
  Partial<Pick<Substitution, "reason" | "at">>;

const live = (side: TeamSide, changes: Change[]) =>
  changes.filter((c) => c.team === side && c.kind === "SUB" && !c.undoneBy);

/** The server's substitutions with this phone's queued subs and undos on top. */
export function withQueued(
  changes: Change[],
  queued: Pick<
    QueuedTap,
    "kind" | "team" | "off" | "on" | "eventId" | "reason"
  >[],
): Change[] {
  const out = changes.map((c) => ({ ...c }));
  for (const tap of queued) {
    if (tap.kind === "SUB" && tap.off && tap.on)
      out.push({
        kind: "SUB",
        team: tap.team,
        off: tap.off,
        on: tap.on,
        reason: tap.reason,
      });
    if (tap.kind === "SUB_UNDO") {
      const last = [...out]
        .reverse()
        .find((c) => c.team === tap.team && c.kind === "SUB" && !c.undoneBy);
      if (last) last.undoneBy = tap.eventId;
    }
  }
  return out;
}

/** User ids on the pitch now: the starters, with each live SUB applied. */
export function onPitchOf(
  starters: string[],
  side: TeamSide,
  changes: Change[],
) {
  const pitch = [...starters];
  for (const c of live(side, changes)) {
    const at = pitch.indexOf(c.off);
    if (at >= 0) pitch[at] = c.on;
  }
  return pitch;
}

/** Who may be scorer or assist: started, or came on at some point. */
export function appearedOf(
  starters: string[],
  side: TeamSide,
  changes: Change[],
) {
  const out = [...starters];
  for (const c of live(side, changes)) if (!out.includes(c.on)) out.push(c.on);
  return out;
}

/** That team's latest sub still standing (what "Undo last sub" takes back). */
export const lastSubOf = (side: TeamSide, changes: Change[]) =>
  live(side, changes).pop();
