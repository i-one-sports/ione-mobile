import React, { useEffect } from "react";
import { ActivityIndicator, ScrollView, Share, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useIsFocused } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ButtonPair,
  Pent,
  Outline,
  Solid,
  T,
  TrophyIcon,
} from "@/components/tournaments/ui";
import {
  fetchFixtures,
  fetchTournament,
  fetchTournamentAwards,
} from "@/api/tournamentsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px } from "@/constants/tournamentTheme";
import { naira, personName } from "@/utils/tournament";

const G = "#00FF94";
const CARD = "#111";
const MUTED = "#999";

// T14 · Champions & prize (dark in both themes)
export default function Champions() {
  const { top, bottom } = useSafeAreaInsets();
  const focused = useIsFocused();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const fixtures = useAppSelector((s) => s.tournaments.fixtures[id]);
  const teams = useAppSelector((s) => s.tournaments.teams[id]) ?? [];
  const awards = useAppSelector((s) => s.tournaments.awards[id]);

  useEffect(() => {
    dispatch(fetchTournament(id));
    dispatch(fetchFixtures(id));
    dispatch(fetchTournamentAwards(id));
  }, [dispatch, id]);

  const all = fixtures?.fixtures ?? t?.fixtures ?? [];
  const finalMatch = all.find((f) => f.stage === "FINAL");
  // A league has no final: the awards view (or the table) names the winner.
  const winnerSide =
    finalMatch?.winner && finalMatch.teamOne?._id === finalMatch.winner
      ? "teamOne"
      : "teamTwo";
  const loserSide = winnerSide === "teamOne" ? "teamTwo" : "teamOne";
  const teamName =
    awards?.champion?.name ??
    (finalMatch?.winner ? finalMatch[winnerSide]?.name : null) ??
    t?.standings?.[0]?.rows[0]?.name;
  const runnerUp =
    awards?.runnerUp?.name ??
    (finalMatch?.winner ? finalMatch[loserSide]?.name : null);

  if (!t || !teamName)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#000",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator color={G} />
      </View>
    );

  const score = finalMatch
    ? `${finalMatch.score[winnerSide]}–${finalMatch.score[loserSide]}`
    : "";
  const final = runnerUp ? `${teamName} ${score} ${runnerUp}` : "";
  const championTeam = teams.find((x) => x.name === teamName);
  const first = t.prize.places.find((p) => p.place === 1);
  const second = t.prize.places.find((p) => p.place === 2);
  const boot = awards?.goldenBoot?.user;
  const stats = [
    [String(championTeam?.players ?? "–"), "Players get the trophy"],
    [boot ? personName(boot).split(" ")[0] : "–", "Golden Boot"],
    [second ? naira(second.amount) : "–", "Runners-up prize"],
  ];
  const votingOpen = awards?.status === "OPEN";

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      {focused && <StatusBar style="light" />}
      <ScrollView
        contentContainerStyle={{
          alignItems: "center",
          paddingTop: top + px(80),
          paddingBottom: bottom + px(40),
          paddingHorizontal: px(54),
        }}
      >
        <View
          style={{
            borderWidth: px(3),
            borderColor: G,
            borderRadius: 99,
            paddingHorizontal: px(33),
            paddingVertical: px(12),
          }}
        >
          <T s={25} w="600" c={G} style={{ letterSpacing: px(3) }}>
            {t.name.toUpperCase()} · FINAL
          </T>
        </View>
        <View
          style={{
            width: px(300),
            height: px(300),
            borderRadius: px(150),
            borderWidth: px(6),
            borderColor: G,
            backgroundColor: "#0D3B26",
            alignItems: "center",
            justifyContent: "center",
            marginTop: px(48),
            marginBottom: px(40),
          }}
        >
          <TrophyIcon size={142} color={G} />
        </View>
        <T s={51} w="600" c="#fff" adjustsFontSizeToFit numberOfLines={1}>
          {teamName} are champions
        </T>
        {!!final && (
          <T s={29} c={MUTED} style={{ marginTop: px(14) }}>
            {finalMatch ? "Final" : "Runners-up"} · {final}
          </T>
        )}

        <View
          style={{
            alignSelf: "stretch",
            backgroundColor: CARD,
            borderRadius: px(36),
            padding: px(36),
            marginTop: px(48),
            gap: px(24),
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <T s={27} c={MUTED}>
              {"Champions' prize"}
            </T>
            <T s={48} w="600" c={G}>
              {first ? naira(first.amount) : (t.prize.description ?? "Trophy")}
            </T>
          </View>
          <View
            style={{ flexDirection: "row", alignItems: "center", gap: px(24) }}
          >
            <Pent name={teamName} size={72} />
            <T s={29} c="#fff">
              {teamName} · Champions
            </T>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            gap: px(24),
            marginTop: px(30),
            alignSelf: "stretch",
          }}
        >
          {stats.map(([value, label]) => (
            <View
              key={label}
              style={{
                flex: 1,
                backgroundColor: CARD,
                borderRadius: px(30),
                minHeight: px(165),
                paddingVertical: px(22),
                paddingHorizontal: px(12),
                alignItems: "center",
                gap: px(8),
              }}
            >
              <T s={36} w="600" c="#fff" numberOfLines={1} adjustsFontSizeToFit>
                {value}
              </T>
              <T
                s={23}
                c={MUTED}
                style={{ textAlign: "center", lineHeight: px(27) }}
              >
                {label}
              </T>
            </View>
          ))}
        </View>
        <T s={25} c={MUTED} style={{ textAlign: "center", marginTop: px(28) }}>
          {votingOpen
            ? "Award voting is open for 24 hours. Every match here counts toward players' ratings."
            : "Every match here counts toward players' ratings."}
        </T>
        <View style={{ alignSelf: "stretch" }}>
          <ButtonPair
            left={
              <Outline
                title="Share"
                color={G}
                onPress={() =>
                  Share.share({
                    message: `${teamName} are ${t.name} champions!${final ? ` ${final}` : ""}`,
                  }).catch(() => {})
                }
              />
            }
            right={
              <Solid
                title={
                  votingOpen && awards?.isVoter
                    ? "Vote for awards"
                    : "See awards"
                }
                onPress={() =>
                  router.push(
                    votingOpen && awards?.isVoter
                      ? `/tournaments/${id}/awards/vote`
                      : `/tournaments/${id}/awards`,
                  )
                }
              />
            }
          />
        </View>
      </ScrollView>
    </View>
  );
}
