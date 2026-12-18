import { createSlice, isAnyOf, PayloadAction } from "@reduxjs/toolkit";
import { logOut } from "@/api/authThunks";
import { firstKickOff } from "@/utils/tournament";
import {
  addDeviceTournamentReferee,
  approveTournamentBooking,
  decideTournamentBooking,
  cancelTournament,
  closeEntries,
  confirmTeams,
  createTournament,
  declineTournamentBooking,
  estimateTournament,
  extendEntries,
  fetchBracket,
  fetchFixtures,
  fetchMyTeam,
  fetchMyTournamentRefereeing,
  fetchMyTournaments,
  fetchOwnerTournamentBookings,
  fetchStandings,
  fetchTournament,
  fetchTournamentAwards,
  fetchTournamentMatch,
  fetchTournamentReferees,
  fetchTournaments,
  fetchTournamentTeams,
  generateFixtures,
  inviteTournamentReferee,
  enterTournament,
  updateEntrySquad,
  payEntry,
  publishSchedule,
  removeTeamPlayer,
  removeTournamentReferee,
  respondTournamentRefereeInvite,
  submitTournament,
  swapTournamentMatchReferee,
  updateTournament,
  voteTournamentAward,
  withdrawTeam,
  startTournamentMatch,
  recordTournamentGoal,
  changeTournamentScore,
  endTournamentMatch,
  reviewTournamentResult,
  resolveTournamentResult,
  giveTournamentWalkover,
  rescheduleTournamentFrom,
  postponeTournamentMatches,
  fetchTournamentStats,
  fetchPitchAvailability,
  availabilityKey,
  answerSuggestions,
  askAnotherPitch,
  withdrawTournament,
  fetchMyLineup,
  submitLineup,
  fetchMatchLineups,
  fetchPendingLineups,
  recordSubstitution,
  undoSubstitution,
} from "@/api/tournamentsThunk";
import {
  BracketResponse,
  FixtureDetail,
  FixturesResponse,
  GenerateFixturesResponse,
  MyTeam,
  MyTournamentRefereeing,
  OwnerTournamentBooking,
  StandingsTable,
  TeamSummary,
  TournamentAwards,
  TournamentCreateForm,
  TournamentDetail,
  TournamentEstimate,
  TournamentListResponse,
  TournamentReferee,
  TournamentSnapshot,
  TournamentStreamEvent,
  TournamentMatchDetail,
  TournamentPlayerStats,
  PitchAvailability,
  MatchLineups,
  MyLineup,
  PendingLineup,
} from "@/components/typings/tournament";

/** A detail page: the full detail when signed in, the snapshot for guests. */
export type TournamentView = TournamentSnapshot &
  Partial<Pick<TournamentDetail, "organizer" | "isOrganiser">>;

interface State {
  // T01
  list: TournamentSnapshot[];
  listPagination: TournamentListResponse["pagination"] | null;
  loadingList: boolean;
  errorList: string | null;
  // Organiser's own, drafts included.
  mine: TournamentSnapshot[];
  loadingMine: boolean;
  errorMine: string | null;

  // Keyed by tournament id.
  byId: Record<string, TournamentView>;
  loadingDetail: boolean;
  errorDetail: string | null;
  teams: Record<string, TeamSummary[]>;
  /** null: signed in but not in a team. undefined: not loaded. */
  myTeam: Record<string, MyTeam | null>;
  loadingMyTeam: boolean;
  fixtures: Record<string, FixturesResponse>;
  bracket: Record<string, BracketResponse>;
  standings: Record<string, StandingsTable[]>;
  referees: Record<string, TournamentReferee[]>;
  /** One match with its referee, by match id (referee swaps). */
  matches: Record<string, FixtureDetail>;
  /** A match being recorded, with teams and players, by match id. */
  live: Record<string, TournamentMatchDetail>;
  /** Player leaderboard (goals, assists…), by tournament id. */
  stats: Record<string, TournamentPlayerStats[]>;
  /** Pitch calendars, by "locationId:YYYY-MM". */
  availability: Record<string, PitchAvailability>;
  /** The organiser's unpublished draw (seeds + fixtures). */
  draftFixtures: Record<string, GenerateFixturesResponse>;

