import { createAsyncThunk } from "@reduxjs/toolkit";
import apiCall from "./apiCall";
import axiosInstance from "./axios";
import { AsyncThunkConfig } from "@/components/typings/api";
import {
  BookingDayDecision,
  BookingDecisionResponse,
  BracketResponse,
  CreateTournamentPayload,
  EntryPaymentOutcome,
  EntryQuote,
  EstimateTournamentPayload,
  FixtureDetail,
  FixturesResponse,
  GenerateFixturesResponse,
  MatchLineups,
  MyLineup,
  PendingLineup,
  PostponeInput,
  SubReason,
  PostponeResult,
  MyTeam,
  MyTournamentRefereeing,
  OwnerTournamentBooking,
  PublishScheduleResponse,
  StandingsResponse,
  TeamSummary,
  TournamentDay,
  TournamentDetail,
  TournamentEstimate,
  TournamentListQuery,
  TournamentListResponse,
  TournamentPaymentMethod,
  TournamentPitchStatus,
  TournamentReferee,
  TournamentSnapshot,
  TournamentAwards,
  VotedAward,
  MatchResultStatus,
  TeamSide,
  TournamentMatchDetail,
  TournamentPlayerStats,
  PitchAvailability,
} from "@/components/typings/tournament";

// Tournaments (backend src/tournaments). Paths have no /i-one prefix: it's
// in API_BASE_URL. Guests can read the list, a listed tournament, its
// fixtures, bracket and standings; everything else needs an account.

// ─── List and detail (T01, T06) ────────────────────────────────────────────

// GET /tournaments — open, running and finished tournaments.
export const fetchTournaments = createAsyncThunk<
  TournamentListResponse,
  TournamentListQuery | void,
  AsyncThunkConfig
>("tournaments/list", async (query, thunkAPI) =>
  apiCall(axiosInstance.get("/tournaments", { params: query ?? {} }), thunkAPI),
);

// GET /tournaments/mine — tournaments I organise, drafts included.
export const fetchMyTournaments = createAsyncThunk<
  TournamentSnapshot[],
  void,
  AsyncThunkConfig
>("tournaments/mine", async (_, thunkAPI) =>
  apiCall(axiosInstance.get("/tournaments/mine"), thunkAPI),
);

// GET /tournaments/:id — teams and published fixtures included. Signed in,
// also organizer and isOrganiser.
export const fetchTournament = createAsyncThunk<
  TournamentDetail,
  string,
  AsyncThunkConfig
>("tournaments/detail", async (id, thunkAPI) =>
  apiCall(axiosInstance.get(`/tournaments/${id}`), thunkAPI),
);

// ─── Create (T02–T04) ──────────────────────────────────────────────────────

// POST /tournaments/estimate — how many pitches the settings need (T03).
export const estimateTournament = createAsyncThunk<
  TournamentEstimate,
  EstimateTournamentPayload,
  AsyncThunkConfig
>("tournaments/estimate", async (payload, thunkAPI) =>
  apiCall(axiosInstance.post("/tournaments/estimate", payload), thunkAPI),
);

// POST /tournaments — saved as DRAFT.
export const createTournament = createAsyncThunk<
  TournamentDetail,
  CreateTournamentPayload,
  AsyncThunkConfig
>("tournaments/create", async (payload, thunkAPI) =>
  apiCall(axiosInstance.post("/tournaments", payload), thunkAPI),
);

// PATCH /tournaments/:id — anything in DRAFT; once submitted only name,
// description and prize.
export const updateTournament = createAsyncThunk<
  TournamentDetail,
  { id: string; changes: Partial<CreateTournamentPayload> },
  AsyncThunkConfig
>("tournaments/update", async ({ id, changes }, thunkAPI) =>
  apiCall(axiosInstance.patch(`/tournaments/${id}`, changes), thunkAPI),
);

// POST /tournaments/:id/submit — T04 "Send for approval". Straight to OPEN
// when every pitch is the organiser's own.
export const submitTournament = createAsyncThunk<
  TournamentDetail,
  string,
  AsyncThunkConfig
>("tournaments/submit", async (id, thunkAPI) =>
  apiCall(axiosInstance.post(`/tournaments/${id}/submit`), thunkAPI),
);

// POST /tournaments/:id/cancel — organiser, any time before the first match.
// 402 with the shortfall if the released entry money has been spent.
export const cancelTournament = createAsyncThunk<
  TournamentDetail,
  { id: string; reason?: string },
  AsyncThunkConfig
