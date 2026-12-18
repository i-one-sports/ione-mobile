// Tournaments (backend src/tournaments). Amounts are kobo; times are ISO
// strings unless noted. Shapes follow the server's TournamentSnapshot,
// FixtureView, MyTeamView and the mobile handoffs (Dec 2026).

export type TournamentStatus =
  | "DRAFT"
  | "PENDING_PITCH_APPROVAL"
  | "OPEN"
  | "AWAITING_DECISION"
  | "TEAMS_LOCKED"
  | "SCHEDULED"
  | "LIVE"
  | "COMPLETED"
  | "CANCELLED";

export type TournamentFormat = "KNOCKOUT" | "LEAGUE" | "GROUPS_KNOCKOUT";
export type TournamentFeeMode = "FREE" | "PER_TEAM";
export type TournamentPrizeType = "WINNER_TAKES_ALL" | "TOP_THREE" | "OTHER";
/** Sums up a pitch's days: DECLINED when none is held, PENDING while any
 * day waits for the owner, otherwise APPROVED. */
export type TournamentPitchStatus = "PENDING" | "APPROVED" | "DECLINED";
/** SUGGESTED: the owner offered other hours; the organiser answers. */
export type PitchDayStatus =
  | "PENDING"
  | "APPROVED"
  | "DECLINED"
  | "SUGGESTED"
  /** Was approved, but every match on it was postponed: pitch is free again. */
  | "RELEASED";
export type TournamentTeamStatus =
  | "FORMING"
  | "READY"
  | "WITHDRAWN"
  | "DROPPED"
  | "CANCELLED";
/** The server's PITCH_CITY values. */
export const TOURNAMENT_CITIES = [
  "Lagos",
  "Abuja",
  "Port Harcourt",
  "Ibadan",
  "Benin City",
  "Kano",
] as const;
export type TournamentCity = string;

export interface TournamentDay {
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm */
  startTime: string;
  /** HH:mm; at or before startTime means the day runs past midnight. */
  mustFinishBy: string;
}

export interface TournamentGroups {
  /** 2–8 groups. */
  count: number;
  advancePerGroup: number;
}

/** A registered team as anyone may see it: no people. */
/** A team entry: a team (see team.ts) in this tournament. _id = entry id. */
export interface TeamSummary {
  _id: string;
  /** The team it belongs to (GET /teams/:teamId). */
  teamId?: string;
  name: string;
  status: TournamentTeamStatus;
  players: number;
  minPlayers: number;
  maxPlayers: number;
  pool: { target: number; paid: number };
}

export interface TournamentPitch {
  bookingId: string;
  locationId: string;
  name: string;
  /** Display only; null = the owner hasn't set a tournament price. */
  hirePerHour: number | null;
  hireTotal: number | null;
  status: TournamentPitchStatus;
  /** The days asked at this pitch, each decided on its own. */
  days: TournamentPitchDay[];
}

/** One day at one pitch. The hours are what's held now. */
export interface TournamentPitchDay extends TournamentDay {
  startsAt: string;
  endsAt: string;
  status: PitchDayStatus;
  /** SUGGESTED (or accepted at the owner's hours): what the organiser asked. */
  askedStartTime: string | null;
  askedMustFinishBy: string | null;
  declineReason: string | null;
}

/** A pitch and the days asked of it (create, edit, estimate). */
export interface PitchDaysInput {
  locationId: string;
  days: TournamentDay[];
}

/** Only while PENDING_PITCH_APPROVAL. Counts of pitch-days. */
export interface ApprovalSummary {
  pendingDays: number;
  suggestedDays: number;
  declinedDays: number;
  /** Every match fits on the days not declined. */
  fits: boolean;
}

export type FixtureStage =
  | "GROUP"
  | "LEAGUE"
  | "R32"
  | "R16"
  | "QF"
  | "SF"
  | "THIRD"
  | "FINAL";

/** Where a side not known yet comes from. */
export type FixtureFrom =
  | { matchId: string; result: "WINNER" | "LOSER" }
  | { groupKey: string; place: number };