  // Team sheets (LU01–LU05)
  /** The captain's own sheet and squad, by match id. */
  myLineup: Record<string, MyLineup>;
  loadingMyLineup: boolean;
  errorMyLineup: string | null;
  /** Both sheets, by match id. */
  lineups: Record<string, MatchLineups>;
  loadingLineups: boolean;
  errorLineups: string | null;
  /** Organiser: matches still missing a sheet, by tournament id. */
  pendingLineups: Record<string, PendingLineup[]>;

  // T02–T04: kept here so Back doesn't lose input.
  draft: TournamentCreateForm;
  estimate: TournamentEstimate | null;
  loadingEstimate: boolean;
  /** Kept with the last good estimate shown. */
  errorEstimate: string | null;

  // T05
  ownerBookings: OwnerTournamentBooking[];
  loadingOwnerBookings: boolean;
  errorOwnerBookings: string | null;

  myRefereeing: MyTournamentRefereeing[];
  loadingMyRefereeing: boolean;

  // T14–T16
  awards: Record<string, TournamentAwards>;
  loadingAwards: boolean;
  errorAwards: string | null;

  /** Any button that changes something (create, pay, publish…). */
  loadingAction: boolean;
  errorAction: string | null;
}

const TWO_HOURS = 2 * 3600 * 1000;

/**
 * Entries must close at least 2 hours before the first match. Keeps the
 * closing time if it still fits; otherwise 8 PM the evening before, or, if
 * that has passed, 2 hours before kick-off.
 */
function validClosing(d: TournamentCreateForm): string {
  const kickOff = firstKickOff(d);
  if (!kickOff || new Date(d.closesAt).getTime() <= kickOff - TWO_HOURS)
    return d.closesAt;
  const eveningBefore = new Date(kickOff);
  eveningBefore.setDate(eveningBefore.getDate() - 1);
  eveningBefore.setHours(20, 0, 0, 0);
  return (
    eveningBefore.getTime() > Date.now()
      ? eveningBefore
      : new Date(kickOff - TWO_HOURS)
  ).toISOString();
}

// A week from today, 2–6 PM; entries close the evening before.
export const newTournamentForm = (): TournamentCreateForm => {
  const day = new Date();
  day.setDate(day.getDate() + 7);
  const date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  const closes = new Date(day);
  closes.setDate(closes.getDate() - 1);
  closes.setHours(20, 0, 0, 0);
  return {
    name: "",
    format: "KNOCKOUT",
    teamCount: 8,
    playersPerSide: 5,
    squadSize: 8,
    matchLengthMin: 30,
    when: "ONE",
    date,
    endDate: date,
    // Fridays and weekends, as most range tournaments are.
    weekdays: [5, 6, 0],
    addedDates: [],
    removedDates: [],
    start: 14 * 60,
    end: 18 * 60,
    hours: {},
    offDays: {},
    city: "Lagos",
    pitches: [],
    feeMode: "PER_TEAM",
    fee: "",
    closesAt: closes.toISOString(),
    champions: "",
    runnersUp: "",
    third: "",
  };
};

const initialState: State = {
  list: [],
  listPagination: null,
  loadingList: false,
  errorList: null,
  mine: [],
  loadingMine: false,
  errorMine: null,
  byId: {},
  loadingDetail: false,
  errorDetail: null,
  teams: {},
  myTeam: {},
  loadingMyTeam: false,
  fixtures: {},
  bracket: {},
  standings: {},
  referees: {},
  draftFixtures: {},
  myLineup: {},
  loadingMyLineup: false,
  errorMyLineup: null,
  lineups: {},
  loadingLineups: false,
  errorLineups: null,
  pendingLineups: {},
  matches: {},
  live: {},
  stats: {},
  availability: {},
  draft: newTournamentForm(),
  estimate: null,
  loadingEstimate: false,
  errorEstimate: null,
  ownerBookings: [],
  loadingOwnerBookings: false,
  errorOwnerBookings: null,
  myRefereeing: [],
  loadingMyRefereeing: false,
  awards: {},
  loadingAwards: false,
  errorAwards: null,
  loadingAction: false,
  errorAction: null,
};

