import React from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Avatar, Screen, Solid, T } from "@/components/tournaments/ui";
import { fClock, PushCard } from "@/components/tournaments/Lineup";
import { lineupSample as S } from "@/constants/lineupSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { positionName } from "@/utils/team";

// LU05 · At the deadline each player is told whether they start or are on
// the bench. Sample data. ?push=1 shows the notifications above it,
// ?bench=1 the bench version.
export default function Starting() {
  const c = useTournamentColors();
  const { id, matchId, push, bench } = useLocalSearchParams<{
    id: string;
    matchId: string;
    push?: string;
    bench?: string;
  }>();
  const { match, home, away, playersPerSide } = S;
  const me = home.squad.find((p) => p._id === S.me)!;
  const starting = bench !== "1";

  return (
    <Screen title={match.label}>
      {push === "1" && (
        <View style={{ gap: px(14), marginBottom: px(40) }}>
          <PushCard
            title={
              starting
                ? `You're starting vs ${away.name} ⚽`
                : `You're on the bench vs ${away.name}`
            }
            text={`Kick-off ${fClock(match.kickOff)} · ${match.pitch}`}
            time={fClock(match.lineupDueAt)}
          />
          <PushCard
            grey
            title={`${away.name}' team sheet is in`}
            text={`See who you're up against · ${fClock(match.kickOff)}`}
          />
        </View>
      )}

      <View style={{ alignItems: "center", marginTop: px(20) }}>
        <Avatar name={me.name} size={130} />
        <T s={40} w="700" style={{ marginTop: px(30) }}>
          {starting ? "You're starting" : "You're on the bench"}
        </T>
        <T s={24} c={c.sub}>
          {`${home.name} v ${away.name} · ${positionName(me.position)}`}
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
            {starting ? `STARTING ${playersPerSide}` : "BENCH"}
          </T>
        </View>
        <T
          s={23}
          c={c.sub}
          style={{ textAlign: "center", maxWidth: px(640), marginTop: px(26) }}
        >
          {starting
            ? "Only players who start or come on get the match on their record and rating."
            : "If the referee brings you on, the match counts on your record and rating."}
        </T>
      </View>
      <Solid
        title="See both team sheets"
        onPress={() =>
          router.push({
            pathname: "/tournaments/[id]/match/[matchId]/lineups",
            params: {
              id: id ?? S.tournament._id,
              matchId: matchId ?? match._id,
            },
          })
        }
        style={{ marginTop: px(36) }}
      />
    </Screen>
  );
}