>("tournaments/cancel", async ({ id, reason }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${id}/cancel`, reason ? { reason } : {}),
    thunkAPI,
  ),
);

// ─── Pitch owner (T05) ─────────────────────────────────────────────────────

// GET /pitch-owner/tournament-bookings?status=
export const fetchOwnerTournamentBookings = createAsyncThunk<
  OwnerTournamentBooking[],
  TournamentPitchStatus | void,
  AsyncThunkConfig
>("tournaments/ownerBookings", async (status, thunkAPI) =>
  apiCall(
    axiosInstance.get("/pitch-owner/tournament-bookings", {
      params: status ? { status } : {},
    }),
    thunkAPI,
  ),
);

export const approveTournamentBooking = createAsyncThunk<
  BookingDecisionResponse,
  string,
  AsyncThunkConfig
>("tournaments/approveBooking", async (bookingId, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/pitch-owner/tournament-bookings/${bookingId}/approve`),
    thunkAPI,
  ),
);

// "Decline all": every waiting day declined. The tournament stays waiting
// for approval; the organiser decides what to do about the freed days.
export const declineTournamentBooking = createAsyncThunk<
  BookingDecisionResponse,
  { bookingId: string; reason?: string },
  AsyncThunkConfig
>("tournaments/declineBooking", async ({ bookingId, reason }, thunkAPI) =>
  apiCall(
    axiosInstance.post(
      `/pitch-owner/tournament-bookings/${bookingId}/decline`,
      reason ? { reason } : {},
    ),
    thunkAPI,
  ),
);

// TL03: answer every day still waiting, each approve / decline / suggest.
export const decideTournamentBooking = createAsyncThunk<
  BookingDecisionResponse,
  { bookingId: string; days: BookingDayDecision[] },
  AsyncThunkConfig
>("tournaments/decideBooking", async ({ bookingId, days }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/pitch-owner/tournament-bookings/${bookingId}/decide`, {
      days,
    }),
    thunkAPI,
  ),
);

// ─── Per-day approvals: the organiser's side ───────────────────────────────

// Accept (agreed at the owner's hours) or turn down (declined and freed)
// the hours owners suggested. Entries open if nothing is left waiting and
// every match fits.
export const answerSuggestions = createAsyncThunk<
  TournamentDetail,
  {
    id: string;
    responses: { bookingId: string; date: string; accept: boolean }[];
  },
  AsyncThunkConfig
>("tournaments/suggestions", async ({ id, responses }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${id}/suggestions`, { responses }),
    thunkAPI,
  ),
);

// Ask a pitch for more days, e.g. to cover a day another owner declined.
// A pitch already in the tournament gets the days added.
export const askAnotherPitch = createAsyncThunk<
  TournamentDetail,
  { id: string; locationId: string; days: TournamentDay[] },
  AsyncThunkConfig
>("tournaments/askPitch", async ({ id, locationId, days }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${id}/pitches`, { locationId, days }),
    thunkAPI,
  ),
);

// Back to DRAFT: every hold released. Answers are kept if the same pitch,
// date and hours are sent again.
export const withdrawTournament = createAsyncThunk<
  TournamentDetail,
  string,
  AsyncThunkConfig
>("tournaments/withdraw", async (id, thunkAPI) =>
  apiCall(axiosInstance.post(`/tournaments/${id}/withdraw`), thunkAPI),
);

// ─── Team entries (TM06–TM08) ───────────────────────────────────────────────
// A team (see teamsThunk) enters a tournament as an entry: its squad, status
// and entry-fee pool for that tournament. Only the team's captain enters it.

export const fetchTournamentTeams = createAsyncThunk<
  TeamSummary[],
  string,
  AsyncThunkConfig
>("tournaments/teams", async (id, thunkAPI) =>
  apiCall(axiosInstance.get(`/tournaments/${id}/entries`), thunkAPI),
);

// 404 when I'm not in a squad here: the reducer stores null, not an error.
export const fetchMyTeam = createAsyncThunk<MyTeam, string, AsyncThunkConfig>(
  "tournaments/myTeam",
  async (id, thunkAPI) =>
    apiCall(axiosInstance.get(`/tournaments/${id}/entries/mine`), thunkAPI),
);

// Captain enters their team with a squad picked from its players (TM07).
// 409 PLAYER_IN_OTHER_ENTRY names anyone already in another team here.
export const enterTournament = createAsyncThunk<
  MyTeam,
  { id: string; teamId: string; playerIds: string[] },
  AsyncThunkConfig
>("tournaments/enter", async ({ id, teamId, playerIds }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${id}/entries`, { teamId, playerIds }),
    thunkAPI,
  ),
);

