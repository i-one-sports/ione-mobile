import { AsyncThunkConfig } from "@/components/typings/api";
import {
  SessionByDateResponse,
  ChangePasswordPayload,
  SessionByDatePayload,
  ChangePasswordResponse,
  DashboardSummary,
  LastMatch,
  LocationResponse,
  PitchConditionType,
  RevenueStats,
  TransactionHistoryResponse,
  UpcomingSession,
  UpdatePitchConditionResponse,
  UpdatePricingOptionsResponse,
  UsersChart,
  VisitorResponse,
  SessionByIdResponse,
  UpdateOpenHoursResponse,
  PaymentHistoryResponse,
  SessionPaymentDetailsResponse,
  UpdatePitchPhotoResponse,
  OwnerMonthlyPassesResponse,
  UpdateMonthlyPassSalesResponse,
} from "@/components/typings/apiResponse";
import { createAsyncThunk } from "@reduxjs/toolkit";
import { Platform } from "react-native";
import apiCall from "./apiCall";
import axiosInstance, { uploadAxios } from "./axios";

export const getLocation = createAsyncThunk<
  LocationResponse,
  void,
  AsyncThunkConfig
>("location/getLocation", async (_, thunkAPI) => {
  return apiCall(axiosInstance.get(`/location`), thunkAPI);
});

export const getLocationDashboard = createAsyncThunk<
  DashboardSummary,
  string,
  AsyncThunkConfig
>("location/getLocationDashboard", async (locationId, thunkAPI) => {
  return apiCall(
    axiosInstance.get(`/location/${locationId}/dashboard`),
    thunkAPI,
  );
});

export const getSummary = createAsyncThunk<
  DashboardSummary,
  string,
  AsyncThunkConfig
>("location/getSummary", async (locationId, thunkAPI) => {
  return apiCall(
    axiosInstance.get(`/location/${locationId}/dashboard/summary`),
    thunkAPI,
  );
});

export const getLastMatches = createAsyncThunk<
  LastMatch[],
  string,
  AsyncThunkConfig
>("location/getLastMatches", async (locationId, thunkAPI) => {
  return apiCall(
    axiosInstance.get(`/location/${locationId}/dashboard/last-matches`),
    thunkAPI,
  );
});

export const getVisitorsCount = createAsyncThunk<
  VisitorResponse,
  string,
  AsyncThunkConfig
>("location/getVisitorsCount", async (locationId, thunkAPI) => {
  return apiCall(
    axiosInstance.get(`/location/${locationId}/dashboard/visitors`),
    thunkAPI,
  );
});

export const getSessionByDate = createAsyncThunk<
  SessionByDateResponse[],
  SessionByDatePayload,
  AsyncThunkConfig
>("/sessionbydate", async ({ locationId, date }, thunkAPI) => {
  return apiCall(
    axiosInstance.get(`/sessions/by-location/${locationId}`, {
      params: { date },
    }),
    thunkAPI,
  );
});

export const getSessionById = createAsyncThunk<
  SessionByIdResponse,
  string,
  AsyncThunkConfig
>("/sessionbyid", async (sessionId, thunkAPI) => {
  return apiCall(axiosInstance.get(`/sessions/${sessionId}`), thunkAPI);
});

export const getUpcomingSessions = createAsyncThunk<
  UpcomingSession[],
  string,
  AsyncThunkConfig
>("location/getUpcomingSessions", async (locationId, thunkAPI) => {
  return apiCall(
    axiosInstance.get(`/location/${locationId}/dashboard/upcoming-sessions`),
    thunkAPI,
  );
});

export const getRevenue = createAsyncThunk<
  RevenueStats,
  string,
  AsyncThunkConfig
>("location/getRevenue", async (locationId, thunkAPI) => {
  return apiCall(
    axiosInstance.get(`/location/${locationId}/dashboard/revenue`),
    thunkAPI,
  );
});

export const getUsersChart = createAsyncThunk<
  UsersChart,
  string,
  AsyncThunkConfig
>("location/getUsersChart", async (locationId, thunkAPI) => {
  return apiCall(
    axiosInstance.get(`/location/${locationId}/dashboard/users-chart`),
    thunkAPI,
  );
});

export const updatePitchCondition = createAsyncThunk<
  UpdatePitchConditionResponse,
  { locationId: string; pitchCondition: PitchConditionType },
  AsyncThunkConfig
>(
  "/location/pitch-condition",
  async ({ locationId, pitchCondition }, thunkAPI) => {
    return apiCall(
      axiosInstance.patch(`/location/${locationId}/pitch-condition`, {
        pitchCondition,
      }),
      thunkAPI,
    );
  },
);

