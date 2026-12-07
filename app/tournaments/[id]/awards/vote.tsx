import React, { useEffect, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  Avatar,
  Banner,
  ButtonPair,
  Note,
  Outline,
  Row,
  Screen,
  Section,
  Solid,
  T,
} from "@/components/tournaments/ui";
import { demoShortlist } from "@/constants/tournamentSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { formatClock } from "@/utils/vote";

// T15 · Vote for awards
export default function VoteAwards() {
  const c = useTournamentColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [list] = useState(demoShortlist);
  const [votes, setVotes] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      list.awards.filter((a) => a.myVote).map((a) => [a.key, a.myVote!]),
    ),
  );
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      list.awards.findIndex((a) => !a.myVote),
    ),
  );
  const award = list.awards[index];
  const voted = votes[award.key];
  const [picked, setPicked] = useState<string | null>(
    award.candidates[0]?.userId ?? null,
  );
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const open = (i: number) => {
    setIndex(i);
    setPicked(null);
  };
  const next = (done: Record<string, string>) => {
    const after = list.awards.findIndex((a, i) => i > index && !done[a.key]);
    if (after >= 0) open(after);
    else router.replace(`/tournaments/${id}/awards`);
  };
  const vote = () => {
    if (!picked) return;
    const done = { ...votes, [award.key]: picked };
    setVotes(done);
    next(done);
  };

  const choice = voted ?? picked;
  const chosen = award.candidates.find((x) => x.userId === choice);

  return (
    <Screen
      title="Tournament Awards"
      lines={["Lekki Super Cup", "Final played · Sat, Nov 21"]}
      bookmark
    >
      <View style={{ marginTop: px(36), marginHorizontal: px(-6) }}>
        <Banner
          title={`${Object.keys(votes).length} of ${list.awards.length} awards voted`}
          text="One vote per award · not yourself"
          right={
            <View style={{ alignItems: "flex-end" }}>
              <T s={36} w="700" style={{ fontVariant: ["tabular-nums"] }}>
                {formatClock(new Date(list.closesAt).getTime() - now)}
              </T>
              <T s={24} c={c.sub}>
                left to vote
              </T>
            </View>
          }
        />
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: px(15),
          marginTop: px(30),
        }}
      >
        {list.awards.map((a, i) => {
          const on = i === index;
          const done = !!votes[a.key];
          return (
            <TouchableOpacity
              key={a.key}
              onPress={() => open(i)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(8),
                height: px(60),
                borderRadius: px(30),
                paddingHorizontal: px(24),
                backgroundColor: on ? c.block : done ? c.mintTag : c.seg,
              }}
            >
              {done && (
                <Feather
                  name="check"
                  size={px(26)}
                  color={on ? c.g : c.gDeep}
                />
              )}
              <T
                s={25}
                w={on ? "600" : "500"}
                c={on ? c.g : done ? c.gDeep : c.sub}
              >
                {a.label}
              </T>
            </TouchableOpacity>
          );
        })}
      </View>

      <Section title={`${award.label} · shortlist`} top={44} />
      {award.candidates.map((x) => {
        const on = x.userId === choice;
        return (
          <TouchableOpacity
            key={x.userId}
            disabled={!!voted}
            onPress={() => setPicked(x.userId)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
          >
            <Row
              style={[
                { minHeight: px(141), marginBottom: px(21) },
                on && {
                  borderWidth: px(3),
                  borderColor: c.g,
                  borderBottomColor: c.g,
                  borderRadius: px(16),
                  marginHorizontal: px(-3),
                },
              ]}
            >
              <Avatar name={x.name} size={78} />
              <View style={{ flex: 1, marginLeft: px(27) }}>
                <T s={31} w="600">
                  {x.name}
                </T>
                <T s={25} c={c.sub}>
                  {x.detail}
                </T>
              </View>
              {on && <Feather name="check" size={px(44)} color={c.gDeep} />}
            </Row>
          </TouchableOpacity>
        );
      })}
      <Note top={0}>
        The shortlist is the top 3 by tournament stats in each position. Votes
        pick the winner.
      </Note>
      <ButtonPair
        top={30}
        left={<Outline title="Skip" onPress={() => next(votes)} />}
        right={
          <Solid
            title={
              voted
                ? "Voted"
                : chosen
                  ? `Vote ${chosen.name.split(" ")[0]}`
                  : "Vote"
            }
            disabled={!chosen || !!voted}
            onPress={vote}
          />
        }
      />
    </Screen>
  );
}