// Captain, until entries close. Removes first, then adds.
export const updateEntrySquad = createAsyncThunk<
  MyTeam,
  { id: string; entryId: string; add: string[]; remove: string[] },
  AsyncThunkConfig
>("tournaments/squad", async ({ id, entryId, add, remove }, thunkAPI) =>
  apiCall(
    axiosInstance.patch(`/tournaments/${id}/entries/${entryId}/squad`, {
      add,
      remove,
    }),
    thunkAPI,
  ),
);

// A player leaves (userId = me) or the captain removes them. What they paid
// stays in the team's pot. The captain can't leave: they withdraw the team.
export const removeTeamPlayer = createAsyncThunk<
  unknown,
  { id: string; entryId: string; userId: string },
  AsyncThunkConfig
>("tournaments/removePlayer", async ({ id, entryId, userId }, thunkAPI) =>
  apiCall(
    axiosInstance.delete(
      `/tournaments/${id}/entries/${entryId}/players/${userId}`,
    ),
    thunkAPI,
  ),
);

// Captain withdraws before entries close: payers get the entry back
// (commission and card fees kept).
export const withdrawTeam = createAsyncThunk<
  unknown,
  { id: string; entryId: string },
  AsyncThunkConfig
>("tournaments/withdrawTeam", async ({ id, entryId }, thunkAPI) =>
  apiCall(
    axiosInstance.delete(`/tournaments/${id}/entries/${entryId}`),
    thunkAPI,
  ),
);

// ─── Entry fee ─────────────────────────────────────────────────────────────

// What paying `amount` (default: everything left) costs by wallet and card.
export const fetchEntryQuote = createAsyncThunk<
  EntryQuote,
  { id: string; entryId: string; amount?: number },
  AsyncThunkConfig
>("tournaments/entryQuote", async ({ id, entryId, amount }, thunkAPI) =>
  apiCall(
    axiosInstance.get(`/tournaments/${id}/entries/${entryId}/pay/quote`, {
      params: amount ? { amount } : {},
    }),
    thunkAPI,
  ),
);

// WALLET pays at once (PAID). PROVIDER returns a Paystack checkoutUrl
// (PENDING): open it, then wait for pool.updated on the stream or refetch
// the team. Never trust the checkout's own callback.
export const payEntry = createAsyncThunk<
  EntryPaymentOutcome,
  {
    id: string;
    entryId: string;
    method: TournamentPaymentMethod;
    amount?: number;
  },
  AsyncThunkConfig
>("tournaments/payEntry", async ({ id, entryId, method, amount }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${id}/entries/${entryId}/pay`, {
      method,
      ...(amount ? { amount } : {}),
    }),
    thunkAPI,
  ),
);

// ─── Organiser decisions (T09, T10) ────────────────────────────────────────

// Every spot has a ready team: close entries now (→ TEAMS_LOCKED).
export const closeEntries = createAsyncThunk<unknown, string, AsyncThunkConfig>(
  "tournaments/closeEntries",
  async (id, thunkAPI) =>
    apiCall(axiosInstance.post(`/tournaments/${id}/close-entries`), thunkAPI),
);

// Entries closed short (AWAITING_DECISION): give them more time. closesAt
// must be at least 2 h before the first match.
export const extendEntries = createAsyncThunk<
  unknown,
  { id: string; closesAt: string },
  AsyncThunkConfig
>("tournaments/extendEntries", async ({ id, closesAt }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${id}/extend`, { closesAt }),
    thunkAPI,
  ),
);

// Confirm the teams: the held entry money becomes the organiser's.
export const confirmTeams = createAsyncThunk<
  { released: number },
  string,
  AsyncThunkConfig
>("tournaments/confirmTeams", async (id, thunkAPI) =>
  apiCall(axiosInstance.post(`/tournaments/${id}/entries/confirm`), thunkAPI),
);

// ─── Fixtures (PR 3a) ──────────────────────────────────────────────────────

