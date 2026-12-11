import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import { logOut } from "@/api/authThunks";
import { enterTournament } from "@/api/tournamentsThunk";
import {
  archiveTeam,
  askCaptain,
  createTeam,
  declineEntryRequest,
  fetchEntryRequests,
  fetchMyTeams,
  fetchTeam,
  fetchTeamInvite,
  handOverCaptaincy,
  joinTeamWithCode,
  removeTeamMember,
  resetTeamInvite,
  updateTeam,
} from "@/api/teamsThunk";
import { EntryRequest, Team, TeamInvite } from "@/components/typings/team";

interface State {
  /** GET /teams/mine; null until loaded. */
  mine: Team[] | null;
  loadingMine: boolean;
  errorMine: string | null;
  byId: Record<string, Team>;
  loadingTeam: boolean;
  errorTeam: string | null;
  /** By upper-case code. */
  invites: Record<string, TeamInvite>;
  loadingInvite: boolean;
  errorInvite: string | null;
  /** Captain: open requests by team id (GET /teams/:teamId/entry-requests). */
  requests: Record<string, EntryRequest[]>;
  /** Player: what I asked, by "tournamentId:teamId" (this session only). */
  asked: Record<string, EntryRequest>;
  /** Create, edit, join, remove, hand over, reset, archive, ask, decline. */
  loadingAction: boolean;
}

const initialState: State = {
  mine: null,
  loadingMine: false,
  errorMine: null,
  byId: {},
  loadingTeam: false,
  errorTeam: null,
  invites: {},
  loadingInvite: false,
  errorInvite: null,
  requests: {},
  asked: {},
  loadingAction: false,
};

/** Keep byId and my list in step with a team the server sent back. */
function store(state: State, team: Team) {
  state.byId[team._id] = team;
  if (!state.mine) return;
  const i = state.mine.findIndex((t) => t._id === team._id);
  if (i >= 0) state.mine[i] = team;
  else state.mine.unshift(team);
}

function drop(state: State, teamId: string) {
  delete state.byId[teamId];
  if (state.mine) state.mine = state.mine.filter((t) => t._id !== teamId);
}

const actions = [
  createTeam,
  updateTeam,
  joinTeamWithCode,
  removeTeamMember,
  handOverCaptaincy,
  resetTeamInvite,
  archiveTeam,
  askCaptain,
  declineEntryRequest,
];

export const teamsSlice = createSlice({
  name: "teams",
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      // (addCase calls must all come before the addMatcher calls.)
      .addCase(logOut.fulfilled, () => initialState)

      .addCase(fetchMyTeams.pending, (state) => {
        state.loadingMine = true;
        state.errorMine = null;
      })
      .addCase(fetchMyTeams.fulfilled, (state, { payload }) => {
        state.loadingMine = false;
        state.mine = payload;
        payload.forEach((t) => (state.byId[t._id] = t));
      })
      .addCase(fetchMyTeams.rejected, (state, action) => {
        state.loadingMine = false;
        state.errorMine = action.payload?.msg ?? "Couldn't load your teams";
      })

      .addCase(fetchTeam.pending, (state) => {
        state.loadingTeam = true;
        state.errorTeam = null;
      })
      .addCase(fetchTeam.fulfilled, (state, { payload }) => {
        state.loadingTeam = false;
        store(state, payload);
      })
      .addCase(fetchTeam.rejected, (state, action) => {
        state.loadingTeam = false;
        state.errorTeam = action.payload?.msg ?? "Couldn't load the team";
        // Archived, or I was removed: it's gone from my list too.
        if (action.payload?.status === 404) drop(state, action.meta.arg);
      })

      .addCase(fetchTeamInvite.pending, (state) => {
        state.loadingInvite = true;
        state.errorInvite = null;
      })
      .addCase(fetchTeamInvite.fulfilled, (state, { payload, meta }) => {
        state.loadingInvite = false;
        state.invites[meta.arg.trim().toUpperCase()] = payload;
      })
      .addCase(fetchTeamInvite.rejected, (state, action) => {
        state.loadingInvite = false;
        state.errorInvite =
          action.payload?.status === 404
            ? "This invite doesn't work any more. Ask the captain for a new link."
            : (action.payload?.msg ?? "Couldn't open the invite");
      })

      .addCase(removeTeamMember.fulfilled, (state, { meta }) => {
        const { teamId, userId } = meta.arg;
        const team = state.byId[teamId];
        if (!team) return;
        // Only the captain removes others, so anyone else removed themselves.
        if (!team.isCaptain) {
          drop(state, teamId);
          return;
        }
        team.players = team.players.filter((p) => p._id !== userId);
        team.playerCount = team.players.length;
        store(state, team);
      })
      .addCase(resetTeamInvite.fulfilled, (state, { payload, meta }) => {
        const team = state.byId[meta.arg];
        if (!team) return;
        team.inviteCode = payload.inviteCode;
        store(state, team);
      })
      .addCase(archiveTeam.fulfilled, (state, { meta }) => {
        drop(state, meta.arg);
      })

      .addCase(askCaptain.fulfilled, (state, { payload }) => {
        state.asked[`${payload.tournamentId}:${payload.teamId}`] = payload;
      })
      .addCase(fetchEntryRequests.fulfilled, (state, { payload, meta }) => {
        state.requests[meta.arg] = payload;
      })
      // Declined, or entering the team closed it.
      .addCase(declineEntryRequest.fulfilled, (state, { payload }) => {
        const list = state.requests[payload.teamId];
        if (list)
          state.requests[payload.teamId] = list.filter(
            (r) => r._id !== payload._id,
          );
      })
      .addCase(enterTournament.fulfilled, (state, { meta }) => {
        const { id, teamId } = meta.arg;
        const list = state.requests[teamId];
        if (list)
          state.requests[teamId] = list.filter((r) => r.tournamentId !== id);
      })

      .addMatcher(
        isAnyOf(
          createTeam.fulfilled,
          updateTeam.fulfilled,
          joinTeamWithCode.fulfilled,
          handOverCaptaincy.fulfilled,
        ),
        (state, { payload }) => store(state, payload),
      )
      .addMatcher(isAnyOf(...actions.map((a) => a.pending)), (state) => {
        state.loadingAction = true;
      })
      .addMatcher(
        isAnyOf(
          ...actions.map((a) => a.fulfilled),
          ...actions.map((a) => a.rejected),
        ),
        (state) => {
          state.loadingAction = false;
        },
      );
  },
});

export default teamsSlice.reducer;
