import { createAsyncThunk } from "@reduxjs/toolkit";
import apiCall from "./apiCall";
import {
  AsyncThunkConfig,
  CreateSessionRequest,
  SearchRegisteredLocationParams,
  sessionPayload,
  StartSessionRequest,
} from "@/components/typings/api";
import {
  AllSessionsResponse,
  SessionByDateResponse,
  SessionByIdResponse,
  SessionSet,
  RegisteredLocationResponse,
  LocationResponse,
} from "@/components/typings/apiResponse";
import axiosInstance from "./axios";

export const nearBy = createAsyncThunk<any[], sessionPayload, AsyncThunkConfig>(
  "/nearby",
  async (payload, thunkAPI) =>
    apiCall(
      axiosInstance.get("/sessions/nearby-sessions", { params: payload }),
      thunkAPI,
    ),
);

export const searchRegisteredLocation = createAsyncThunk<
  RegisteredLocationResponse,
  SearchRegisteredLocationParams,
  AsyncThunkConfig
>("/searchRegisteredLocation", async ({ name }, thunkAPI) =>
  apiCall(
    axiosInstance.get("/location/search", { params: { name } }),
    thunkAPI,
  ),
);

export const nearByLocation = createAsyncThunk<
  any[],
  sessionPayload,
  AsyncThunkConfig
>("/nearbyLocation", async (payload, thunkAPI) =>
  apiCall(axiosInstance.get("/location/nearby", { params: payload }), thunkAPI),
);

// Every unfinished session, newest first. The server ignores lat/lng here
// (it isn't a nearby search) and defaults to 6 per page, so ask for a
// page big enough for the Sessions tab's date strip.
const ALL_SESSIONS_LIMIT = 50;
export const allSessions = createAsyncThunk<
  AllSessionsResponse,
  sessionPayload,
  AsyncThunkConfig
>("/all", async (_payload, thunkAPI) =>
  apiCall(
    axiosInstance.get("/sessions/all", {
      params: { page: 1, limit: ALL_SESSIONS_LIMIT },
    }),
    thunkAPI,
  ),
);

// GET /sessions/my-current — the calling user's active session (or null)
export const getMyCurrentSession = createAsyncThunk<
  SessionByIdResponse | null,
  void,
  AsyncThunkConfig
>("sessions/myCurrent", async (_, thunkAPI) =>
  apiCall(axiosInstance.get("/sessions/my-current"), thunkAPI),
);

// GET /sessions/:sessionId — full session with member paymentStatus fields
export const getSession = createAsyncThunk<
  SessionByIdResponse,
  string,
  AsyncThunkConfig
>("sessions/getOne", async (sessionId, thunkAPI) =>
  apiCall(axiosInstance.get(`/sessions/${sessionId}`), thunkAPI),
);

// GET /sessions/members/:sessionId — member list (nickname only)
export const getSessionMembers = createAsyncThunk<
  any,
  string,
  AsyncThunkConfig
>("sessions/members", async (sessionId, thunkAPI) =>
  apiCall(axiosInstance.get(`/sessions/members/${sessionId}`), thunkAPI),
);

// GET /location/:locationId — one pitch (photo, address, hours, prices in
// kobo). Open to guests, who get the smaller guest pitch view.
export const getPitchDetails = createAsyncThunk<
  LocationResponse,
  string,
  AsyncThunkConfig
>("location/details", async (locationId, thunkAPI) =>
  apiCall(axiosInstance.get(`/location/${locationId}`), thunkAPI),
);

// GET /sessions/by-location/:locationId?date=YYYY-MM-DD
export const getSessionsByLocation = createAsyncThunk<
  SessionByDateResponse[],
  { locationId: string; date: string },
  AsyncThunkConfig
>("sessions/byLocation", async ({ locationId, date }, thunkAPI) =>
  apiCall(
    axiosInstance.get(`/sessions/by-location/${locationId}`, {
      params: { date },
    }),
    thunkAPI,
  ),
);

export const startSession = createAsyncThunk<
  any,
  StartSessionRequest,
  AsyncThunkConfig
>("/startSession", async (payload, thunkAPI) =>
  apiCall(axiosInstance.post("/sessions/start", payload), thunkAPI),
);

export const createSession = createAsyncThunk<
  any,
  { sessionId: string; data: CreateSessionRequest },
  AsyncThunkConfig
>("/createSession", async ({ sessionId, data }, thunkAPI) =>
  apiCall(axiosInstance.post(`/sessions/create/${sessionId}`, data), thunkAPI),
);

// POST /sessions/join/:sessionId — returns { message, session }
export const joinSession = createAsyncThunk<
  { message: string; session: SessionByIdResponse },
  { sessionId: string },
  AsyncThunkConfig
>("/joinSession", async ({ sessionId }, thunkAPI) =>
  apiCall(axiosInstance.post(`/sessions/join/${sessionId}`), thunkAPI),
);

// DELETE /sessions/leave/:sessionId — returns { message, session }
export const leaveSession = createAsyncThunk<
  { message: string; session: SessionByIdResponse },
  string,
  AsyncThunkConfig
>("sessions/leave", async (sessionId, thunkAPI) =>
  apiCall(axiosInstance.delete(`/sessions/leave/${sessionId}`), thunkAPI),
);

// POST /sessions/end/:sessionId
export const endSession = createAsyncThunk<
  { message: string; session: any },
  string,
  AsyncThunkConfig
>("sessions/end", async (sessionId, thunkAPI) =>
  apiCall(axiosInstance.post(`/sessions/end/${sessionId}`), thunkAPI),
);

// DELETE /sessions/delete/:sessionId
export const deleteSession = createAsyncThunk<
  { message: string },
  string,
  AsyncThunkConfig
>("sessions/delete", async (sessionId, thunkAPI) =>
  apiCall(axiosInstance.delete(`/sessions/delete/${sessionId}`), thunkAPI),
);

// POST /sessions/cancel/:sessionId
export const cancelSession = createAsyncThunk<any, string, AsyncThunkConfig>(
  "sessions/cancel",
  async (sessionId, thunkAPI) =>
    apiCall(axiosInstance.post(`/sessions/cancel/${sessionId}`), thunkAPI),
);

// PATCH /sessions/reschedule/:sessionId
export const rescheduleSession = createAsyncThunk<
  { message: string; session: any },
  { sessionId: string; startTime: string; timeDuration: number },
  AsyncThunkConfig
>(
  "sessions/reschedule",
  async ({ sessionId, startTime, timeDuration }, thunkAPI) =>
    apiCall(
      axiosInstance.patch(`/sessions/reschedule/${sessionId}`, {
        startTime,
        timeDuration,
      }),
      thunkAPI,
    ),
);

export const createSets = createAsyncThunk<
  any[],
  { sessionId: string },
  AsyncThunkConfig
>("/createSets", async ({ sessionId }, thunkAPI) =>
  apiCall(axiosInstance.post(`/sets/create/${sessionId}`), thunkAPI),
);

export const getSessionSets = createAsyncThunk<
  SessionSet[],
  { sessionId: string },
  AsyncThunkConfig
>("/getSessionSets", async ({ sessionId }, thunkAPI) =>
  apiCall(axiosInstance.get(`/sets/${sessionId}`), thunkAPI),
);