export interface FixtureTeam {
  _id: string;
  name: string;
  seed: number;
}

export interface Fixture {
  _id: string;
  stage: FixtureStage;
  round: number;
  order: number;
  /** e.g. "Quarter-final 1 · 1 v 8" */
  label: string;
  groupKey: string | null;
  teamOne: FixtureTeam | null;
  teamTwo: FixtureTeam | null;
  teamOneFrom: FixtureFrom | null;
  teamTwoFrom: FixtureFrom | null;
  pitch: { bookingId: string; name: string };
  slotStart: string;
  slotEnd: string;
  status: string;
  score: { teamOne: number; teamTwo: number };
  winner: string | null;
  hasReferee: boolean;
  /** After full time (live results, PR 3b). */
  resultStatus?: MatchResultStatus;
  /** Kick-off − 30 minutes: team sheets lock then. */
  lineupDueAt: string;
  lineupStatus: Record<TeamSide, LineupStatus>;
  /** Set once the organiser moved it to another day. slotStart is always
   * the new time; from stays the first kick-off if moved again. */
  postponed?: FixturePostponed | null;
}

export interface FixturePostponed {
  /** The original kick-off (ISO). */
  from: string;
  /** When it was postponed. */
  at: string;
  reason: string | null;
}

// ─── Postpone (POST /tournaments/:id/postpone) ─────────────────────────────

/** Send exactly one of fromDate (a whole day) or matchIds (picked ones). */
export interface PostponeInput {
  /** YYYY-MM-DD, Lagos time: every SCHEDULED match that day. */
  fromDate?: string;
  /** 1–200 SCHEDULED matches. */
  matchIds?: string[];
  /** YYYY-MM-DD */
  toDate: string;
  /** HH:mm: moved matches take the earliest free slots from here. */
  startTime: string;
  /** HH:mm; only needed when toDate isn't already one of the pitch's days. */
  mustFinishBy?: string;
  /** ≤ 200 chars, shown on the fixtures. */
  reason?: string;
}

export interface PostponeResult {
  moved: {
    matchId: string;
    label: string;
    from: string;
    slotStart: string;
    slotEnd: string;
  }[];
  /** The day added to a pitch's booking, if toDate wasn't one of its days. */
  newDay: {
    bookingId: string;
    pitchName: string;
    date: string;
    startTime: string;
    mustFinishBy: string;
  } | null;
  /** Days left with no match on that pitch: given back to the owner. */
  releasedDays: { bookingId: string; pitchName: string; date: string }[];
  /** Guest referees of moved matches: someone has to call them. */
  callReferees: {
    name: string;
    phone: string;
    pitchName: string;
    /** Whose phone they referee on, who was asked to pass it on. */
    relayedTo: { userId: string; name: string } | null;
  }[];
}

// ─── Team sheets (lineups) ─────────────────────────────────────────────────

/** MISSING: no sheet yet. IN: submitted, still changeable. FINAL: locked. */
export type LineupStatus = "MISSING" | "IN" | "FINAL";
/** CAPTAIN, or filled in at the deadline from the last sheet / the squad. */
export type LineupSource = "CAPTAIN" | "AUTO_LAST" | "AUTO_SQUAD";

/** A player on a sheet (starters, subs, squad). */
export type LineupPlayer = PublicUser;

export interface Lineup {
  starters: LineupPlayer[];
  subs: LineupPlayer[];
  source: LineupSource;
  submittedAt: string;
  locked: boolean;
}

/** GET/PUT /tournaments/:id/matches/:matchId/lineup: the captain's own sheet. */
export interface MyLineup {
  matchId: string;
  label: string;
  side: TeamSide;
  entryId: string;
  slotStart: string;
  dueAt: string;
  status: LineupStatus;
  playersPerSide: number;
  /** null until a sheet is in. */
  lineup: Lineup | null;
  /** Squad order: captain first. */
  squad: LineupPlayer[];
}

/** One side in GET …/lineups: only entryId, name, status until a sheet is in. */
export type LineupSide = {
  entryId: string;
  name: string;
  status: LineupStatus;
} & Partial<Lineup>;