const msg = (action: { payload?: { msg?: string } }, fallback: string) =>
  action.payload?.msg ?? fallback;

// Lists hold the light snapshot, as GET /tournaments returns it.
function toListItem(snap: TournamentView): TournamentSnapshot {
  const item: TournamentView = { ...snap };
  delete item.teams;
  delete item.fixtures;
  delete item.standings;
  delete item.organizer;
  delete item.isOrganiser;
  return item;
}

// A fresh snapshot (stream event or a write's answer) replaces what's on
// screen, keeping the signed-in extras the snapshot doesn't carry.
function putSnapshot(state: State, snap: TournamentView) {
  const prev = state.byId[snap._id];
  state.byId[snap._id] = {
    ...snap,
    organizer: snap.organizer ?? prev?.organizer,
    isOrganiser: snap.isOrganiser ?? prev?.isOrganiser,
  };
  if (snap.teams) state.teams[snap._id] = snap.teams;
  if (snap.fixturesPublished && snap.fixtures) {
    state.fixtures[snap._id] = { published: true, fixtures: snap.fixtures };
    delete state.draftFixtures[snap._id];
  }
  if (snap.standings) state.standings[snap._id] = snap.standings;
  const light = toListItem(snap);
  state.list = state.list.map((t) => (t._id === snap._id ? light : t));
  state.mine = state.mine.map((t) => (t._id === snap._id ? light : t));
}

// Every write that changes something shares loadingAction / errorAction.
const actions = [
  createTournament,
  updateTournament,
  submitTournament,
  cancelTournament,
  approveTournamentBooking,
  declineTournamentBooking,
  decideTournamentBooking,
  answerSuggestions,
  askAnotherPitch,
  withdrawTournament,
  enterTournament,
  updateEntrySquad,
  removeTeamPlayer,
  withdrawTeam,
  payEntry,
  closeEntries,
  extendEntries,
  confirmTeams,
  generateFixtures,
  publishSchedule,
  inviteTournamentReferee,
  addDeviceTournamentReferee,
  removeTournamentReferee,
  respondTournamentRefereeInvite,
  swapTournamentMatchReferee,
  voteTournamentAward,
  submitLineup,
  // Recording taps are left out: they queue, and never block the buttons.
  startTournamentMatch,
  endTournamentMatch,
  reviewTournamentResult,
  resolveTournamentResult,
  giveTournamentWalkover,
  rescheduleTournamentFrom,
  postponeTournamentMatches,
] as const;

