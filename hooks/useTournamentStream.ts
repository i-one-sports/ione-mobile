import { useEffect, useRef, useState } from "react";
import EventSource from "react-native-sse";
import * as SecureStore from "expo-secure-store";
import { apiUrl } from "@/constants/api";
import { useAppDispatch } from "@/redux/store";
import { tournamentStreamEvent } from "@/redux/reducers/tournaments";
import {
  TournamentEventType,
  TournamentStreamEvent,
} from "@/components/typings/tournament";

/**
 * Live tournament from GET /tournaments/:id/stream, while a tournament
 * screen (detail, fixtures, table, bracket) is open. Every event carries the
 * whole public snapshot, which replaces the one in the tournaments slice.
 * onEvent gets the event type for side effects, e.g. a toast on
 * schedule.shifted or refetching my team on pool.updated.
 * Guests may watch listed tournaments.
 */
export default function useTournamentStream(
  tournamentId: string | undefined,
  enabled = true,
  onEvent?: (event: TournamentEventType, data: TournamentStreamEvent) => void,
) {
  const dispatch = useAppDispatch();
  const [connected, setConnected] = useState(false);

  // Latest callback without reconnecting when it changes.
  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  });

  useEffect(() => {
    if (!tournamentId || !enabled) return;

    let es: EventSource | null = null;
    let cancelled = false;

    const connect = async () => {
      const token = await SecureStore.getItemAsync("i-one");
      if (cancelled) return;

      es = new EventSource(apiUrl(`tournaments/${tournamentId}/stream`), {
        withCredentials: true,
        headers: {
          Accept: "text/event-stream",
          "Cache-Control": "no-cache",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      es.addEventListener("open", () => setConnected(true));

      es.addEventListener("message", (event) => {
        try {
          if (!event.data) return;
          const data = JSON.parse(event.data);
          // Also sent: { type: "connected" } and { type: "heartbeat" }.
          if (!data?.event || !data?.snapshot) return;
          dispatch(tournamentStreamEvent(data as TournamentStreamEvent));
          onEventRef.current?.(data.event, data);
        } catch {
          // ignore malformed messages
        }
      });

      // Not allowed to watch, or the stream is full: one error, then closed.
      es.addEventListener("error", () => setConnected(false));
    };

    connect();

    return () => {
      cancelled = true;
      es?.removeAllEventListeners();
      es?.close();
      setConnected(false);
    };
  }, [tournamentId, enabled, dispatch]);

  return { connected };
}