/** GET /tournaments/:id/matches/:matchId/lineups (anyone signed in). */
export interface MatchLineups {
  matchId: string;
  label: string;
  slotStart: string;
  dueAt: string;
  /** null while the team isn't known yet. */
  teamOne: LineupSide | null;
  teamTwo: LineupSide | null;
}

/** GET /tournaments/:id/lineups/pending (organiser). */
export interface PendingLineup {
  matchId: string;
  label: string;
  slotStart: string;
  dueAt: string;
  missing: { entryId: string; name: string }[];
}

/** SUB: a rolling sub while live. SWAP: a no-show swap before kick-off. */
export type SubstitutionKind = "SUB" | "SWAP";

/** Optional: why a player went off (a sub, or a no-show swap). */
export type SubReason = "INJURY" | "TACTICAL";

export interface Substitution {
  eventId: string;
  kind: SubstitutionKind;
  team: TeamSide;
  /** User ids; names are in teamOne/teamTwo.players. */
  off: string;
  on: string;
  /** Why they went off, if the referee said. */
  reason?: SubReason;
  /** The undo's eventId, when taken back. */
  undoneBy?: string;
  recordedByUser: string;
  referee: string | null;
  at: string;
}

/** The public view: list rows, detail, guests and every stream event. */
export interface TournamentSnapshot {
  _id: string;
  name: string;
  description: string;
  status: TournamentStatus;
  city: TournamentCity;
  format: TournamentFormat;
  teamCount: number;
  squadSize: number;
  playersPerSide: number;
  matchLengthMin: number;
  changeoverMin: number;
  groups: TournamentGroups | null;
  thirdPlaceMatch: boolean;
  days: (TournamentDay & { startsAt: string; endsAt: string })[];
  startsAt: string;
  endsAt: string;
  pitches: TournamentPitch[];
  /** Display only: the organiser pays owners directly. */
  pitchHireTotal: number;
  /** false: a pitch has no price yet ("agree the price with the owner"). */
  pitchHireComplete: boolean;
  entry: { mode: TournamentFeeMode; amount: number; closesAt: string };
  prize: {
    type: TournamentPrizeType;
    places: { place: number; amount: number }[];
    description: string | null;
  };
  teamsRegistered: number;
  spotsLeft: number;
  decisionDeadline: string | null;
  cancelledReason: string | null;
  /** The organiser confirmed teams and received the entry money. */
  fundsReleased: boolean;
  approval: ApprovalSummary | null;
  /** Detail and stream events only (not in lists). */
  teams?: TeamSummary[];
  fixturesPublished: boolean;
  /** Detail and stream events only, once published. */
  fixtures?: Fixture[];
  /** Stream events once standings exist (PR 3b). */
  standings?: StandingsTable[];
}

export interface PublicUser {
  _id: string;
  firstName?: string;
  lastName?: string;
  nickname?: string;
  avatar?: string;
  position?: string;
}

/** GET /tournaments/:id when signed in. */
export interface TournamentDetail extends TournamentSnapshot {
  organizer: PublicUser | null;
  isOrganiser: boolean;
}

export interface TournamentListResponse {
  tournaments: TournamentSnapshot[];
  pagination: { page: number; limit: number; total: number };
}

export interface TournamentListQuery {
  format?: TournamentFormat;
  /** YYYY-MM-DD */
  date?: string;
  q?: string;
  city?: TournamentCity;
  page?: number;
  limit?: number;
}

// ─── Create (T02–T04) ──────────────────────────────────────────────────────

export interface TournamentFormatInput {
  format: TournamentFormat;
  /** 2–32 */
  teamCount: number;
  groups?: TournamentGroups;
  thirdPlaceMatch?: boolean;
  /** Whole match in minutes, e.g. 30 for 2 × 15. */
  matchLengthMin: number;
  changeoverMin?: number;
  days: TournamentDay[];
}

export interface EstimateTournamentPayload extends TournamentFormatInput {
  /** Pitches picked so far. */
  pitchCount?: number;
  /** The picked pitches with their own days: pickedFits checks exactly these. */
  pitches?: PitchDaysInput[];
}