// Organiser: seed and draw (again, until published). Errors:
// TEAMS_NOT_CONFIRMED, SCHEDULE_DOES_NOT_FIT (409).
export const generateFixtures = createAsyncThunk<
  GenerateFixturesResponse,
  string,
  AsyncThunkConfig
>("tournaments/generateFixtures", async (id, thunkAPI) =>
  apiCall(axiosInstance.post(`/tournaments/${id}/fixtures/generate`), thunkAPI),
);

// Organiser: needs an accepted referee on every pitch with matches, else
// 400 REFEREES_MISSING with details.pitches (booking ids). → SCHEDULED.
export const publishSchedule = createAsyncThunk<
  PublishScheduleResponse,
  string,
  AsyncThunkConfig
>("tournaments/publishSchedule", async (id, thunkAPI) =>
  apiCall(axiosInstance.post(`/tournaments/${id}/schedule/publish`), thunkAPI),
);

export const fetchFixtures = createAsyncThunk<
  FixturesResponse,
  string,
  AsyncThunkConfig
>("tournaments/fixtures", async (id, thunkAPI) =>
  apiCall(axiosInstance.get(`/tournaments/${id}/fixtures`), thunkAPI),
);

export const fetchBracket = createAsyncThunk<
  BracketResponse,
  string,
  AsyncThunkConfig
>("tournaments/bracket", async (id, thunkAPI) =>
  apiCall(axiosInstance.get(`/tournaments/${id}/bracket`), thunkAPI),
);

// GET /tournaments/:id/standings — league table, or one per group (guest OK).
export const fetchStandings = createAsyncThunk<
  StandingsResponse,
  string,
  AsyncThunkConfig
>("tournaments/standings", async (id, thunkAPI) =>
  apiCall(axiosInstance.get(`/tournaments/${id}/standings`), thunkAPI),
);

// ─── Referees (T11) ────────────────────────────────────────────────────────

// Organiser, captains and the referees themselves.
export const fetchTournamentReferees = createAsyncThunk<
  TournamentReferee[],
  string,
  AsyncThunkConfig
>("tournaments/referees", async (id, thunkAPI) =>
  apiCall(axiosInstance.get(`/tournaments/${id}/referees`), thunkAPI),
);

// Organiser invites an i-One user to referee a pitch on their own phone.
// Players in the tournament are refused.
export const inviteTournamentReferee = createAsyncThunk<
  TournamentReferee,
  { id: string; bookingId: string; userId: string },
  AsyncThunkConfig
