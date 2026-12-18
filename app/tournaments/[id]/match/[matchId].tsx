import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, TouchableOpacity, View } from "react-native";
import dayjs from "dayjs";
import { router, useLocalSearchParams } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Toast } from "toastify-react-native";
import LiveSetView from "@/components/match/LiveSetView";
import RecordGoalSheet, {
  GoalTeam,
  RecordedGoal,
} from "@/components/match/RecordGoalSheet";
import Scoreboard from "@/components/match/Scoreboard";
import {
  firstName,
  SheetPlayer,
  SubstitutionSheet,
  SubsList,
  SubRow,
  toSheetPlayer,
} from "@/components/tournaments/Lineup";
import {
  Banner,
  ButtonPair,
  Field,
  Note,
  Outline,
  Radio,
  Screen,
  Sheet,
  Solid,
  T,
} from "@/components/tournaments/ui";
import {
  endTournamentMatch,
  fetchMatchLineups,
  fetchMyTeam,
  fetchTournament,
  fetchTournamentMatch,
  fetchTournamentReferees,
  giveTournamentWalkover,
  rescheduleTournamentFrom,
  resolveTournamentResult,
  reviewTournamentResult,
  startTournamentMatch,
  swapNoShow,
} from "@/api/tournamentsThunk";
import { flushRecordingQueue, queueTap } from "@/api/recordingQueueThunk";
import { isSubTap, setDropped } from "@/redux/reducers/recordingQueue";
import {
  FixtureStage,
  PublicUser,
  SubReason,
  TeamSide,
} from "@/components/typings/tournament";
import useTournamentStream from "@/hooks/useTournamentStream";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { initials, personName, showError, sideName } from "@/utils/tournament";
import { appearedOf, lastSubOf, onPitchOf, withQueued } from "@/utils/lineup";
import { newEventId } from "@/utils/eventId";

const SIDES: TeamSide[] = ["teamOne", "teamTwo"];
const DELAYS = [5, 10, 15, 20, 30, 45];

const idOf = (u: PublicUser | string | null | undefined) =>
  typeof u === "string" ? u : u?._id;

const isKnockout = (stage?: FixtureStage) =>
  !!stage && stage !== "GROUP" && stage !== "LEAGUE";

