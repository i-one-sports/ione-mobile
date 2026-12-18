import {
  AuthorizationStatus,
  deleteToken,
  getAPNSToken,
  getMessaging,
  getToken,
  registerDeviceForRemoteMessages,
  requestPermission,
  type RemoteMessage,
} from "@react-native-firebase/messaging";
import { PermissionsAndroid, Platform } from "react-native";

/**
 * Ask the OS for permission to show notifications.
 * iOS: Firebase's requestPermission (AUTHORIZED or PROVISIONAL count as granted).
 * Android 13+: runtime POST_NOTIFICATIONS. Older Android grants at install.
 */
export async function askNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "ios") {
    const status = await requestPermission(getMessaging());
    return (
      status === AuthorizationStatus.AUTHORIZED ||
      status === AuthorizationStatus.PROVISIONAL
    );
  }

  if (Platform.OS === "android" && Number(Platform.Version) >= 33) {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }

  return true;
}

/**
 * iOS hands Firebase the APNs token asynchronously after registration;
 * getToken throws "No APNS token specified" if it isn't there yet.
 */
async function waitForApnsToken(timeoutMs = 10000): Promise<void> {
  if (Platform.OS !== "ios") return;
  const messaging = getMessaging();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await getAPNSToken(messaging)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

/**
 * Request permission and return this device's FCM token, or null if denied.
 * iOS needs an explicit APNs registration (separate from permission) before
 * getToken works; it's a no-op on Android.
 */
export async function getPushToken(): Promise<string | null> {
  const granted = await askNotificationPermission();
  if (!granted) return null;
  const messaging = getMessaging();
  await registerDeviceForRemoteMessages(messaging);
  await waitForApnsToken();
  return getToken(messaging);
}

/** Best-effort removal of this device's FCM token (used on logout). */
export async function deletePushToken(): Promise<void> {
  try {
    await deleteToken(getMessaging());
  } catch (err) {
    console.log("FCM deleteToken failed", err);
  }
}

/**
 * Pull the sessionId out of a notification. The backend sends it inside
 * `data.payload` as a JSON string (FCM data values must be strings).
 */
export function extractSessionIdFromMessage(
  message: RemoteMessage | null | undefined,
): string | null {
  const raw = message?.data?.payload;
  if (typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed?.sessionId === "string" ? parsed.sessionId : null;
  } catch {
    return null;
  }
}

/**
 * Screens some notification types open instead of the session page.
 * The type is read from `data.type` (or inside `data.payload` as a fallback).
 */
export function extractNotificationTarget(
  message: RemoteMessage | null | undefined,
):
  | {
      pathname: "/match/referee-invite";
      params: { sessionId: string; refereeId: string };
    }
  | {
      pathname: "/match/take-whistle";
      params: { sessionId: string; matchId: string };
    }
  | {
      pathname: "/match/result-review";
      params: { sessionId: string; matchId: string };
    }
  | {
      pathname: "/joinsession";
      params: { sessionId: string; pay: "1" };
    }
  | {
      pathname: "/owner/tournament-booking/[bookingId]";
      params: { bookingId: string };
    }
  | {
      pathname: "/tournaments/[id]";
      params: { id: string; tab?: string; request?: string };
    }
  | {
      pathname: "/tournaments/[id]/awards/vote";
      params: { id: string };
    }
  | {
      pathname: "/tournaments/[id]/approvals";
      params: { id: string };
    }
  | {
      pathname: "/tournaments/[id]/squad";
      params: { id: string };
    }
  | {
      pathname:
        | "/tournaments/[id]/match/[matchId]/lineup"
        | "/tournaments/[id]/match/[matchId]/lineups"
        | "/tournaments/[id]/match/[matchId]/starting";
      params: { id: string; matchId: string };
    }
  | { pathname: "/tournaments/refereeing" }
  | { pathname: "/admin/tournament-requests" }
  | null {
  const raw = message?.data?.payload;
  let payload: any = null;
  if (typeof raw === "string") {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = null;
    }
  }
  const type = message?.data?.type ?? payload?.type;

  // Tournaments: every push carries payload.tournamentId.
  const tournamentId =
    typeof payload?.tournamentId === "string" ? payload.tournamentId : null;
  if (
    type === "TOURNAMENT_BOOKING_REQUEST" &&
    typeof payload?.bookingId === "string"
  ) {
    return {
      pathname: "/owner/tournament-booking/[bookingId]",
      params: { bookingId: payload.bookingId },
    };
  }
  // A tournament referee invite (a session one carries sessionId instead).
  if (type === "REFEREE_INVITE" && tournamentId) {
    return { pathname: "/tournaments/refereeing" };
  }
  // Owners: matches were postponed (a day added or given back). That push
  // carries bookingId, so open the booking.
  if (
    type === "TOURNAMENT_BOOKING_UPDATE" &&
    typeof payload?.bookingId === "string"
  ) {
    return {
      pathname: "/owner/tournament-booking/[bookingId]",
      params: { bookingId: payload.bookingId },
    };
  }
  // Owners: the organiser answered their suggested hours, or withdrew. The
  // push has no bookingId, so open the requests list.
  if (type === "TOURNAMENT_BOOKING_UPDATE") {
    return { pathname: "/admin/tournament-requests" };
  }
  // Organiser: an owner answered their days.
  if (type === "TOURNAMENT_BOOKING_DECIDED" && tournamentId) {
    return {
      pathname: "/tournaments/[id]/approvals",
      params: { id: tournamentId },
    };
  }
  if (type === "TOURNAMENT_AWARDS_OPEN" && tournamentId) {
    return {
      pathname: "/tournaments/[id]/awards/vote",
      params: { id: tournamentId },
    };
  }
  // "Seun joined Lekki Lions — add them to your squad?" (the only entry
  // update carrying userId and teamId): the captain's squad screen.
  if (
    type === "TOURNAMENT_ENTRY_UPDATE" &&
    tournamentId &&
    typeof payload?.userId === "string" &&
    typeof payload?.teamId === "string"
  ) {
    return {
      pathname: "/tournaments/[id]/squad",
      params: { id: tournamentId },
    };
  }
  // Team sheets. The captain's reminder opens the picker.
  const matchId = typeof payload?.matchId === "string" ? payload.matchId : null;
  if (type === "TOURNAMENT_LINEUP_REMINDER" && tournamentId && matchId) {
    return {
      pathname: "/tournaments/[id]/match/[matchId]/lineup",
      params: { id: tournamentId, matchId },
    };
  }
  // One type, two kinds: "You're starting / on the bench vs …" at the
  // deadline (only the title tells them apart), or "X's team sheet is in".
  if (type === "TOURNAMENT_LINEUP" && tournamentId && matchId) {
    const title = message?.notification?.title ?? "";
    const mine = /^You're (starting|on the bench)/.test(title);
    return {
      pathname: mine
        ? "/tournaments/[id]/match/[matchId]/starting"
        : "/tournaments/[id]/match/[matchId]/lineups",
      params: { id: tournamentId, matchId },
    };
  }
  if (
    tournamentId &&
    typeof type === "string" &&
    type.startsWith("TOURNAMENT_")
  ) {
    return {
      pathname: "/tournaments/[id]",
      params: {
        id: tournamentId,
        ...(type === "TOURNAMENT_SCHEDULE" && { tab: "Fixtures" }),
        // A captain's players asked to enter: open the request.
        ...(type === "TOURNAMENT_ENTRY_REQUEST" &&
          typeof payload?.requestId === "string" && {
            request: payload.requestId,
          }),
      },
    };
  }
  if (
    type === "REFEREE_INVITE" &&
    typeof payload?.sessionId === "string" &&
    typeof payload?.refereeId === "string"
  ) {
    return {
      pathname: "/match/referee-invite",
      params: { sessionId: payload.sessionId, refereeId: payload.refereeId },
    };
  }
  // "Your game will be cancelled in 3 minutes … Pay now to keep it": open
  // the session and go straight to its pay screen (joinsession's `pay`).
  if (type === "SESSION_AT_RISK" && typeof payload?.sessionId === "string") {
    return {
      pathname: "/joinsession",
      params: { sessionId: payload.sessionId, pay: "1" },
    };
  }
  // Not sent by the backend yet — requested so a referee who's handed the
  // whistle hears about it without the app open.
  if (
    type === "MATCH_RESULT_REVIEW" &&
    typeof payload?.sessionId === "string" &&
    typeof payload?.matchId === "string"
  ) {
    return {
      pathname: "/match/result-review",
      params: { sessionId: payload.sessionId, matchId: payload.matchId },
    };
  }
  if (
    type === "REFEREE_ASSIGNED" &&
    typeof payload?.sessionId === "string" &&
    typeof payload?.matchId === "string"
  ) {
    return {
      pathname: "/match/take-whistle",
      params: { sessionId: payload.sessionId, matchId: payload.matchId },
    };
  }
  return null;
}

/** The notification's type, from `data.type` (or inside `data.payload`). */
export function notificationType(
  message: RemoteMessage | null | undefined,
): string | undefined {
  const raw = message?.data?.payload;
  if (typeof message?.data?.type === "string") return message.data.type;
  if (typeof raw !== "string") return undefined;
  try {
    return JSON.parse(raw)?.type;
  } catch {
    return undefined;
  }
}
