import {
  QueuedTap,
  addTap,
  isSubTap,
  removeTap,
  removeTapsForMatch,
  setDropped,
  setFlushing,
  setSending,
  setStalled,
} from "@/redux/reducers/recordingQueue";
import type { AppDispatch, RootState } from "@/redux/store";
import { newEventId } from "@/utils/eventId";
import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  decrementScore,
  getMatch,
  incrementScore,
  recordGoal,
} from "./matchesThunk";
import {
  changeTournamentScore,
  recordSubstitution,
  recordTournamentGoal,
  startTournamentMatch,
  undoSubstitution,
} from "./tournamentsThunk";

type ThunkConfig = { state: RootState; dispatch: AppDispatch };

// The latest match from the server. A tournament match has no plain GET with
// its scoreVersion; start is safe to repeat and answers with it while live.
const reload = (tap: QueuedTap, dispatch: AppDispatch) =>
  tap.scope === "tournament"
    ? dispatch(startTournamentMatch(tap.matchId))
    : dispatch(getMatch(tap.matchId));

const RETRY_MS = 5000;

const sendTap = (tap: QueuedTap, dispatch: AppDispatch): Promise<any> => {
  const base = {
    matchId: tap.matchId,
    team: tap.team,
    eventId: tap.eventId,
    expectedScoreVersion: tap.expectedScoreVersion,
  };
  const scorer = {
    playerId: tap.playerId as string,
    assistedBy: tap.assistedBy,
  };
  if (tap.scope === "tournament") {
    if (tap.kind === "SUB")
      return dispatch(
        recordSubstitution({
          matchId: tap.matchId,
          team: tap.team,
          eventId: tap.eventId,
          off: tap.off as string,
          on: tap.on as string,
          ...(tap.reason && { reason: tap.reason }),
        }),
      );
    if (tap.kind === "SUB_UNDO")
      return dispatch(
        undoSubstitution({
          matchId: tap.matchId,
          team: tap.team,
          eventId: tap.eventId,
        }),
      );
    return tap.kind === "GOAL"
      ? dispatch(recordTournamentGoal({ ...base, ...scorer }))
      : dispatch(
          changeTournamentScore({
            ...base,
            delta: tap.kind === "PLUS" ? 1 : -1,
          }),
        );
  }
  if (tap.kind === "GOAL") return dispatch(recordGoal({ ...base, ...scorer }));
  return tap.kind === "PLUS"
    ? dispatch(incrementScore(base))
    : dispatch(decrementScore(base));
};

/**
 * Send queued taps one at a time, in order. A tap leaves the queue once the
 * server answers: 200 (applied, or already applied for this eventId), 409
 * (score moved on), or another 4xx. Network/server errors keep it for a retry.
 */
export const flushRecordingQueue = createAsyncThunk<void, void, ThunkConfig>(
  "recordingQueue/flush",
  async (_, { getState, dispatch }) => {
    dispatch(setFlushing(true));
    try {
      for (;;) {
        const tap = getState().recordingQueue.queue[0];
        if (!tap) break;

        dispatch(setSending(tap.eventId));
        const action: any = await sendTap(tap, dispatch);

        if (!action.error) {
          dispatch(removeTap(tap.eventId));
          // Back online after a stall: reload, the stream may have missed updates.
          if (getState().recordingQueue.stalled) {
            dispatch(setStalled(false));
            reload(tap, dispatch);
          }
          continue;
        }

        const status: number | undefined = action.payload?.status;
        if (status === 409) {
          // Every later tap of the same kind was made against the old score
          // (or, for subs, the old line-up). Goals and subs don't affect
          // each other.
          const subs = isSubTap(tap);
          dispatch(removeTapsForMatch({ matchId: tap.matchId, subs }));
          dispatch(
            setDropped(
              subs
                ? "The team changed since you tapped — check who's on and try again."
                : "The score changed since you tapped — check the score and tap again.",
            ),
          );
          reload(tap, dispatch);
          continue;
        }
        if (status && status >= 400 && status < 500) {
          dispatch(removeTap(tap.eventId));
          dispatch(
            setDropped(
              `${tap.label} wasn't saved: ${action.payload?.msg ?? "rejected"}`,
            ),
          );
          continue;
        }

        // No response, or a server error: keep the tap and try again shortly.
        dispatch(setStalled(true));
        setTimeout(() => dispatch(flushRecordingQueue()), RETRY_MS);
        break;
      }
    } finally {
      dispatch(setSending(null));
      dispatch(setFlushing(false));
    }
  },
  {
    // Only one flush at a time, so taps stay in order.
    condition: (_, { getState }) => !getState().recordingQueue.flushing,
  },
);

/**
 * Save a tap to the phone, then send. Its expectedScoreVersion is what the
 * screen will show once the taps ahead of it land (each goal/undo is +1;
 * the server ignores it on subs).
 */
export const queueTap = createAsyncThunk<
  void,
  Omit<QueuedTap, "eventId" | "expectedScoreVersion" | "queuedAt">,
  ThunkConfig
>("recordingQueue/queueTap", async (tap, { getState, dispatch }) => {
  const { currentMatch } = getState().matches;
  // Each goal/undo ahead is +1 on the scoreVersion; subs don't count.
  const ahead = getState().recordingQueue.queue.filter(
    (queued) => queued.matchId === tap.matchId && !isSubTap(queued),
  ).length;
  const shown =
    tap.scope === "tournament"
      ? (getState().tournaments.live[tap.matchId]?.scoreVersion ?? 0)
      : currentMatch?._id === tap.matchId
        ? currentMatch.scoreVersion
        : 0;

  dispatch(
    addTap({
      ...tap,
      eventId: newEventId(),
      expectedScoreVersion: shown + ahead,
      queuedAt: Date.now(),
    }),
  );
  dispatch(flushRecordingQueue());
});
