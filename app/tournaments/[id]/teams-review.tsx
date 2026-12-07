import React, { useState } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Banner,
  ButtonPair,
  Note,
  Outline,
  Pent,
  Radio,
  Row,
  Screen,
  Sheet,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import { TournamentTeam } from "@/components/typings/tournament";
import { demoTeams } from "@/constants/tournamentSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";

type Picks = Record<string, string>;

// T09 · Teams ready (organiser)
export default function TeamsReview() {
  const c = useTournamentColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [teams, setTeams] = useState<TournamentTeam[]>(() =>
    demoTeams("demo-ready"),
  );
  const [swapping, setSwapping] = useState(false);
  // One chosen player per team, at most two teams.
  const [picks, setPicks] = useState<Picks>({});
  const balanced = teams.filter((x) => x.source === "BALANCED");
  const ids = Object.keys(picks);

  const pick = (teamId: string, playerId: string) =>
    setPicks((p) => {
      const { [teamId]: current, ...rest } = p;
      if (current === playerId) return rest;
      if (!current && Object.keys(rest).length === 2) return p;
      return { ...rest, [teamId]: playerId };
    });
  const closeSwap = () => {
    setSwapping(false);
    setPicks({});
  };
  const swap = () => {
    const [a, b] = ids;
    const find = (teamId: string) =>
      teams
        .find((x) => x._id === teamId)!
        .players.find((p) => p._id === picks[teamId])!;
    const [pa, pb] = [find(a), find(b)];
    setTeams((all) =>
      all.map((x) => ({
        ...x,
        players: x.players.map((p) =>
          x._id === a && p._id === pa._id
            ? pb
            : x._id === b && p._id === pb._id
              ? pa
              : p,
        ),
      })),
    );
    closeSwap();
  };

  return (
    <Screen
      title="Lekki Super Cup"
      lines={["Organiser view", "Entries closed · Thu, Nov 19"]}
      bookmark
      banner={
        <Banner
          title="Teams are ready"
          text="5 registered teams + 21 solo players balanced into 3 teams"
        />
      }
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: px(48),
          marginBottom: px(22),
        }}
      >
        <T s={31} w="600">
          {teams.length} teams · seeded by average rating
        </T>
        <T s={24} c={c.sub}>
          Avg
        </T>
      </View>
      {teams.map((x) => (
        <TouchableOpacity
          key={x._id}
          activeOpacity={0.8}
          onLongPress={
            x.source === "BALANCED" ? () => setSwapping(true) : undefined
          }
        >
          <Row
            style={{
              minHeight: px(93),
              marginBottom: px(12),
              paddingHorizontal: px(24),
            }}
          >
            <T s={24} c={c.sub} style={{ width: px(54) }}>
              {x.seed}
            </T>
            <Pent name={x.name} size={54} />
            <T s={29} numberOfLines={1} style={{ flex: 1, marginLeft: px(27) }}>
              {x.name}
            </T>
            <Tag text={x.source} dark={x.source === "BALANCED"} />
            <T s={28} w="600" style={{ width: px(96), textAlign: "right" }}>
              {x.avgRating?.toFixed(1)}
            </T>
          </Row>
        </TouchableOpacity>
      ))}
      <Note top={4}>
        Balanced teams: rating spread 5.8–5.9 · each has a GK or DF
      </Note>
      <ButtonPair
        top={30}
        left={
          <Outline title="Swap players" onPress={() => setSwapping(true)} />
        }
        right={
          <Solid
            title="Confirm teams"
            onPress={() => router.push(`/tournaments/${id}/referees`)}
          />
        }
      />

      <Sheet visible={swapping} title="Swap players" onClose={closeSwap}>
        <T s={26} c={c.sub}>
          Pick one player from two different teams.
        </T>
        <ScrollView style={{ maxHeight: px(900), marginVertical: px(20) }}>
          {balanced.map((x) => (
            <View key={x._id}>
              <T s={29} w="600" style={{ marginVertical: px(16) }}>
                {x.name}
              </T>
              {x.players.map((p) => (
                <TouchableOpacity
                  key={p._id}
                  onPress={() => pick(x._id, p._id)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: px(20),
                    paddingVertical: px(14),
                  }}
                >
                  <Radio on={picks[x._id] === p._id} size={44} />
                  <T s={28} style={{ flex: 1 }}>
                    {p.name}
                  </T>
                  <T s={24} c={c.sub}>
                    {p.position}
                  </T>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </ScrollView>
        <Solid title="Swap" disabled={ids.length !== 2} onPress={swap} />
      </Sheet>
    </Screen>
  );
}