export interface EstimateDayPlan {
  date: string;
  matches: number;
  finishAt: string | null;
}

export interface EstimatePitchOption {
  pitches: number;
  fits: boolean;
  days: EstimateDayPlan[];
  finishAt: string | null;
}

export interface TournamentEstimate {
  totalMatches: number;
  slotMin: number;
  /** Matches per round, in play order. */
  rounds: number[];
  /** null: no option up to the cap fits. */
  minPitches: number | null;
  options: EstimatePitchOption[];
  /** Only when pitchCount or pitches was sent. With pitches, it's the real
   * scheduler on exactly those pitches and their own days. */
  pickedFits?: boolean;
}

// Days come from the pitches; the older pitchIds + days shape is gone.
export interface CreateTournamentPayload extends Omit<
  TournamentFormatInput,
  "days"
> {
  name: string;
  description?: string;
  /** Players per team including subs. */
  squadSize: number;
  playersPerSide: number;
  city: TournamentCity;
  /** Each pitch with its own days (1–14 each, at most 14 dates in all). */
  pitches: PitchDaysInput[];
  entry: { mode: TournamentFeeMode; amount: number; closesAt: string };
  prize: {
    type: TournamentPrizeType;
    places?: { place: 1 | 2 | 3; amount: number }[];
    description?: string;
  };
}

// ─── Pitch owner (T05) ─────────────────────────────────────────────────────

export interface OwnerTournamentBooking {
  bookingId: string;
  status: TournamentPitchStatus;
  pitch: { locationId: string; name: string };
  hirePerHour: number | null;
  hireTotal: number | null;
  decidedAt: string | null;
  /** The days asked at this pitch, each answered on its own. */
  days: TournamentPitchDay[];
  tournament: {
    _id: string;
    name: string;
    status: TournamentStatus;
    organizer: string;
    days: TournamentSnapshot["days"];
  };
}

export interface BookingDecisionResponse {
  bookingId: string;
  /** The booking's summary: stays PENDING while a suggestion waits. */
  status: TournamentPitchStatus;
  tournamentStatus: TournamentStatus;
  days: TournamentPitchDay[];
}

/** One answer per day still waiting (POST …/decide). Hours are Lagos HH:mm. */
export type BookingDayDecision =
  | { date: string; decision: "APPROVE" }
  | { date: string; decision: "DECLINE"; reason?: string }
  | {
      date: string;
      decision: "SUGGEST";
      startTime: string;
      mustFinishBy: string;
    };

// ─── Teams and entry fees ──────────────────────────────────────────────────

export interface SquadPlayer extends PublicUser {
  isCaptain: boolean;
  /** Kobo this player has paid towards the team's entry. */
  paid: number;
}

/** GET /tournaments/:id/teams/mine (also returned by register and join). */
export interface MyTeam extends TeamSummary {
  /** Only for older apps; players join the team itself now. */
  code?: string;
  isCaptain: boolean;
  /** Kobo still to pay. */
  left: number;
  /** Kobo held by card checkouts not finished yet (15 min). */
  inProgress: number;
  squad: SquadPlayer[];
}

export type TournamentPaymentMethod = "WALLET" | "PROVIDER";

export interface PaymentQuote {
  amount: number;
  commission: number;
  processingFee: number;
  total: number;
}

/** GET …/teams/:teamId/pay/quote: null when nothing is left to pay. */
export interface EntryQuote {
  left: number;
  wallet: PaymentQuote | null;
  card: PaymentQuote | null;
}

export type EntryPaymentOutcome =
  | {
      status: "PENDING";
      reference: string;
      checkoutUrl: string;
      accessCode?: string;
      quote: PaymentQuote;
    }
  | { status: "PAID"; reference: string; quote: PaymentQuote };

// ─── Fixtures and referees (PR 3a) ─────────────────────────────────────────

export interface GenerateFixturesResponse {
  seeds: { teamId: string; name: string; seed: number; avgRating: number }[];
  fixtures: Fixture[];
}

