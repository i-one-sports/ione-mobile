import { createAsyncThunk } from "@reduxjs/toolkit";
import apiCall from "./apiCall";
import axiosInstance from "./axios";
import { AsyncThunkConfig } from "@/components/typings/api";
import {
  EntryRequest,
  Team,
  TeamForm,
  TeamInvite,
} from "@/components/typings/team";

// Teams that live on across tournaments (backend src/clubs). Captain-only
// actions by anyone else: 403 CAPTAIN_ONLY. Unknown or archived team: 404.

// Teams I captain or play in, newest first.
export const fetchMyTeams = createAsyncThunk<Team[], void, AsyncThunkConfig>(
  "teams/mine",
  async (_, thunkAPI) => apiCall(axiosInstance.get("/teams/mine"), thunkAPI),
);

export const fetchTeam = createAsyncThunk<Team, string, AsyncThunkConfig>(
  "teams/one",
  async (teamId, thunkAPI) =>
    apiCall(axiosInstance.get(`/teams/${teamId}`), thunkAPI),
);

// The caller becomes captain and the first player.
export const createTeam = createAsyncThunk<Team, TeamForm, AsyncThunkConfig>(
  "teams/create",
  async (form, thunkAPI) =>
    apiCall(axiosInstance.post("/teams", form), thunkAPI),
);

export const updateTeam = createAsyncThunk<
  Team,
  { teamId: string; form: Partial<TeamForm> },
  AsyncThunkConfig
>("teams/update", async ({ teamId, form }, thunkAPI) =>
  apiCall(axiosInstance.patch(`/teams/${teamId}`, form), thunkAPI),
);

// Guest-readable: the invite link opens this first. Any case.
export const fetchTeamInvite = createAsyncThunk<
  TeamInvite,
  string,
  AsyncThunkConfig
>("teams/invite", async (code, thunkAPI) =>
  apiCall(
    axiosInstance.get(`/teams/invite/${code.trim().toUpperCase()}`),
    thunkAPI,
  ),
);

// Joining a team you're already in returns it. 409 TEAM_FULL at 30 players.
export const joinTeamWithCode = createAsyncThunk<
  Team,
  string,
  AsyncThunkConfig
>("teams/join", async (code, thunkAPI) =>
  apiCall(
    axiosInstance.post("/teams/join", { code: code.trim().toUpperCase() }),
    thunkAPI,
  ),
);

// A player leaves (userId = me) or the captain removes someone. Doesn't take
// them out of a squad already entered in a tournament: stillInSquads lists
// the running ones that still have them, so the app can offer to.
export const removeTeamMember = createAsyncThunk<
  {
    removed: boolean;
    stillInSquads?: { tournamentId: string; name: string; entryId: string }[];
  },
  { teamId: string; userId: string },
  AsyncThunkConfig
>("teams/removePlayer", async ({ teamId, userId }, thunkAPI) =>
  apiCall(axiosInstance.delete(`/teams/${teamId}/players/${userId}`), thunkAPI),
);

// The new captain also takes over the team's current tournament entries.
export const handOverCaptaincy = createAsyncThunk<
  Team,
  { teamId: string; userId: string },
  AsyncThunkConfig
>("teams/captain", async ({ teamId, userId }, thunkAPI) =>
  apiCall(axiosInstance.post(`/teams/${teamId}/captain`, { userId }), thunkAPI),
);

// The old code and link stop working.
export const resetTeamInvite = createAsyncThunk<
  { inviteCode: string },
  string,
  AsyncThunkConfig
>("teams/resetInvite", async (teamId, thunkAPI) =>
  apiCall(axiosInstance.post(`/teams/${teamId}/invite/reset`), thunkAPI),
);

// 409 TEAM_IN_TOURNAMENT while it's entered in a tournament.
export const archiveTeam = createAsyncThunk<
  { archived: boolean },
  string,
  AsyncThunkConfig
>("teams/archive", async (teamId, thunkAPI) =>
  apiCall(axiosInstance.delete(`/teams/${teamId}`), thunkAPI),
);

// ─── Asking the captain (TM06b, TM06c) ─────────────────────────────────────

// A player asks their captain to enter the team. One open request per team
// per tournament: later askers are added to it; the first note is kept.
export const askCaptain = createAsyncThunk<
  EntryRequest,
  { tournamentId: string; teamId: string; note?: string },
  AsyncThunkConfig
>("teams/ask", async ({ tournamentId, teamId, note }, thunkAPI) =>
  apiCall(
    axiosInstance.post(`/tournaments/${tournamentId}/entry-requests`, {
      teamId,
      ...(note?.trim() ? { note: note.trim() } : {}),
    }),
    thunkAPI,
  ),
);

// Captain: open requests for tournaments still taking entries.
export const fetchEntryRequests = createAsyncThunk<
  EntryRequest[],
  string,
  AsyncThunkConfig
>("teams/requests", async (teamId, thunkAPI) =>
  apiCall(axiosInstance.get(`/teams/${teamId}/entry-requests`), thunkAPI),
);

// Captain: "Not this time". Everyone who asked is told.
export const declineEntryRequest = createAsyncThunk<
  EntryRequest,
  { tournamentId: string; requestId: string },
  AsyncThunkConfig
>("teams/decline", async ({ tournamentId, requestId }, thunkAPI) =>
  apiCall(
    axiosInstance.post(
      `/tournaments/${tournamentId}/entry-requests/${requestId}/decline`,
    ),
    thunkAPI,
  ),
);
