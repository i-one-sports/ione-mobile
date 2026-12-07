// Tournaments. All money is in kobo, all times are ISO strings.

export type TournamentFormat = "KNOCKOUT" | "LEAGUE" | "GROUPS_KNOCKOUT";
export type FeeMode = "FREE" | "PER_PLAYER" | "PER_TEAM";
export type TournamentStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "OPEN"
  | "ENTRIES_CLOSED"
  | "NOT_FULL"
  | "TEAMS_READY"
  | "SCHEDULED"
  | "LIVE"
  | "COMPLETED"
  | "CANCELLED";

export interface TournamentPitch {
  _id: string;
  name: string;
}

export interface TournamentEntry {
  _id: string;
  kind: "TEAM" | "SOLO";
  status: "PENDING_PAYMENT" | "PAID" | "REFUNDED" | "CANCELLED";
  amount?: number;
  expiresAt?: string;
}

export interface Champion {
  teamId: string;
  teamName: string;
  runnerUpName: string;
  score: string;
  captainName: string;
  players: number;
  goldenBoot?: { name: string; goals: number };
}

export interface Tournament {
  _id: string;
  name: string;
  format: TournamentFormat;
  status: TournamentStatus;
  teamCount: number;
  registeredTeams: number;
  soloWaiting: number;
  playersPerTeam: number;
  squadSize: number;
  halfMinutes: number;
  startAt: string;
  endAt: string;
  entriesCloseAt: string;
  feeMode: FeeMode;
  feeAmount: number;
  serviceFee: number;
  prizes: { place: number; amount: number }[];
  prizeLabel?: string;
  pitches: TournamentPitch[];
  organiserId?: string;
  myEntry: TournamentEntry | null;
  champion?: Champion;
  /** What cancelling now would refund. */
  refund?: { players: number; total: number };
}

export interface SquadPlayer {
  _id: string;
  name: string;
  position?: string;
  captain?: boolean;
  paid?: boolean;
}

export interface TournamentTeam {
  _id: string;
  name: string;
  source: "REGISTERED" | "BALANCED";
  seed?: number;
  avgRating?: number;
  paidCount?: number;
  squadSize?: number;
  players: SquadPlayer[];
}

export interface Fixture {
  _id: string;
  startAt: string;
  label: string;
  round?: number;
  pitchNumber?: number;
  pitchName?: string;
  home?: string;
  away?: string;
  /** Shown instead of teams until they're known, e.g. "Winners QF1–QF4". */
  placeholder?: string;
  homeScore?: number;
  awayScore?: number;
  status: "SCHEDULED" | "LIVE" | "FINISHED";
}

export interface StandingRow {
  teamId: string;
  name: string;
  p: number;
  w: number;
  d: number;
  l: number;
  gd: number;
  pts: number;
}
export interface GroupTable {
  name: string;
  qualify: number;
  rows: StandingRow[];
}

export interface PitchReferee {
  pitchId: string;
  pitchName: string;
  matches: number;
  from?: string;
  to?: string;
  referee: {
    name: string;
    detail: string;
    status: "ACCEPTED" | "INVITED" | "DECLINED";
  } | null;
}

export interface AwardCandidate {
  userId: string;
  name: string;
  detail: string;
}
export interface AwardBallot {
  key: string;
  label: string;
  myVote: string | null;
  candidates: AwardCandidate[];
}
export interface AwardShortlist {
  closesAt: string;
  awards: AwardBallot[];
}
export interface AwardWinner {
  key: string;
  label: string;
  winnerName: string;
  detail: string;
  how: "WINNER" | "GOALS" | "VOTED" | "BY_STATS";
  isTeam?: boolean;
}
export interface AwardResults {
  closed: boolean;
  votes: number;
  eligible: number;
  winners: AwardWinner[];
}

export interface PitchBooking {
  _id: string;
  tournamentName: string;
  organiserName: string;
  pitchName: string;
  startAt: string;
  endAt: string;
  amount: number;
  status: "PENDING" | "APPROVED" | "DECLINED";
}

/** A pitch that can be hired for a tournament. */
export interface HirePitch {
  _id: string;
  name: string;
  address: string;
  /** Kobo per hour; null when the owner hasn't set one. */
  rate: number | null;
  metres?: number;
}

export interface CreateDraft {
  name: string;
  format: TournamentFormat;
  teamCount: number;
  playersPerTeam: number;
  squadSize: number;
  halfMinutes: number;
  /** YYYY-MM-DD */
  date: string;
  /** Minutes after midnight. */
  start: number;
  end: number;
  pitchIds: string[];
  feeMode: FeeMode;
  /** Naira, as typed. */
  fee: string;
  closeAt: string;
  champions: string;
  runnersUp: string;
}