>("tournaments/inviteReferee", async ({ id, bookingId, userId }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${id}/referees/invite`, {
      bookingId,
      userId,
    }),
    thunkAPI,
  ),
);

// Organiser or a captain: a guest referees on this phone (accepted at once).
export const addDeviceTournamentReferee = createAsyncThunk<
  TournamentReferee,
  { id: string; bookingId: string; guestName: string; guestPhone: string },
  AsyncThunkConfig
>(
  "tournaments/deviceReferee",
  async ({ id, bookingId, guestName, guestPhone }, thunkAPI) =>
    apiCall(
      axiosInstance.post(`/tournaments/${id}/referees/device`, {
        bookingId,
        guestName: guestName.trim(),
        guestPhone,
      }),
      thunkAPI,
    ),
);

// Before publishing only; afterwards swap a match's referee instead.
export const removeTournamentReferee = createAsyncThunk<
  unknown,
  { id: string; refereeId: string },
  AsyncThunkConfig
>("tournaments/removeReferee", async ({ id, refereeId }, thunkAPI) =>
  apiCall(
    axiosInstance.delete(`/tournaments/${id}/referees/${refereeId}`),
    thunkAPI,
  ),
);

// The referee's side: every tournament pitch I referee (or hold the phone for).
export const fetchMyTournamentRefereeing = createAsyncThunk<
  MyTournamentRefereeing[],
  void,
  AsyncThunkConfig
>("tournaments/myRefereeing", async (_, thunkAPI) =>
  apiCall(axiosInstance.get("/tournament-referees/mine"), thunkAPI),
);

export const respondTournamentRefereeInvite = createAsyncThunk<
  unknown,
  { refereeId: string; accept: boolean },
  AsyncThunkConfig
>("tournaments/respondReferee", async ({ refereeId, accept }, thunkAPI) =>
  apiCall(
    axiosInstance.post(
      `/tournament-referees/${refereeId}/${accept ? "accept" : "decline"}`,
    ),
    thunkAPI,
  ),
);

// One match, with its referee (organiser and players see it once published).
export const fetchTournamentMatch = createAsyncThunk<
  FixtureDetail,
  string,
  AsyncThunkConfig
>("tournaments/match", async (matchId, thunkAPI) =>
  apiCall(axiosInstance.get(`/tournament-matches/${matchId}`), thunkAPI),
);

// After publishing: another accepted referee on the same pitch (null removes).
export const swapTournamentMatchReferee = createAsyncThunk<
  unknown,
  { matchId: string; refereeId: string | null },
  AsyncThunkConfig
>("tournaments/swapMatchReferee", async ({ matchId, refereeId }, thunkAPI) =>
  apiCall(
    refereeId
      ? axiosInstance.put(`/tournament-matches/${matchId}/referee`, {
          refereeId,
        })
      : axiosInstance.delete(`/tournament-matches/${matchId}/referee`),
    thunkAPI,
  ),
);

// ─── Team sheets (LU01–LU05) ───────────────────────────────────────────────
// Due 30 minutes before kick-off (dueAt); the captain can change it until
// then. After that only the referee changes who plays (subs and swaps below).

// The captain's own sheet and the squad to pick from. 403 CAPTAIN_ONLY.
export const fetchMyLineup = createAsyncThunk<
  MyLineup,
  { id: string; matchId: string },
  AsyncThunkConfig
>("tournaments/myLineup", async ({ id, matchId }, thunkAPI) =>
  apiCall(
    axiosInstance.get(`/tournaments/${id}/matches/${matchId}/lineup`),
    thunkAPI,
  ),
);

// Exactly playersPerSide starters; subs optional. 400 WRONG_STARTER_COUNT ·
// NOT_IN_SQUAD · DUPLICATE_PLAYER; 409 LINEUP_LOCKED after the deadline.
export const submitLineup = createAsyncThunk<
  MyLineup,
  { id: string; matchId: string; starters: string[]; subs: string[] },
  AsyncThunkConfig
>(
  "tournaments/submitLineup",
  async ({ id, matchId, starters, subs }, thunkAPI) =>
    apiCall(
      axiosInstance.put(`/tournaments/${id}/matches/${matchId}/lineup`, {
        starters,
        subs,
      }),
      thunkAPI,
    ),
);

// Both sheets, each as soon as it's in (anyone signed in).
export const fetchMatchLineups = createAsyncThunk<
  MatchLineups,
  { id: string; matchId: string },
  AsyncThunkConfig
>("tournaments/matchLineups", async ({ id, matchId }, thunkAPI) =>
  apiCall(
    axiosInstance.get(`/tournaments/${id}/matches/${matchId}/lineups`),
    thunkAPI,
  ),
);

// Organiser: upcoming matches still missing a sheet, by kick-off.
export const fetchPendingLineups = createAsyncThunk<
  PendingLineup[],
  string,
  AsyncThunkConfig
>("tournaments/pendingLineups", async (id, thunkAPI) =>
  apiCall(axiosInstance.get(`/tournaments/${id}/lineups/pending`), thunkAPI),
);

// ─── Awards (404 until voting opens) ───────────────────────────────────────

// Shortlists, my votes and turnout while open; each award's result once closed.
export const fetchTournamentAwards = createAsyncThunk<
  TournamentAwards,
  string,
  AsyncThunkConfig
>("tournaments/awards", async (id, thunkAPI) =>
  apiCall(axiosInstance.get(`/tournaments/${id}/awards`), thunkAPI),
);

// One vote per award, never for yourself, final once cast. Answers with the
// refreshed awards view.
export const voteTournamentAward = createAsyncThunk<
  TournamentAwards,
  { id: string; award: VotedAward; nomineeId: string },
  AsyncThunkConfig
>("tournaments/voteAward", async ({ id, award, nomineeId }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${id}/awards/vote`, { award, nomineeId }),
    thunkAPI,
  ),
);

// ─── Recording (/tournament-matches/...: same bodies as /matches/...) ──────
// Who may record: the match's referee (own login, or the phone owner's for a
// guest on that phone), or the organiser taking over if they aren't playing.
// Every answer is the match with both teams and their players.

interface TournamentScoreChange {
  matchId: string;
  team: TeamSide;
  /** One per tap, reused on retries: a retry never counts twice. */
  eventId: string;
  /** The scoreVersion on screen; 409 if the match moved on. */
  expectedScoreVersion: number;
}

