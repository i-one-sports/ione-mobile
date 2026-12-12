import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Avatar, Note, Screen, Solid, T } from "@/components/tournaments/ui";
import { fClock, PushCard, shortLabel } from "@/components/tournaments/Lineup";
import {
  fetchMatchLineups,
  fetchTournamentMatch,
} from "@/api/tournamentsThunk";
import { TeamSide } from "@/components/typings/tournament";
import useTournamentStream from "@/hooks/useTournamentStream";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { positionName } from "@/utils/team";
import { personName } from "@/utils/tournament";

const SIDES: TeamSide[] = ["teamOne", "teamTwo"];

// LU05 · At the deadline each player on a sheet is told whether they start
// or are on the bench (TOURNAMENT_LINEUP push). Worked out from both sheets:
// the server has no "my place" endpoint. ?push=1 also shows the
// notifications as the phone does.
export default function Starting() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id, matchId, push } = useLocalSearchParams<{
    id: string;
    matchId: string;
    push?: string;
  }>();
  const me = useAppSelector((s) => s.auth.user?._id);
  const data = useAppSelector((s) => s.tournaments.lineups[matchId]);
  const fixture = useAppSelector((s) => s.tournaments.matches[matchId]);
  const { loadingLineups, errorLineups } = useAppSelector((s) => s.tournaments);

  useEffect(() => {
    dispatch(fetchMatchLineups({ id, matchId }));
    dispatch(fetchTournamentMatch(matchId));
  }, [dispatch, id, matchId]);

  useTournamentStream(id, true, (event) => {
    if (event === "lineup.updated" || event === "lineups.locked")
      dispatch(fetchMatchLineups({ id, matchId }));
  });

  const seeBoth = () =>
    router.push({
      pathname: "/tournaments/[id]/match/[matchId]/lineups",
      params: { id, matchId },
    });

  if (!data)
    return (
      <Screen title="Team sheet">
        {loadingLineups || !errorLineups ? (
          <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
        ) : (
          <Note top={60}>{errorLineups}</Note>
        )}
      </Screen>
    );

  // Where am I: a starter or a sub on either sheet.
  let place: { side: TeamSide; starting: boolean } | null = null;
  for (const side of SIDES) {
    const sheet = data[side];
    if (sheet?.starters?.some((p) => p._id === me))
      place = { side, starting: true };
    else if (sheet?.subs?.some((p) => p._id === me))
      place = { side, starting: false };
    if (place) break;
  }
  const meOnSheet = place
    ? [
        ...(data[place.side]?.starters ?? []),
        ...(data[place.side]?.subs ?? []),
      ].find((p) => p._id === me)
    : undefined;
  const mine = place ? data[place.side] : null;
  const theirs = place
    ? data[place.side === "teamOne" ? "teamTwo" : "teamOne"]
    : null;
  const final = !!mine && mine.status === "FINAL";
  const title = shortLabel(data.label);
  const where = [fClock(data.slotStart), fixture?.pitch.name]
    .filter(Boolean)
    .join(" · ");

  if (!place || !mine)
    return (
      <Screen title={title}>
        <Note top={40}>
          {"You're not on either team sheet for this match."}
        </Note>
        <Solid
          title="See both team sheets"
          onPress={seeBoth}
          style={{ marginTop: px(36) }}
        />
      </Screen>
    );

  const starting = place.starting;
  const opponent = theirs?.name ?? "your opponent";

  return (
    <Screen title={title}>
      {push === "1" && (
        <View style={{ gap: px(14), marginBottom: px(40) }}>
          <PushCard
            title={
              starting
                ? `You're starting vs ${opponent} ⚽`
                : `You're on the bench vs ${opponent}`
            }
            text={`Kick-off ${where}`}
            time={fClock(data.dueAt)}
          />
        </View>
      )}

      <View style={{ alignItems: "center", marginTop: px(20) }}>
        <Avatar name={personName(meOnSheet)} size={130} />
        <T s={40} w="700" style={{ marginTop: px(30) }}>
          {starting
            ? final
              ? "You're starting"
              : "You're down to start"
            : final
              ? "You're on the bench"
              : "You're down as a sub"}
        </T>
        <T s={24} c={c.sub}>
          {[
            `${mine.name} v ${opponent}`,
            meOnSheet?.position && positionName(meOnSheet.position),
          ]
            .filter(Boolean)
            .join(" · ")}
        </T>
        <View
          style={{
            backgroundColor: starting ? c.g : c.chip,
            borderRadius: 99,
            paddingHorizontal: px(30),
            paddingVertical: px(8),
            marginTop: px(26),
          }}
        >
          <T s={21} w="700" c={starting ? "#000" : c.ink}>
            {starting ? `STARTING ${mine.starters?.length ?? ""}` : "BENCH"}
          </T>
        </View>
        <T
          s={23}
          c={c.sub}
          style={{ textAlign: "center", maxWidth: px(640), marginTop: px(26) }}
        >
          {!final
            ? `Your captain can still change the team sheet until ${fClock(data.dueAt)}.`
            : starting
              ? "Only players who start or come on get the match on their record and rating."
              : "If the referee brings you on, the match counts on your record and rating."}
        </T>
      </View>
      <Solid
        title="See both team sheets"
        onPress={seeBoth}
        style={{ marginTop: px(36) }}
      />
    </Screen>
  );
}
