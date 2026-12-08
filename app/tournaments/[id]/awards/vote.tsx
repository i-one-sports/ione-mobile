import React, { useEffect, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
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
import {
  fetchTournamentAwards,
  voteTournamentAward,
} from "@/api/tournamentsThunk";
import { AwardBallot } from "@/components/typings/tournament";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { formatClock } from "@/utils/vote";
import { fDay, personName, showError } from "@/utils/tournament";

const NO_BALLOTS: AwardBallot[] = [];

// T15 · Vote for awards
export default function VoteAwards() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const list = useAppSelector((s) => s.tournaments.awards[id]);
  const { loadingAction, errorAwards } = useAppSelector((s) => s.tournaments);
  const me = useAppSelector((s) => s.auth.user?._id);
  const ballots = list?.awards ?? NO_BALLOTS;
  const [index, setIndex] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    dispatch(fetchTournamentAwards(id));
  }, [dispatch, id]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  // Start on the first award still to vote in.
  useEffect(() => {
    if (index === null && ballots.length)
      setIndex(
        Math.max(
          0,
          ballots.findIndex((a) => a.canVote),
        ),
      );
  }, [ballots, index]);

  if (!list || index === null || !ballots[index])
    return (
      <Screen title="Tournament Awards">
        <View style={{ alignItems: "center", paddingVertical: px(120) }}>
          {errorAwards ? (
            <T s={28} c={c.sub}>
              {errorAwards}
            </T>
          ) : (
            <ActivityIndicator color={c.g} />
          )}
        </View>
      </Screen>
    );

  const award = ballots[index];
  const voted = award.myVote;
  const done = ballots.filter((a) => a.myVote).length;

  const open = (i: number) => {
    setIndex(i);
    setPicked(null);
  };
  const next = (fresh = ballots) => {
    const after = fresh.findIndex((a, i) => i > index && a.canVote);
    if (after >= 0) open(after);
    else router.replace(`/tournaments/${id}/awards`);
  };
  const vote = () => {
    if (!picked) return;
    dispatch(voteTournamentAward({ id, award: award.award, nomineeId: picked }))
      .unwrap()
      .then((view) => next(view.awards))
      .catch((e) => showError(e, "Couldn't save your vote"));
  };

  const choice = voted ?? picked;
  const chosen = award.shortlist.find((x) => x.user._id === choice);

  return (
    <Screen
      title="Tournament Awards"
      lines={[t?.name ?? "", `Final played · ${fDay(t?.endsAt)}`]}
      bookmark
    >
      <View style={{ marginTop: px(36), marginHorizontal: px(-6) }}>
        <Banner
          title={`${done} of ${ballots.length} awards voted`}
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
        {ballots.map((a, i) => {
          const on = i === index;
          const done = !!a.myVote;
          return (
            <TouchableOpacity
              key={a.award}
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
                {a.name}
              </T>
            </TouchableOpacity>
          );
        })}
      </View>

      <Section title={`${award.name} · shortlist`} top={44} />
      {award.shortlist.map((x) => {
        const on = x.user._id === choice;
        const self = x.user._id === me;
        return (
          <TouchableOpacity
            key={x.user._id}
            disabled={!!voted || !award.canVote || self}
            onPress={() => setPicked(x.user._id)}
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
              <Avatar name={personName(x.user)} size={78} />
              <View style={{ flex: 1, marginLeft: px(27) }}>
                <T s={31} w="600">
                  {personName(x.user)}
                  {self ? " (you)" : ""}
                </T>
                <T s={25} c={c.sub}>
                  {[
                    x.team,
                    `${x.goals} G · ${x.assists} A`,
                    award.award === "BEST_GK" || award.award === "BEST_DF"
                      ? `${x.cleanSheets} clean sheets`
                      : `${x.matches} played`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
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
        left={<Outline title="Skip" onPress={() => next()} />}
        right={
          <Solid
            title={
              voted
                ? "Voted"
                : chosen
                  ? `Vote ${personName(chosen.user).split(" ")[0]}`
                  : "Vote"
            }
            disabled={!chosen || !!voted || !award.canVote || loadingAction}
            onPress={vote}
          />
        }
      />
    </Screen>
  );
}