// SCHEDULED → LIVE (the first one makes the tournament LIVE). Safe to repeat:
// a match already live comes back as it is, so this also reloads a live match.
export const startTournamentMatch = createAsyncThunk<
  TournamentMatchDetail,
  string,
  AsyncThunkConfig
>("tournaments/startMatch", async (matchId, thunkAPI) =>
  apiCall(axiosInstance.post(`/tournament-matches/start/${matchId}`), thunkAPI),
);

// A goal with its scorer (and assist).
export const recordTournamentGoal = createAsyncThunk<
  TournamentMatchDetail,
  TournamentScoreChange & { playerId: string; assistedBy?: string },
  AsyncThunkConfig
>(
  "tournaments/goal",
  async (
    { matchId, team, playerId, assistedBy, eventId, expectedScoreVersion },
    thunkAPI,
  ) =>
    apiCall(
      axiosInstance.post(`/tournament-matches/goal-scorer/${matchId}`, {
        team,
        playerId,
        ...(assistedBy && { assistedBy }),
        eventId,
        expectedScoreVersion,
      }),
      thunkAPI,
    ),
);

// + (a goal without a scorer) or − (undo that team's latest goal).
export const changeTournamentScore = createAsyncThunk<
  TournamentMatchDetail,
  TournamentScoreChange & { delta: 1 | -1 },
  AsyncThunkConfig
>(
  "tournaments/score",
  async ({ matchId, team, delta, eventId, expectedScoreVersion }, thunkAPI) =>
    apiCall(
      axiosInstance.put(
        `/tournament-matches/${delta > 0 ? "increment" : "decrement"}-score/${matchId}`,
        { eventId, expectedScoreVersion },
        { params: { team } },
      ),
      thunkAPI,
    ),
);

// Full time. A knockout draw needs who won the penalties; a group or league
// draw stands.
export const endTournamentMatch = createAsyncThunk<
  TournamentMatchDetail,
  { matchId: string; expectedScoreVersion: number; penaltyWinner?: TeamSide },
  AsyncThunkConfig
>(
  "tournaments/endMatch",
  async ({ matchId, expectedScoreVersion, penaltyWinner }, thunkAPI) =>
    apiCall(
      axiosInstance.post(`/tournament-matches/end/${matchId}`, {
        expectedScoreVersion,
        ...(penaltyWinner && { penaltyWinner }),
      }),
      thunkAPI,
    ),
);

// Within 10 minutes of full time. Confirm: the other team's captain, when a
// guest recorded on a captain's phone. Dispute: either captain.
export const reviewTournamentResult = createAsyncThunk<
  { matchId: string; resultStatus: MatchResultStatus },
  { matchId: string; confirm: boolean },
  AsyncThunkConfig
>("tournaments/reviewResult", async ({ matchId, confirm }, thunkAPI) =>
  apiCall(
    axiosInstance.post(
      `/tournament-matches/${matchId}/${confirm ? "confirm" : "dispute"}`,
    ),
    thunkAPI,
  ),
);

// ─── Substitutions and no-show swaps (LU06) ────────────────────────────────
// The referee (or the organiser taking over). Always one off and one on, same
// team, from that side's locked sheet. eventId: one per tap, reused on
// retries. Two phones at once: 409 SUBS_CHANGED with { onPitch }.

interface LineupChange {
  matchId: string;
  team: TeamSide;
  eventId: string;
  /** User ids. */
  off: string;
  on: string;
  /** Optional; left out when the referee doesn't say. */
  reason?: SubReason;
}

// While LIVE: rolling subs (whoever went off can come back on).
// 400 MATCH_NOT_LIVE · NO_TEAM_SHEET · NOT_ON_PITCH · NOT_ON_BENCH · SAME_PLAYER.
export const recordSubstitution = createAsyncThunk<
  TournamentMatchDetail,
  LineupChange,
  AsyncThunkConfig