export interface PublishScheduleResponse {
  status: TournamentStatus;
  fixtures: Fixture[];
}

/** GET …/fixtures. Before publishing, non-organisers get published: false. */
export interface FixturesResponse {
  published: boolean;
  fixtures: Fixture[];
}

export interface BracketResponse {
  published: boolean;
  rounds: { round: number; stage: FixtureStage; matches: Fixture[] }[];
}

export interface TournamentReferee {
  _id: string;
  bookingId: string;
  pitchName: string;
  mode: "OWN_PHONE" | "CAPTAIN_DEVICE";
  status: "INVITED" | "ACCEPTED" | "DECLINED";
  user: PublicUser | string | null;
  guestName: string | null;
  deviceOwner: PublicUser | string | null;
  respondedAt: string | null;
}

/** GET /tournament-referees/mine: pitches I referee, or hold the phone for. */
export interface MyTournamentRefereeing extends TournamentReferee {
  tournamentId: string;
  tournament: {
    _id: string;
    name: string;
    status: TournamentStatus;
    startsAt: string;
  } | null;
}

/** GET /tournament-matches/:matchId, signed in: who referees it. */
export interface FixtureDetail extends Fixture {
  referee: {
    _id: string;
    mode: TournamentReferee["mode"];
    user: PublicUser | null;
    guestName: string | null;
  } | null;
}

// ─── Standings ─────────────────────────────────────────────────────────────