/** 06:32 */
const mmss = (ms: number) => {
  const total = Math.max(Math.floor(ms / 1000), 0);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

// One tournament match. The referee (or the organiser taking over) records
// it, the captains confirm or dispute the result, the organiser settles
// disputes, gives walkovers and pushes the schedule back. Everyone else
// watches the score.
export default function TournamentMatch() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id, matchId } = useLocalSearchParams<{
    id: string;
    matchId: string;
  }>();
  const { user, isAuthenticated } = useAppSelector((s) => s.auth);
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const view = useAppSelector((s) => s.tournaments.matches[matchId]);
  // Kept from the recording calls; only trusted on the recorder's phone.
  const recorded = useAppSelector((s) => s.tournaments.live[matchId]);
  const referees = useAppSelector((s) => s.tournaments.referees[id]) ?? [];
  const myTeam = useAppSelector((s) => s.tournaments.myTeam[id]);
  // Both team sheets: the referee's bench, subs and scorer lists.
  const sheets = useAppSelector((s) => s.tournaments.lineups[matchId]);
  const { loadingAction } = useAppSelector((s) => s.tournaments);
  const {
    queue,
    sendingId,
    stalled,
    dropped: droppedMessage,
  } = useAppSelector((s) => s.recordingQueue);

  const [goalSheet, setGoalSheet] = useState(false);
  const [takeOver, setTakeOver] = useState(false);
  const [sheet, setSheet] = useState<"settle" | "walkover" | "late" | null>(
    null,
  );
  const [scores, setScores] = useState({ teamOne: "", teamTwo: "" });
  const [pens, setPens] = useState<TeamSide | null>(null);
  const [winner, setWinner] = useState<TeamSide | null>(null);
  const [delay, setDelay] = useState<number | null>(null);
  // LU06: the team whose sub (live) or no-show swap (before kick-off) is
  // being picked.
  const [subSide, setSubSide] = useState<TeamSide | null>(null);
  // What the review answered (the fixture view doesn't carry it).
  const [reviewed, setReviewed] = useState<string | null>(null);

  // Match clock: local to this phone; the server has no clock.
  const [now, setNow] = useState(Date.now());
  const [clock, setClock] = useState({
    offsetMs: 0,
    pausedAt: null as number | null,
    extraMs: 0,
  });

  useEffect(() => {
    if (!t) dispatch(fetchTournament(id));
    dispatch(fetchTournamentMatch(matchId));
  }, [dispatch, id, matchId, t]);

  useEffect(() => {
    if (!isAuthenticated) return;
    dispatch(fetchMyTeam(id));
    // Organiser, captains and referees can read it; anyone else gets a 403.
    dispatch(fetchTournamentReferees(id));
  }, [dispatch, id, isAuthenticated]);

  useTournamentStream(id, true, (event) => {
    if (event === "match.updated" || event === "schedule.shifted")
      dispatch(fetchTournamentMatch(matchId));
    if (
      recorderRef.current &&
      (event === "lineups.locked" ||
        event === "lineup.updated" ||
        event === "schedule.shifted")
    )
      dispatch(fetchMatchLineups({ id, matchId }));
  });

  // ── Who am I for this match ──
  const me = user?._id;
  const organiser = !!t?.isOrganiser;
  const refId = view?.referee?._id ?? null;
  const myRef = referees.find(
    (r) =>
      r._id === refId &&
      r.status === "ACCEPTED" &&
      (r.mode === "OWN_PHONE"
        ? idOf(r.user) === me
        : idOf(r.deviceOwner) === me),
  );
  const mySide = SIDES.find(
    (side) => !!myTeam && view?.[side]?._id === myTeam._id,
  );
  const captainHere = !!mySide && !!myTeam?.isCaptain;
  // The organiser can record in the referee's place, unless they play.
  const organiserCanRecord = organiser && myTeam === null;
  const recorder = !!myRef || (organiserCanRecord && (!refId || takeOver));
  const live = recorder ? recorded : undefined;
  const recorderRef = useRef(recorder);
  recorderRef.current = recorder;

  const status = live?.status ?? view?.status;

  // The referee needs both sheets for the bench, swaps and scorers.
  const bothKnown = !!view?.teamOne && !!view?.teamTwo;
  useEffect(() => {
    if (recorder && bothKnown) dispatch(fetchMatchLineups({ id, matchId }));
  }, [dispatch, recorder, bothKnown, id, matchId, status]);

  // A live match needs its scoreVersion and players: start is safe to
  // repeat and answers with them.
  useEffect(() => {
    if (recorder && status === "LIVE" && !live)
      dispatch(startTournamentMatch(matchId));
  }, [dispatch, recorder, status, live, matchId]);

  // Send any goals left from before (e.g. the app was closed mid-match).
  useEffect(() => {
    dispatch(flushRecordingQueue());
  }, [dispatch]);
  useEffect(() => {
    if (!droppedMessage) return;
    Toast.show({
      type: "info",
      text1: "Check the score",
      text2: droppedMessage,
    });
    dispatch(setDropped(null));
  }, [droppedMessage, dispatch]);

  const startedAtMs = live?.startedAt
    ? new Date(live.startedAt).getTime()
    : now;
  useEffect(() => {
    if (status !== "LIVE" || clock.pausedAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [status, clock.pausedAt]);

  if (!t || !view)
    return (
      <Screen title="Match">
        <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
      </Screen>
    );

  const all = t.fixtures ?? [];
  const nameOf = (side: TeamSide) =>
    live?.[side]?.name ?? sideName(view, side, all);
  const scoreOf = (side: TeamSide) =>
    live
      ? side === "teamOne"
        ? live.teamOneScore
        : live.teamTwoScore
      : view.score[side];
  const board = (side: TeamSide) => ({
    code: initials(nameOf(side)).slice(0, 2).toUpperCase(),
    name: nameOf(side),
    score: status === "SCHEDULED" ? 0 : scoreOf(side),
  });
  const knockout = isKnockout(view.stage);
  const teamsKnown = !!view.teamOne && !!view.teamTwo;
  const refName = view.referee
    ? (view.referee.guestName ?? personName(view.referee.user))
    : null;

  const limitMs = t.matchLengthMin * 60000 + clock.extraMs;
  const elapsedMs = (clock.pausedAt ?? now) - startedAtMs - clock.offsetMs;
  const clockLabel =
    status === "LIVE"
      ? `${mmss(elapsedMs)} / ${mmss(limitMs)}`
      : status === "FINISHED"
        ? "Full time"
        : dayjs(view.slotStart).format("h:mm A");

  const winnerSide: TeamSide | null =
    status !== "FINISHED"
      ? null
      : (live?.penaltyWinner ??
        (view.winner
          ? view.winner === view.teamOne?._id
            ? "teamOne"
            : "teamTwo"
          : null));

  // ── Recording ──
  const recordError = (e: any) => {
    if (e?.status === 409) {
      Toast.show({
        type: "info",
        text1: "Score updated",
        text2: e?.msg ?? "Showing the latest score",
      });
      dispatch(startTournamentMatch(matchId));
      return;
    }
    showError(e, "Not saved");
  };

  const kickOff = () =>
    dispatch(startTournamentMatch(matchId))
      .unwrap()
      .then(() => {
        setNow(Date.now());
        setClock({ offsetMs: 0, pausedAt: null, extraMs: 0 });
        dispatch(fetchTournamentMatch(matchId));
      })
      .catch((e) => showError(e, "Couldn't kick off"));

  const changeScore = (team: TeamSide, delta: number) =>
    dispatch(
      queueTap({
        matchId,
        scope: "tournament",
        kind: delta > 0 ? "PLUS" : "UNDO",
        team,
        label:
          delta > 0
            ? `Goal · ${nameOf(team)}`
            : `Undo last goal · ${nameOf(team)}`,
      }),
    );

  // ── Team sheets and subs (LU06) ──
  // The server's subs plus this phone's queued ones, so the pitch is right
  // while they send.
  const changes = withQueued(
    live?.substitutions ?? [],
    queue.filter((tap) => tap.matchId === matchId && isSubTap(tap)),
  );
  const sheetOf = (side: TeamSide) => sheets?.[side];
  const locked = (side: TeamSide) => sheetOf(side)?.status === "FINAL";
  const starterIds = (side: TeamSide) =>
    sheetOf(side)?.starters?.map((p) => p._id) ?? [];
  const pitchIds = (side: TeamSide) =>
    onPitchOf(starterIds(side), side, changes);
  const benchIds = (side: TeamSide) => {
    const pitch = pitchIds(side);
    return [
      ...starterIds(side),
      ...(sheetOf(side)?.subs ?? []).map((p) => p._id),
    ].filter((pid) => !pitch.includes(pid));
  };
  const personOf = (side: TeamSide, pid: string): SheetPlayer => {
    const p =
      [...(sheetOf(side)?.starters ?? []), ...(sheetOf(side)?.subs ?? [])].find(
        (x) => x._id === pid,
      ) ?? live?.[side]?.players.find((x) => x._id === pid);
    return p ? toSheetPlayer(p) : { _id: pid, name: "Player", position: "" };
  };
  // The record of changes, newest first, for the Subs list.
  const subRows: SubRow[] = changes
    .map((ch, i) => ({
      key: `${i}-${ch.team}-${ch.off}-${ch.on}`,
      minute: ch.at
        ? `${Math.max(1, Math.ceil((new Date(ch.at).getTime() - startedAtMs) / 60000))}'`
        : null,
      team: nameOf(ch.team),
      kind: ch.kind,
      on: firstName(personOf(ch.team, ch.on).name),
      off: firstName(personOf(ch.team, ch.off).name),
      reason: ch.reason,
      undone: !!ch.undoneBy,
    }))
    .reverse();

  const subLabel = (side: TeamSide) => {
    const last = lastSubOf(side, changes);
    return last
      ? `${firstName(personOf(side, last.on).name)} on · ${firstName(personOf(side, last.off).name)} off`
      : undefined;
  };

  // Scorer and assist: only players who've appeared (started or came on);
  // the whole squad for a side without a locked sheet.
  const scorersOf = (side: TeamSide) => {
    const players = live?.[side]?.players ?? [];
    if (!locked(side)) return players;
    const appeared = appearedOf(starterIds(side), side, changes);
    return players.filter((p) => appeared.includes(p._id));
  };
  const goalTeams: Record<TeamSide, GoalTeam> | null =
    live?.teamOne && live.teamTwo
      ? {
          teamOne: {
            name: live.teamOne.name,
            players: scorersOf("teamOne").map((p) => ({
              id: p._id,
              name: personName(p),
            })),
          },
          teamTwo: {
            name: live.teamTwo.name,
            players: scorersOf("teamTwo").map((p) => ({
              id: p._id,
              name: personName(p),
            })),
          },
        }
      : null;
  const playerName = (playerId: string) =>
    goalTeams
      ? ([...goalTeams.teamOne.players, ...goalTeams.teamTwo.players].find(
          (p) => p.id === playerId,
        )?.name ?? "Player")
      : "Player";

  const goal = (g: RecordedGoal) =>
    dispatch(
      queueTap({
        matchId,
        scope: "tournament",
        kind: "GOAL",
        team: g.team,
        playerId: g.scorerId,
        assistedBy: g.assistId ?? undefined,
        label: `Goal · ${playerName(g.scorerId).split(" ")[0]} (${nameOf(g.team)})`,
      }),
    );

  const sendEnd = (penaltyWinner?: TeamSide) =>
    live &&
    dispatch(
      endTournamentMatch({
        matchId,
        expectedScoreVersion: live.scoreVersion,
        penaltyWinner,
      }),
    )
      .unwrap()
      .then(() => dispatch(fetchTournamentMatch(matchId)))
      .catch(recordError);

  const endMatch = () => {
    if (!live) return;
    if (knockout && live.teamOneScore === live.teamTwoScore) {
      Alert.alert(
        "Level score",
        "A knockout match needs a winner. Who won the penalty shootout?",
        [
          { text: "Cancel", style: "cancel" },
          { text: nameOf("teamOne"), onPress: () => sendEnd("teamOne") },
          { text: nameOf("teamTwo"), onPress: () => sendEnd("teamTwo") },
        ],
      );
      return;
    }
    Alert.alert("End match?", "This saves the result.", [
      { text: "Cancel", style: "cancel" },
      { text: "End match", onPress: () => sendEnd() },
    ]);
  };

  const pendingTaps = queue
    .filter((tap) => tap.matchId === matchId)
    .map((tap) => ({
      id: tap.eventId,
      label: tap.label,
      state:
        tap.eventId === sendingId
          ? ("sending" as const)
          : stalled
            ? ("offline" as const)
            : ("queued" as const),
    }));

  // ── Captains: within 10 minutes of full time ──
  const review = (confirm: boolean) =>
    dispatch(reviewTournamentResult({ matchId, confirm }))
      .unwrap()
      .then((r) => {
        setReviewed(r.resultStatus);
        Toast.show({
          type: "success",
          text1: confirm ? "Result confirmed" : "Result disputed",
          text2: confirm
            ? undefined
            : "The organiser will check it and settle the score.",
        });
      })
      .catch((e) =>
        showError(e, confirm ? "Couldn't confirm" : "Couldn't dispute"),
      );
  const dispute = () =>
    Alert.alert(
      "Dispute this result?",
      "The organiser checks it and settles the score. Until then it doesn't count.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Dispute", style: "destructive", onPress: () => review(false) },
      ],
    );

  // ── Organiser ──
  const closeSheet = () => {
    setSheet(null);
    setScores({ teamOne: "", teamTwo: "" });
    setPens(null);
    setWinner(null);
    setDelay(null);
  };
  const afterOrganiser = (text1: string) => {
    Toast.show({ type: "success", text1 });
    closeSheet();
    dispatch(fetchTournamentMatch(matchId));
  };
  const keepScore = () =>
    dispatch(
      resolveTournamentResult({ id, matchId, correction: { confirm: true } }),
    )
      .unwrap()
      .then(() => afterOrganiser("Result confirmed"))
      .catch((e) => showError(e, "Couldn't settle the result"));
  const one = parseInt(scores.teamOne, 10);
  const two = parseInt(scores.teamTwo, 10);
  const scoresOk = one >= 0 && two >= 0 && one <= 99 && two <= 99;
  const needsPens = knockout && scoresOk && one === two;
  const correct = () =>
    dispatch(
      resolveTournamentResult({
        id,
        matchId,
        correction: {
          teamOneScore: one,
          teamTwoScore: two,
          ...(needsPens && pens && { penaltyWinner: pens }),
        },
      }),
    )
      .unwrap()
      .then(() => afterOrganiser("Score corrected"))
      .catch((e) => showError(e, "Couldn't correct the score"));
  const walkover = () =>
    winner &&
    dispatch(giveTournamentWalkover({ id, matchId, winner }))
      .unwrap()
      .then(() => afterOrganiser(`Walkover to ${nameOf(winner)}`))
      .catch((e) => showError(e, "Couldn't give the walkover"));
  const pushBack = () =>
    delay &&
    dispatch(rescheduleTournamentFrom({ id, matchId, delayMin: delay }))
      .unwrap()
      .then((r) =>
        afterOrganiser(
          `${r.moved.length} ${r.moved.length === 1 ? "match" : "matches"} moved back ${delay} min`,
        ),
      )
      .catch((e) => showError(e, "Couldn't move the schedule"));

  const resultStatus = reviewed ?? live?.resultStatus;
  const resultNote =
    live?.walkover || view.status !== "FINISHED"
      ? null
      : resultStatus === "DISPUTED"
        ? "Disputed. It doesn't count until the organiser settles it."
        : resultStatus === "PENDING_CONFIRMATION"
          ? "Recorded on a captain's phone. The other captain has 10 minutes to confirm it; after that it counts."
          : resultStatus === "CONFIRMED"
            ? "Confirmed."
            : null;

  // ── Team sheets (LU02, LU04, LU06) ──
  const sheetOpen =
    status === "SCHEDULED" &&
    !!mySide &&
    view.lineupStatus?.[mySide] !== "FINAL" &&
    new Date(view.lineupDueAt).getTime() > Date.now();
  const sub = (
    side: TeamSide,
    off: SheetPlayer,
    on: SheetPlayer,
    reason?: SubReason,
  ) =>
    dispatch(
      queueTap({
        matchId,
        scope: "tournament",
        kind: "SUB",
        team: side,
        off: off._id,
        on: on._id,
        reason,
        label: `Sub · ${firstName(on.name)} on, ${firstName(off.name)} off${reason === "INJURY" ? " injured" : ""} (${nameOf(side)})`,
      }),
    );
  const undoSub = (side: TeamSide) =>
    dispatch(
      queueTap({
        matchId,
        scope: "tournament",
        kind: "SUB_UNDO",
        team: side,
        label: `Undo last sub · ${nameOf(side)}`,
      }),
    );
  // Before kick-off: one deliberate tap, sent straight away (the queue
  // reloads a match by starting it).
  const swap = (
    side: TeamSide,
    off: SheetPlayer,
    on: SheetPlayer,
    reason?: SubReason,
  ) =>
    dispatch(
      swapNoShow({
        matchId,
        team: side,
        eventId: newEventId(),
        off: off._id,
        on: on._id,
        ...(reason && { reason }),
      }),
    )
      .unwrap()
      .then(() => {
        Toast.show({
          type: "success",
          text1: `${firstName(on.name)} starts`,
          text2: `${firstName(off.name)} goes to the bench.`,
        });
        dispatch(fetchMatchLineups({ id, matchId }));
      })
      .catch((e) => {
        showError(e, "Swap not saved");
        dispatch(fetchMatchLineups({ id, matchId }));
      });

  const openLineups = () =>
    router.push({
      pathname: "/tournaments/[id]/match/[matchId]/lineups",
      params: { id, matchId },
    });

  const refereeMode = myRef?.mode === "CAPTAIN_DEVICE";
  const showControls =
    recorder && teamsKnown && (status === "SCHEDULED" || status === "LIVE");

  return (
    <Screen
      title={view.label}
      lines={[
        view.pitch.name ?? "",
        dayjs(view.slotStart).format("ddd D MMM · h:mm A"),
      ]}
    >
      {refereeMode && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            backgroundColor: "#111",
            marginHorizontal: -20,
            paddingHorizontal: 20,
            paddingVertical: 12,
          }}
        >
          <MaterialCommunityIcons
            name="whistle-outline"
            size={20}
            color="#00FF94"
          />
          <T s={30} w="700" c="#fff">
            Referee mode · {myRef?.guestName ?? "Referee"}
          </T>
        </View>
      )}

      {showControls ? (
        <View style={{ marginHorizontal: -20, marginTop: px(30) }}>
          {status === "LIVE" && !live ? (
            <ActivityIndicator color={c.g} style={{ marginTop: px(80) }} />
          ) : (
            <LiveSetView
              teamOne={board("teamOne")}
              teamTwo={board("teamTwo")}
              clock={clockLabel}
              scheduled={status === "SCHEDULED"}
              onKickOff={kickOff}
              busy={loadingAction}
              pendingTaps={pendingTaps}
              canRecordScorers={!!goalTeams}
              clockPaused={Boolean(clock.pausedAt)}
              onToggleClock={() =>
                setClock((x) =>
                  x.pausedAt
                    ? {
                        ...x,
                        offsetMs: x.offsetMs + (Date.now() - x.pausedAt),
                        pausedAt: null,
                      }
                    : { ...x, pausedAt: Date.now() },
                )
              }
              onAddMinute={() =>
                setClock((x) => ({ ...x, extraMs: x.extraMs + 60000 }))
              }
              onResetClock={() => {
                setNow(Date.now());
                setClock({
                  offsetMs: Date.now() - startedAtMs,
                  pausedAt: null,
                  extraMs: 0,
                });
              }}
              onChangeScore={changeScore}
              onRecordGoal={() => setGoalSheet(true)}
              onCancel={() => router.back()}
              onEndSet={endMatch}
              endTitle="End match"
              clockTitle="Match clock"
            />
          )}
        </View>
      ) : (
        <View style={{ marginTop: px(40), gap: px(24) }}>
          <Scoreboard
            teamOne={board("teamOne")}
            teamTwo={board("teamTwo")}
            clock={status === "LIVE" ? "LIVE" : clockLabel}
            winner={winnerSide}
          />
          <Note top={0}>
            {status === "SCHEDULED"
              ? !teamsKnown
                ? "The teams fill in once the matches before this one are played."
                : refName
                  ? `${refName} referees this match.`
                  : "No referee on this match yet."
              : status === "LIVE"
                ? refName
                  ? `${refName} is recording this match.`
                  : "This match is being recorded."
                : live?.walkover
                  ? "Walkover: the other team didn't turn up."
                  : winnerSide && live?.decidedBy === "PENALTIES"
                    ? `${nameOf(winnerSide)} won on penalties.`
                    : "Full time."}
          </Note>
          {!!resultNote && (
            <Banner amber={resultStatus !== "CONFIRMED"} text={resultNote} />
          )}
        </View>
      )}

      {/* Referee: rolling subs while live; before kick-off, once the
          sheets lock, a no-show swap. Per team, from its locked sheet. */}
      {recorder &&
        teamsKnown &&
        ((status === "LIVE" && !!live) || status === "SCHEDULED") &&
        SIDES.some(locked) && (
          <>
            <ButtonPair
              top={30}
              left={
                locked("teamOne") ? (
                  <Outline
                    title={`${status === "LIVE" ? "Sub" : "Didn't turn up?"} · ${nameOf("teamOne")}`}
                    onPress={() => setSubSide("teamOne")}
                  />
                ) : (
                  <View />
                )
              }
              right={
                locked("teamTwo") ? (
                  <Outline
                    title={`${status === "LIVE" ? "Sub" : "Didn't turn up?"} · ${nameOf("teamTwo")}`}
                    onPress={() => setSubSide("teamTwo")}
                  />
                ) : (
                  <View />
                )
              }
            />
            {status === "SCHEDULED" && (
              <Note>
                {
                  "A starter not here? Swap them for a sub on their team sheet before kick-off."
                }
              </Note>
            )}
          </>
        )}

      {/* The referee's record of subs and swaps (only their phone has it). */}
      {recorder && teamsKnown && <SubsList rows={subRows} />}

      {/* Team sheets: the captain picks theirs; everyone can see both. */}
      {teamsKnown && captainHere && sheetOpen && (
        <Solid
          title="Pick your team sheet"
          onPress={() =>
            router.push({
              pathname: "/tournaments/[id]/match/[matchId]/lineup",
              params: { id, matchId },
            })
          }
          style={{ marginTop: px(36) }}
        />
      )}
      {/* Everyone, the referee too (bench, swaps, who's starting). */}
      {teamsKnown && (
        <Outline
          title="Team sheets"
          onPress={openLineups}
          style={{ marginTop: px(captainHere && sheetOpen ? 20 : 36) }}
        />
      )}

      {/* The organiser takes over when the referee doesn't turn up. */}
      {organiserCanRecord &&
        !!refId &&
        !takeOver &&
        !myRef &&
        teamsKnown &&
        status !== "FINISHED" && (
          <T
            s={27}
            w="600"
            c={c.gDeep}
            accessibilityRole="button"
            onPress={() =>
              Alert.alert(
                "Record this match yourself?",
                `Do this if ${refName ?? "the referee"} isn't here. You can record it in their place.`,
                [
                  { text: "Cancel", style: "cancel" },
                  { text: "Record it", onPress: () => setTakeOver(true) },
                ],
              )
            }
            style={{ textAlign: "center", marginTop: px(36) }}
          >
            Referee not here? Record it yourself
          </T>
        )}

      {/* Captains: confirm or dispute within 10 minutes of full time. */}
      {status === "FINISHED" && captainHere && !live?.walkover && (
        <>
          <ButtonPair
            top={36}
            left={<Outline title="Dispute" color={c.red} onPress={dispute} />}
            right={
              <Solid
                title="Confirm result"
                disabled={loadingAction}
                onPress={() => review(true)}
              />
            }
          />
          <Note>
            {
              "You have 10 minutes after full time. Confirming is only needed when the score was recorded on the other captain's phone."
            }
          </Note>
        </>
      )}

      {/* Organiser tools. */}
      {organiser && status === "FINISHED" && !live?.walkover && (
        <Outline
          title="Settle the result"
          onPress={() => setSheet("settle")}
          style={{ marginTop: px(36) }}
        />
      )}
      {organiser && status !== "FINISHED" && (
        <ButtonPair
          top={36}
          left={
            <Outline title="Running late" onPress={() => setSheet("late")} />
          }
          right={
            status === "SCHEDULED" && teamsKnown ? (
              <Outline title="Walkover" onPress={() => setSheet("walkover")} />
            ) : (
              <View />
            )
          }
        />
      )}
      {organiser &&
        status === "SCHEDULED" &&
        (t.status === "SCHEDULED" || t.status === "LIVE") && (
          <T
            s={27}
            w="600"
            c={c.gDeep}
            accessibilityRole="button"
            onPress={() =>
              router.push(`/tournaments/${id}/postpone?matchId=${matchId}`)
            }
            style={{ textAlign: "center", marginTop: px(30) }}
          >
            Postpone to another day
          </T>
        )}

      {recorder && status === "FINISHED" && (
        <Solid
          title="Done"
          onPress={() => router.back()}
          style={{ marginTop: px(36) }}
        />
      )}

      {goalTeams && (
        <RecordGoalSheet
          isVisible={goalSheet}
          onClose={() => setGoalSheet(false)}
          subtitle={`${view.label} · ${mmss(elapsedMs)}`}
          teams={goalTeams}
          onSubmit={goal}
        />
      )}

      {subSide && (
        <SubstitutionSheet
          visible
          mode={status === "LIVE" ? "sub" : "swap"}
          team={nameOf(subSide)}
          clock={
            status === "LIVE"
              ? mmss(elapsedMs)
              : `kick-off ${dayjs(view.slotStart).format("h:mm A")}`
          }
          onPitch={pitchIds(subSide).map((pid) => personOf(subSide, pid))}
          // A swap brings on one of the sheet's subs; a live sub, anyone on
          // the sheet who isn't on now.
          bench={(status === "LIVE"
            ? benchIds(subSide)
            : (sheetOf(subSide)?.subs ?? []).map((p) => p._id)
          ).map((pid) => personOf(subSide, pid))}
          lastSub={status === "LIVE" ? subLabel(subSide) : undefined}
          onUndo={() => undoSub(subSide)}
          onClose={() => setSubSide(null)}
          onConfirm={(off, on, reason) =>
            status === "LIVE"
              ? sub(subSide, off, on, reason)
              : swap(subSide, off, on, reason)
          }
        />
      )}

      <Sheet
        visible={sheet === "settle"}
        title="Settle the result"
        onClose={closeSheet}
      >
        <T s={25} c={c.sub}>
          {`Use this when a captain disputes the score. Now: ${nameOf("teamOne")} ${scoreOf("teamOne")}–${scoreOf("teamTwo")} ${nameOf("teamTwo")}.`}
        </T>
        <Solid
          title="Keep this score"
          disabled={loadingAction}
          onPress={keepScore}
          style={{ marginTop: px(24) }}
        />
        <T s={27} w="600" style={{ marginTop: px(36) }}>
          Or correct it
        </T>
        <View style={{ flexDirection: "row", gap: px(24), marginTop: px(12) }}>
          {SIDES.map((side) => (
            <View key={side} style={{ flex: 1 }}>
              <Field
                label={nameOf(side)}
                value={scores[side]}
                onChangeText={(v) =>
                  setScores((x) => ({ ...x, [side]: v.replace(/\D/g, "") }))
                }
                keyboardType="number-pad"
                placeholder="0"
              />
            </View>
          ))}
        </View>
        {needsPens && (
          <View style={{ marginTop: px(20), gap: px(12) }}>
            <T s={25} c={c.sub}>
              Level in a knockout match: who won the penalties?
            </T>
            {SIDES.map((side) => (
              <TouchableOpacity
                key={side}
                onPress={() => setPens(side)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: px(20),
                }}
              >
                <Radio on={pens === side} size={44} />
                <T s={28}>{nameOf(side)}</T>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <Outline
          title="Save corrected score"
          onPress={() =>
            scoresOk && (!needsPens || pens)
              ? correct()
              : Toast.show({
                  type: "error",
                  text1: needsPens
                    ? "Pick who won the penalties"
                    : "Enter both scores",
                })
          }
          style={{ marginTop: px(24) }}
        />
      </Sheet>

      <Sheet
        visible={sheet === "walkover"}
        title="Walkover"
        onClose={closeSheet}
      >
        <T s={25} c={c.sub}>
          {
            "A team didn't turn up. The team that did wins 3–0. You can give it from 10 minutes after kick-off time, and it can't be disputed."
          }
        </T>
        <View style={{ marginVertical: px(20), gap: px(12) }}>
          {SIDES.map((side) => (
            <TouchableOpacity
              key={side}
              onPress={() => setWinner(side)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(20),
                paddingVertical: px(10),
              }}
            >
              <Radio on={winner === side} size={44} />
              <T s={28}>{`${nameOf(side)} wins`}</T>
            </TouchableOpacity>
          ))}
        </View>
        <Solid
          title="Give walkover"
          disabled={!winner || loadingAction}
          onPress={walkover}
        />
      </Sheet>

      <Sheet
        visible={sheet === "late"}
        title="Running late"
        onClose={closeSheet}
      >
        <T s={25} c={c.sub}>
          {status === "LIVE"
            ? `Moves every later match on ${view.pitch.name ?? "this pitch"} today back. Their teams get a notification.`
            : `Moves this match and every later one on ${view.pitch.name ?? "this pitch"} today back. Their teams get a notification.`}
        </T>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: px(16),
            marginVertical: px(24),
          }}
        >
          {DELAYS.map((d) => (
            <TouchableOpacity
              key={d}
              onPress={() => setDelay(d)}
              style={{
                paddingHorizontal: px(30),
                paddingVertical: px(16),
                borderRadius: px(20),
                borderWidth: px(3),
                borderColor: delay === d ? c.g : c.line,
                backgroundColor: delay === d ? c.mintTag : "transparent",
              }}
            >
              <T s={27} w={delay === d ? "600" : "400"}>
                {`${d} min`}
              </T>
            </TouchableOpacity>
          ))}
        </View>
        <Solid
          title="Move the schedule"
          disabled={!delay || loadingAction}
          onPress={pushBack}
        />
      </Sheet>
    </Screen>
  );
}