export const updatePitchPhoto = createAsyncThunk<
  UpdatePitchPhotoResponse,
  { locationId: string; file: { uri: string; type: string; name: string } },
  AsyncThunkConfig
>("/location/pitch-photo", async ({ locationId, file }, thunkAPI) => {
  const uri =
    Platform.OS === "android" && !file.uri.startsWith("file://")
      ? `file://${file.uri}`
      : file.uri;

  const formData = new FormData();
  formData.append("file", {
    uri,
    name: file.name || `pitch_${Date.now()}.jpg`,
    type: file.type || "image/jpeg",
  } as any);

  return apiCall(
    uploadAxios.post(`/location/pitch/${locationId}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      transformRequest: (data) => data,
    }),
    thunkAPI,
  );
});

export const changePassword = createAsyncThunk<
  ChangePasswordResponse,
  ChangePasswordPayload,
  AsyncThunkConfig
>("/user/change-password", async (payload, thunkAPI) => {
  return apiCall(
    axiosInstance.patch(`/user/change-password`, payload),
    thunkAPI,
  );
});

export const getLocationTransactions = createAsyncThunk<
  PaymentHistoryResponse,
  { locationId: string; page?: number; limit?: number; type?: string },
  AsyncThunkConfig
>(
  "billing/LocationTransactions",
  async ({ locationId, page = 1, limit = 10, type }, thunkAPI) => {
    const params = `page=${page}&limit=${limit}${type ? `&type=${type}` : ""}`;
    const endpoint = `/billing/location/${locationId}/transactions?${params}`;
    const result = await apiCall(axiosInstance.get(endpoint), thunkAPI);
    return result;
  },
);

export const updatePricingOptions = createAsyncThunk<
  UpdatePricingOptionsResponse,
  { locationId: string },
  AsyncThunkConfig
>("/location/pricing-options", async ({ locationId, ...payload }, thunkAPI) => {
  return apiCall(
    axiosInstance.patch(`/location/${locationId}/pricing-options`, payload),
    thunkAPI,
  );
});

export const getOwnerMonthlyPasses = createAsyncThunk<
  OwnerMonthlyPassesResponse,
  { locationId: string },
  AsyncThunkConfig
>("/location/monthly-passes", async ({ locationId }, thunkAPI) => {
  return apiCall(
    axiosInstance.get(`/location/${locationId}/monthly-passes`),
    thunkAPI,
  );
});

export const updateMonthlyPassSales = createAsyncThunk<
  UpdateMonthlyPassSalesResponse,
  { locationId: string; paused: boolean },
  AsyncThunkConfig
>("/location/monthly-pass-sales", async ({ locationId, paused }, thunkAPI) => {
  return apiCall(
    axiosInstance.patch(`/location/${locationId}/monthly-pass-sales`, {
      paused,
    }),
    thunkAPI,
  );
});

export const updateOpenHours = createAsyncThunk<
  UpdateOpenHoursResponse,
  { locationId: string; openingHour: string; closingHour: string },
  AsyncThunkConfig
>("/location/opening-hours", async ({ locationId, ...payload }, thunkAPI) => {
  return apiCall(
    axiosInstance.patch(`/location/${locationId}/opening-hours`, payload),
    thunkAPI,
  );
});

export const getLocationTeamStatus = createAsyncThunk<
  SessionPaymentDetailsResponse,
  { locationId: string; sessionId: string },
  AsyncThunkConfig
>(
  "/billing/LocationTeamStatus",
  async ({ locationId, sessionId }, thunkAPI) => {
    const endpoint = `/billing/location/${locationId}/sessions/${sessionId}/team-status`;
    const result = await apiCall(axiosInstance.get(endpoint), thunkAPI);
    return result;
  },
);

// Which city the pitch is in. Tournaments are listed by city, so a pitch
// needs one before organisers can book it for a tournament.
export const updatePitchCity = createAsyncThunk<
  { message: string; city: string | null },
  { locationId: string; city: string },
  AsyncThunkConfig
>("/location/city", async ({ locationId, city }, thunkAPI) =>
  apiCall(
    axiosInstance.patch(`/location/${locationId}/city`, { city }),
    thunkAPI,
  ),
);

// The tournament hire price in kobo per hour (null clears it). Display only:
// organisers see it and pay the owner directly.
export const updateTournamentPricing = createAsyncThunk<
  { message: string; tournamentHirePerHour: number | null },
  { locationId: string; tournamentHirePerHour: number | null },
  AsyncThunkConfig
>(
  "/location/tournament-pricing",
  async ({ locationId, tournamentHirePerHour }, thunkAPI) =>
    apiCall(
      axiosInstance.patch(`/location/${locationId}/tournament-pricing`, {
        tournamentHirePerHour,
      }),
      thunkAPI,
    ),
);