const tournamentsSlice = createSlice({
  name: "tournaments",
  initialState,
  reducers: {
    /** From GET /tournaments/:id/stream: replace, never merge. */
    tournamentStreamEvent(
      state,
      { payload }: PayloadAction<TournamentStreamEvent>,
    ) {
      if (payload?.snapshot?._id) putSnapshot(state, payload.snapshot);
    },
    setTournamentDraft(
      state,
      { payload }: PayloadAction<Partial<TournamentCreateForm>>,
    ) {
      const next = { ...state.draft, ...payload };
      // A new date or start time can leave entries closing too late. Move it
      // then, and only then; a time the organiser picks is never changed.
      if (!("closesAt" in payload)) next.closesAt = validClosing(next);
      state.draft = next;
    },
    resetTournamentDraft(state) {
      state.draft = newTournamentForm();
      state.estimate = null;
      state.errorEstimate = null;
    },
    clearTournamentActionError(state) {
      state.errorAction = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // (addCase calls must all come before the addMatcher calls.)
      .addCase(logOut.fulfilled, () => initialState)

      // List
      .addCase(fetchTournaments.pending, (state) => {
        state.loadingList = true;
        state.errorList = null;
      })
      .addCase(fetchTournaments.fulfilled, (state, { payload, meta }) => {
        state.loadingList = false;
        const items = payload?.tournaments ?? [];
        // Page 1 replaces; later pages append (infinite scroll).
        const nextPage = ((meta.arg || {}).page ?? 1) > 1;
        state.list = nextPage
          ? [
              ...state.list,
              ...items.filter((t) => !state.list.some((x) => x._id === t._id)),
            ]
          : items;
        state.listPagination = payload?.pagination ?? null;
      })
      .addCase(fetchTournaments.rejected, (state, action) => {
        state.loadingList = false;
        state.errorList = msg(action, "Couldn't load tournaments");
      })

      // Mine
      .addCase(fetchMyTournaments.pending, (state) => {
        state.loadingMine = true;
        state.errorMine = null;
      })
      .addCase(fetchMyTournaments.fulfilled, (state, { payload }) => {
        state.loadingMine = false;
        state.mine = payload ?? [];
      })
      .addCase(fetchMyTournaments.rejected, (state, action) => {
        state.loadingMine = false;
        state.errorMine = msg(action, "Couldn't load your tournaments");
      })

      // Detail
      .addCase(fetchTournament.pending, (state) => {
        state.loadingDetail = true;
        state.errorDetail = null;
      })
      .addCase(fetchTournament.fulfilled, (state, { payload }) => {
        state.loadingDetail = false;
        if (payload?._id) putSnapshot(state, payload);
      })
      .addCase(fetchTournament.rejected, (state, action) => {
        state.loadingDetail = false;
        state.errorDetail = msg(action, "Couldn't load this tournament");
      })

      // Estimate: keep the last good result on error.
      .addCase(estimateTournament.pending, (state) => {
        state.loadingEstimate = true;
        state.errorEstimate = null;
      })
      .addCase(estimateTournament.fulfilled, (state, { payload }) => {
        state.loadingEstimate = false;
        state.estimate = payload;
      })
      .addCase(estimateTournament.rejected, (state, action) => {
        state.loadingEstimate = false;
        state.errorEstimate = msg(action, "Couldn't check the schedule");
      })

      // Teams
      .addCase(fetchTournamentTeams.fulfilled, (state, { payload, meta }) => {
        state.teams[meta.arg] = payload ?? [];
      })
      .addCase(fetchMyTeam.pending, (state) => {
        state.loadingMyTeam = true;
      })
      .addCase(fetchMyTeam.fulfilled, (state, { payload, meta }) => {
        state.loadingMyTeam = false;
        state.myTeam[meta.arg] = payload;
      })
      .addCase(fetchMyTeam.rejected, (state, action) => {
        state.loadingMyTeam = false;
        // 404 "Your team not found": not in a team.
        if (action.payload?.status === 404)
          state.myTeam[action.meta.arg] = null;
      })
      .addCase(enterTournament.fulfilled, (state, { payload, meta }) => {
        state.myTeam[meta.arg.id] = payload;
      })
      .addCase(updateEntrySquad.fulfilled, (state, { payload, meta }) => {
        state.myTeam[meta.arg.id] = payload;
      })
      .addCase(withdrawTeam.fulfilled, (state, { meta }) => {
        state.myTeam[meta.arg.id] = null;
      })

      // Fixtures, bracket, standings
      .addCase(fetchFixtures.fulfilled, (state, { payload, meta }) => {
        state.fixtures[meta.arg] = payload;
      })
      .addCase(fetchBracket.fulfilled, (state, { payload, meta }) => {
        state.bracket[meta.arg] = payload;
      })
      .addCase(fetchStandings.fulfilled, (state, { payload, meta }) => {
        state.standings[meta.arg] = payload?.tables ?? [];
      })
      .addCase(generateFixtures.fulfilled, (state, { payload, meta }) => {
        state.draftFixtures[meta.arg] = payload;
      })
      .addCase(publishSchedule.fulfilled, (state, { payload, meta }) => {
        state.fixtures[meta.arg] = {
          published: true,
          fixtures: payload.fixtures,
        };
        delete state.draftFixtures[meta.arg];
        const t = state.byId[meta.arg];
        if (t) {
          t.status = payload.status;
          t.fixturesPublished = true;
          t.fixtures = payload.fixtures;
        }
      })

      .addCase(confirmTeams.fulfilled, (state, { meta }) => {
        const t = state.byId[meta.arg];
        if (t) t.fundsReleased = true;
      })

      // Team sheets
      .addCase(fetchMyLineup.pending, (state) => {
        state.loadingMyLineup = true;
        state.errorMyLineup = null;
      })
      .addCase(fetchMyLineup.fulfilled, (state, { payload, meta }) => {
        state.loadingMyLineup = false;
        state.myLineup[meta.arg.matchId] = payload;
      })
      .addCase(fetchMyLineup.rejected, (state, action) => {
        state.loadingMyLineup = false;
        state.errorMyLineup = msg(action, "Couldn't load your team sheet");
      })
      // Shows at once on the fixture badge and both-sheets view; the
      // lineup.updated stream event brings the rest.
      .addCase(submitLineup.fulfilled, (state, { payload, meta }) => {
        const { id, matchId } = meta.arg;
        state.myLineup[matchId] = payload;
        const fixture = state.fixtures[id]?.fixtures.find(
          (f) => f._id === matchId,
        );
        if (fixture) fixture.lineupStatus[payload.side] = payload.status;
        const both = state.lineups[matchId];
        const side = both?.[payload.side];
        if (both && side && payload.lineup)
          both[payload.side] = {
            ...side,
            status: payload.status,
            ...payload.lineup,
          };
      })
      .addCase(fetchMatchLineups.pending, (state) => {
        state.loadingLineups = true;
        state.errorLineups = null;
      })
      .addCase(fetchMatchLineups.fulfilled, (state, { payload, meta }) => {
        state.loadingLineups = false;
        state.lineups[meta.arg.matchId] = payload;
      })
      .addCase(fetchMatchLineups.rejected, (state, action) => {
        state.loadingLineups = false;
        state.errorLineups = msg(action, "Couldn't load the team sheets");
      })
      .addCase(fetchPendingLineups.fulfilled, (state, { payload, meta }) => {
        state.pendingLineups[meta.arg] = payload ?? [];
      })

      .addCase(fetchTournamentMatch.fulfilled, (state, { payload }) => {
        if (payload?._id) state.matches[payload._id] = payload;
      })
      .addCase(fetchPitchAvailability.fulfilled, (state, { payload, meta }) => {
        const { locationId, month, excludeTournament } = meta.arg;
        state.availability[
          availabilityKey(locationId, month, excludeTournament)
        ] = payload;
      })
      .addCase(fetchTournamentStats.fulfilled, (state, { payload, meta }) => {
        state.stats[meta.arg] = payload?.players ?? [];
      })
      .addCase(reviewTournamentResult.fulfilled, (state, { payload }) => {
        const m = state.live[payload?.matchId];
        if (m) m.resultStatus = payload.resultStatus;
      })
      // The captain removed someone. (Leaving myself: the screen refetches
      // my team, which then 404s → null.)
      .addCase(removeTeamPlayer.fulfilled, (state, { meta }) => {
        const team = state.myTeam[meta.arg.id];
        if (!team) return;
        team.squad = team.squad.filter((p) => p._id !== meta.arg.userId);
        team.players = team.squad.length;
      })

      // Awards
      .addCase(fetchTournamentAwards.pending, (state) => {
        state.loadingAwards = true;
        state.errorAwards = null;
      })
      .addCase(fetchTournamentAwards.fulfilled, (state, { payload, meta }) => {
        state.loadingAwards = false;
        state.awards[meta.arg] = payload;
      })
      .addCase(fetchTournamentAwards.rejected, (state, action) => {
        state.loadingAwards = false;
        state.errorAwards = msg(action, "Couldn't load the awards");
      })
      .addCase(voteTournamentAward.fulfilled, (state, { payload, meta }) => {
        state.awards[meta.arg.id] = payload;
      })

      // Referees
      .addCase(
        fetchTournamentReferees.fulfilled,
        (state, { payload, meta }) => {
          state.referees[meta.arg] = payload ?? [];
        },
      )
      .addCase(
        addDeviceTournamentReferee.fulfilled,
        (state, { payload, meta }) => {
          const list = state.referees[meta.arg.id] ?? [];
          state.referees[meta.arg.id] = [
            ...list.filter((r) => r._id !== payload._id),
            payload,
          ];
        },
      )
      .addCase(removeTournamentReferee.fulfilled, (state, { meta }) => {
        state.referees[meta.arg.id] = (
          state.referees[meta.arg.id] ?? []
        ).filter((r) => r._id !== meta.arg.refereeId);
      })
      .addCase(fetchMyTournamentRefereeing.pending, (state) => {
        state.loadingMyRefereeing = true;
      })
      .addCase(fetchMyTournamentRefereeing.fulfilled, (state, { payload }) => {
        state.loadingMyRefereeing = false;
        state.myRefereeing = payload ?? [];
      })
      .addCase(fetchMyTournamentRefereeing.rejected, (state) => {
        state.loadingMyRefereeing = false;
      })

      // Pitch owner
      .addCase(fetchOwnerTournamentBookings.pending, (state) => {
        state.loadingOwnerBookings = true;
        state.errorOwnerBookings = null;
      })
      .addCase(fetchOwnerTournamentBookings.fulfilled, (state, { payload }) => {
        state.loadingOwnerBookings = false;
        state.ownerBookings = payload ?? [];
      })
      .addCase(fetchOwnerTournamentBookings.rejected, (state, action) => {
        state.loadingOwnerBookings = false;
        state.errorOwnerBookings = msg(
          action,
          "Couldn't load booking requests",
        );
      })
      .addMatcher(
        isAnyOf(
          approveTournamentBooking.fulfilled,
          declineTournamentBooking.fulfilled,
          decideTournamentBooking.fulfilled,
        ),
        (state, { payload }) => {
          state.ownerBookings = state.ownerBookings.map((b) =>
            b.bookingId === payload.bookingId
              ? {
                  ...b,
                  status: payload.status,
                  days: payload.days ?? b.days,
                  tournament: {
                    ...b.tournament,
                    status: payload.tournamentStatus,
                  },
                }
              : b,
          );
        },
      )

      // Writes answered with the tournament itself.
      .addMatcher(
        isAnyOf(
          createTournament.fulfilled,
          updateTournament.fulfilled,
          submitTournament.fulfilled,
          cancelTournament.fulfilled,
          answerSuggestions.fulfilled,
          askAnotherPitch.fulfilled,
          withdrawTournament.fulfilled,
        ),
        (state, { payload }) => {
          if (!payload?._id) return;
          putSnapshot(state, payload);
          if (!state.mine.some((t) => t._id === payload._id)) {
            state.mine = [toListItem(payload), ...state.mine];
          }
        },
      )

      // A match being recorded: every answer is the whole match.
      .addMatcher(
        isAnyOf(
          startTournamentMatch.fulfilled,
          recordTournamentGoal.fulfilled,
          changeTournamentScore.fulfilled,
          endTournamentMatch.fulfilled,
          recordSubstitution.fulfilled,
          undoSubstitution.fulfilled,
        ),
        (state, { payload }) => {
          if (payload?._id) state.live[payload._id] = payload;
        },
      )

      // Shared action flags.
      .addMatcher(isAnyOf(...actions.map((a) => a.pending)), (state) => {
        state.loadingAction = true;
        state.errorAction = null;
      })
      .addMatcher(isAnyOf(...actions.map((a) => a.fulfilled)), (state) => {
        state.loadingAction = false;
      })
      .addMatcher(
        isAnyOf(...actions.map((a) => a.rejected)),
        (state, action) => {
          state.loadingAction = false;
          state.errorAction = msg(
            action as { payload?: { msg?: string } },
            "Something went wrong",
          );
        },
      );
  },
});

export const {
  tournamentStreamEvent,
  setTournamentDraft,
  resetTournamentDraft,
  clearTournamentActionError,
} = tournamentsSlice.actions;
export default tournamentsSlice.reducer;