>("tournaments/substitution", async ({ matchId, ...body }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournament-matches/${matchId}/substitutions`, body),
    thunkAPI,
  ),
);

// While LIVE: takes back that team's latest substitution. 400 NOTHING_TO_UNDO.
export const undoSubstitution = createAsyncThunk<
  TournamentMatchDetail,
  { matchId: string; team: TeamSide; eventId: string },
  AsyncThunkConfig
>(
  "tournaments/undoSubstitution",
  async ({ matchId, team, eventId }, thunkAPI) =>
    apiCall(
      axiosInstance.put(`/tournament-matches/${matchId}/substitutions/undo`, {
        team,
        eventId,
      }),
      thunkAPI,
    ),
);

// SCHEDULED, sheet locked: a starter didn't turn up, a sub on the sheet
// starts instead. 409 LINEUP_NOT_LOCKED · 400 MATCH_STARTED.
export const swapNoShow = createAsyncThunk<
  TournamentMatchDetail,
  LineupChange,
  AsyncThunkConfig
>("tournaments/swapNoShow", async ({ matchId, ...body }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournament-matches/${matchId}/swaps`, body),
    thunkAPI,
  ),
);

// ─── Organiser on the day ──────────────────────────────────────────────────

// Settle a disputed result: as it stands, or a corrected score.
export const resolveTournamentResult = createAsyncThunk<
  unknown,
  {
    id: string;
    matchId: string;
    correction:
      | { confirm: true }
      | {
          teamOneScore: number;
          teamTwoScore: number;
          penaltyWinner?: TeamSide;
        };
  },
  AsyncThunkConfig
>("tournaments/resolveResult", async ({ id, matchId, correction }, thunkAPI) =>
  apiCall(
    axiosInstance.post(
      `/tournaments/${id}/matches/${matchId}/resolve`,
      correction,
    ),
    thunkAPI,
  ),
);

// A team didn't turn up: 3–0, from 10 minutes after kick-off time.
export const giveTournamentWalkover = createAsyncThunk<
  unknown,
  { id: string; matchId: string; winner: TeamSide },
  AsyncThunkConfig
>("tournaments/walkover", async ({ id, matchId, winner }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${id}/matches/${matchId}/walkover`, {
      winner,
    }),
    thunkAPI,
  ),
);

// A match overran: push it (if not started) and every later match on that
// pitch that day back by delayMin (1–240).
export const rescheduleTournamentFrom = createAsyncThunk<
  {
    moved: {
      matchId: string;
      label: string;
      slotStart: string;
      slotEnd: string;
    }[];
  },
  { id: string; matchId: string; delayMin: number },
  AsyncThunkConfig
>("tournaments/reschedule", async ({ id, matchId, delayMin }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${id}/reschedule-from/${matchId}`, {
      delayMin,
    }),
    thunkAPI,
  ),
);

// Organiser: move a whole day's unplayed matches, or picked ones, to
// another day. Each keeps its pitch and order. A date the pitch doesn't
// have yet is added (needs mustFinishBy); a day left empty is released.
export const postponeTournamentMatches = createAsyncThunk<
  PostponeResult,
  { id: string } & PostponeInput,
  AsyncThunkConfig
>("tournaments/postpone", async ({ id, ...body }, thunkAPI) =>
  apiCall(axiosInstance.post(`/tournaments/${id}/postpone`, body), thunkAPI),
);

// Goals, assists, clean sheets per player (signed in).
export const fetchTournamentStats = createAsyncThunk<
  { players: TournamentPlayerStats[] },
  string,
  AsyncThunkConfig
>("tournaments/stats", async (id, thunkAPI) =>
  apiCall(axiosInstance.get(`/tournaments/${id}/stats`), thunkAPI),
);

// ─── Pitch calendar (T03) ──────────────────────────────────────────────────

// A month of a pitch's busy times (sessions, tournaments). The app decides
// free / partly booked / clash. Display only: submit checks again.
// excludeTournament (its organiser only): leaves that tournament's own holds
// out, so its approved days don't show as clashes. Not cached on the server.
export const fetchPitchAvailability = createAsyncThunk<
  PitchAvailability,
  { locationId: string; month: string; excludeTournament?: string },
  AsyncThunkConfig
>(
  "tournaments/pitchAvailability",
  async ({ locationId, month, excludeTournament }, thunkAPI) =>
    apiCall(
      axiosInstance.get(`/location/${locationId}/availability`, {
        params: { month, ...(excludeTournament && { excludeTournament }) },
      }),
      thunkAPI,
    ),
);

/** Where an availability month is stored in the slice. */
export const availabilityKey = (
  locationId: string,
  month: string,
  excludeTournament?: string,
) =>
  excludeTournament
    ? `${locationId}:${month}:${excludeTournament}`
    : `${locationId}:${month}`;
