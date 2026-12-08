import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Avatar,
  Pent,
  Row,
  Screen,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import { fetchTournamentAwards } from "@/api/tournamentsThunk";
import { AwardMethod } from "@/components/typings/tournament";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { fCountdown, personName } from "@/utils/tournament";

const HOW: Record<AwardMethod, string> = {
  AUTO: "WINNER",
  STATS: "BY STATS",
  VOTE: "VOTED",
  NOT_AWARDED: "NOT AWARDED",
};

// T16 · Tournament awards
export default function Awards() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const a = useAppSelector((s) => s.tournaments.awards[id]);
  const { loadingAwards, errorAwards } = useAppSelector((s) => s.tournaments);

  useEffect(() => {
    dispatch(fetchTournamentAwards(id));
  }, [dispatch, id]);

  if (!a)
    return (
      <Screen title="Tournament Awards" lines={t ? [t.name] : undefined}>
        <View style={{ alignItems: "center", paddingVertical: px(120) }}>
          {loadingAwards ? (
            <ActivityIndicator color={c.g} />
          ) : (
            <T s={28} c={c.sub} style={{ textAlign: "center" }}>
              {errorAwards ?? "Awards open once every result is in."}
            </T>
          )}
        </View>
      </Screen>
    );

  const open = a.status === "OPEN";
  const voters = Math.max(0, ...a.awards.map((b) => b.votesCast));
  const rows = [
    ...(a.champion?.name
      ? [
          {
            key: "champ",
            label: "Champions",
            name: a.champion.name,
            detail: "Every player gets the trophy",
            how: "WINNER",
            team: true,
          },
        ]
      : []),
    ...(a.runnerUp?.name
      ? [
          {
            key: "runner",
            label: "Runners-up",
            name: a.runnerUp.name,
            detail: "Every player gets the medal",
            how: "WINNER",
            team: true,
          },
        ]
      : []),
    ...(a.goldenBoot
      ? [
          {
            key: "boot",
            label: "Golden Boot",
            name: personName(a.goldenBoot.user),
            detail: "Most goals",
            how: "BY STATS",
            team: false,
          },
        ]
      : []),
    ...a.awards.map((b) => {
      const winner = b.result?.winner;
      const top = b.shortlist.find((n) => n.user._id === winner?._id);
      return {
        key: b.award,
        label: b.name,
        name: winner
          ? personName(winner)
          : open
            ? "Voting open"
            : "Not awarded",
        detail: top
          ? `${top.team ?? ""}${top.team ? " · " : ""}${top.goals} goals · ${top.assists} assists`
          : b.result
            ? `${b.result.votesCast} votes`
            : `${b.votesCast} ${b.votesCast === 1 ? "vote" : "votes"} so far`,
        how: b.result ? HOW[b.result.method] : "OPEN",
        team: false,
      };
    }),
  ];

  return (
    <Screen
      title="Tournament Awards"
      lines={[
        t?.name ?? "",
        open
          ? `Voting closes in ${fCountdown(new Date(a.closesAt).getTime() - Date.now())}`
          : `Voting closed · up to ${voters} of ${a.eligibleCount} voted`,
      ]}
      bookmark
    >
      <View style={{ marginTop: px(14) }}>
        {rows.map((w) => (
          <Row key={w.key} style={{ minHeight: px(158) }}>
            {w.team ? (
              <Pent name={w.name} size={78} />
            ) : (
              <Avatar name={w.name} size={78} />
            )}
            <View style={{ flex: 1, marginLeft: px(27) }}>
              <T s={23} w="600" c={c.gDeep} style={{ letterSpacing: px(1) }}>
                {w.label.toUpperCase()}
              </T>
              <T s={31} w="600">
                {w.name}
              </T>
              <T s={24} c={c.sub}>
                {w.detail}
              </T>
            </View>
            <Tag
              text={w.how}
              dark={w.how === "VOTED" || w.how === "BY STATS"}
            />
          </Row>
        ))}
      </View>
      {open && a.isVoter && a.awards.some((b) => b.canVote) && (
        <Solid
          title="Vote for awards"
          onPress={() => router.push(`/tournaments/${id}/awards/vote`)}
          style={{ marginBottom: px(30) }}
        />
      )}
      <View
        style={{
          borderWidth: px(3),
          borderColor: c.line,
          borderRadius: px(26),
          paddingHorizontal: px(30),
          paddingVertical: px(24),
        }}
      >
        <T s={25} c={c.sub} style={{ lineHeight: px(36) }}>
          {`Awards go on each player's profile. Under ${Math.round(a.minTurnout * 100)}% turnout, the stats leader wins instead of the vote.`}
        </T>
      </View>
    </Screen>
  );
}