export interface StandingsRow {
  teamId: string;
  name: string;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface StandingsTable {
  /** null for a league's single table. */
  groupKey: string | null;
  rows: StandingsRow[];
}

export interface StandingsResponse {
  tables: StandingsTable[];
}

// ─── Recording and results (/tournament-matches/...) ──────────────────────

export type TeamSide = "teamOne" | "teamTwo";
export type MatchResultStatus =
  | "CONFIRMED"
  | "PENDING_CONFIRMATION"
  | "DISPUTED";

export interface RecordingTeam {
  _id: string;
  name: string;
  /** User id. */
  captain: string;
  players: PublicUser[];
}

/**
 * What start, goal, undo and end answer with: the match with both teams
 * and their players. Same field names as a session Match.
 */
export interface TournamentMatchDetail {
  _id: string;
  tournament: string;
  stage: FixtureStage;
  round: number;
  order: number;
  label: string;
  groupKey?: string;
  teamOne: RecordingTeam | null;
  teamTwo: RecordingTeam | null;
  bookingId: string;
  slotStart: string;
  slotEnd: string;
  status: "SCHEDULED" | "LIVE" | "FINISHED";
  /** Referee id (TournamentReferee), or null. */
  referee: string | null;
  teamOneScore: number;
  teamTwoScore: number;
  /** +1 on every goal and undo; sent back as expectedScoreVersion. */
  scoreVersion: number;
  /** Team id, or null for a draw. */
  winner: string | null;
  decidedBy?: "NORMAL_TIME" | "PENALTIES" | "DRAW";
  penaltyWinner?: TeamSide;
  resultStatus?: MatchResultStatus;
  startedAt?: string;
  endedAt?: string;
  goalScorers: {
    player: PublicUser;
    team: TeamSide;
    assistedBy?: PublicUser;
  }[];
  /** End of the 10 minutes to confirm or dispute. */
  reviewUntil?: string;
  walkover?: boolean;
  /** User ids on the pitch now, from the locked sheet and substitutions
   * (empty for a side without a locked sheet). */
  onPitch: Record<TeamSide, string[]>;
  /** In order, undone ones included. */
  substitutions?: Substitution[];
}

/** GET /location/:locationId/availability?month=YYYY-MM */
export interface PitchAvailability {
  locationId: string;
  /** YYYY-MM */
  month: string;
  timeZone: string;
  /** "06:00"; null when not set. Closing before opening = open overnight. */
  openingHour: string | null;
  closingHour: string | null;
  /** Everything holding the pitch that month (UTC), sorted by start. */
  busy: { start: string; end: string; kind: "SESSION" | "TOURNAMENT" }[];
}

/** GET /tournaments/:id/stats: the Golden Boot race. */
export interface TournamentPlayerStats {
  position: number;
  user: PublicUser;
  matches: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  wins: number;
}

// ─── Live stream (GET /tournaments/:id/stream) ─────────────────────────────

export type TournamentEventType =
  | "status.changed"
  | "details.updated"
  | "pitch.updated"
  | "registration.updated"
  | "pool.updated"
  | "team.confirmed"
  | "fixtures.published"
  | "match.updated"
  | "standings.updated"
  | "bracket.updated"
  | "schedule.shifted"
  | "schedule.postponed"
  | "awards.updated"
  | "lineup.updated"
  | "lineups.locked";

/** Every event carries the whole public snapshot: replace, never merge. */
export interface TournamentStreamEvent {
  tournamentId: string;
  event: TournamentEventType;
  status: TournamentStatus;
  snapshot: TournamentSnapshot;
  at: string;
}

// ─── Awards ────────────────────────────────────────────────────────────────

export type VotedAward =
  | "PLAYER_OF_TOURNAMENT"
  | "BEST_GK"
  | "BEST_DF"
  | "BEST_MF";
export type AwardMethod = "AUTO" | "STATS" | "VOTE" | "NOT_AWARDED";

export interface AwardNominee {
  user: PublicUser;
  team: string | null;
  position: string | null;
  matches: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  conceded: number;
  wins: number;
}

export interface AwardBallot {
  award: VotedAward;
  /** e.g. "Best Goalkeeper" */
  name: string;
  votesCast: number;
  /** The nominee's user id. */
  myVote: string | null;
  canVote: boolean;
  shortlist: AwardNominee[];
  /** After voting closes. */
  result: {
    method: AwardMethod;
    winner: PublicUser | null;
    votesCast: number;
    tallies: { nominee: string; votes: number; percent: number }[];
  } | null;
}

/** GET /tournaments/:id/awards (and POST …/awards/vote). */
export interface TournamentAwards {
  tournamentId: string;
  status: "OPEN" | "CLOSED";
  opensAt: string;
  closesAt: string;
  eligibleCount: number;
  minTurnout: number;
  isVoter: boolean;
  champion: { teamId: string; name: string | null } | null;
  runnerUp: { teamId: string; name: string | null } | null;
  goldenBoot: { user: PublicUser } | null;
  awards: AwardBallot[];
}

// ─── Create form (T02–T04) ─────────────────────────────────────────────────

/** What's typed across the create steps; turned into CreateTournamentPayload on send. */
export interface TournamentCreateForm {
  name: string;
  format: TournamentFormat;
  teamCount: number;
  playersPerSide: number;
  squadSize: number;
  /** Whole match, e.g. 30 for 2 × 15. */
  matchLengthMin: number;
  /** "ONE": only `date`. "RANGE": the playing days from `date` to `endDate`. */
  when: "ONE" | "RANGE";
  /** The day, or the first date of the range. YYYY-MM-DD. */
  date: string;
  /** Last date of the range. YYYY-MM-DD. */
  endDate: string;
  /** Range: weekdays played (0 Sunday … 6 Saturday). */
  weekdays: number[];
  /** Range: dates tapped on or off, overriding the weekdays. */
  addedDates: string[];
  removedDates: string[];
  /** Minutes after midnight: the one day's hours, and the default for a range. */
  start: number;
  end: number;
  /** Range: other hours for some weekdays (e.g. Fridays 5–10 PM). */
  hours: Record<number, { start: number; end: number }>;
  /** Playing days a pitch is NOT asked for, by pitch id. Default: every day. */
  offDays: Record<string, string[]>;
  city: TournamentCity;
  pitches: {
    id: string;
    name: string;
    address: string;
    hirePerHour: number | null;
  }[];
  feeMode: TournamentFeeMode;
  /** Naira, as typed ("10,000"). */
  fee: string;
  closesAt: string;
  /** Naira, as typed. */
  champions: string;
  runnersUp: string;
  third: string;
}
