import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import dayjs from "dayjs";
import { router, useLocalSearchParams } from "expo-router";
import {
  KV,
  Note,
  Outline,
  Pent,
  Screen,
  T,
  Tabs,
  Tag,
} from "@/components/tournaments/ui";
import { fClock, firstName } from "@/components/tournaments/Lineup";
import {
  fetchMatchLineups,
  fetchTournamentMatch,
} from "@/api/tournamentsThunk";
import { LineupSide, TeamSide } from "@/components/typings/tournament";
import useTournamentStream from "@/hooks/useTournamentStream";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { personName } from "@/utils/tournament";

type Tab = "Details" | "Team sheets" | "Live";
const SIDES: TeamSide[] = ["teamOne", "teamTwo"];

const possessive = (name: string) =>
  name.endsWith("s") ? `${name}'` : `${name}'s`;

// LU04 · Both team sheets on the match page, each as soon as it's in;
// "Final" once locked (at the deadline, or an early kick-off).
export default function MatchLineups() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id, matchId } = useLocalSearchParams<{
    id: string;
    matchId: string;
  }>();
  const data = useAppSelector((s) => s.tournaments.lineups[matchId]);
  const fixture = useAppSelector((s) => s.tournaments.matches[matchId]);
  const { loadingLineups, errorLineups } = useAppSelector((s) => s.tournaments);
  const [tab, setTab] = useState<Tab>("Team sheets");

  useEffect(() => {
    dispatch(fetchMatchLineups({ id, matchId }));
    dispatch(fetchTournamentMatch(matchId));
  }, [dispatch, id, matchId]);

  useTournamentStream(id, true, (event) => {
    if (event === "lineup.updated" || event === "lineups.locked")
      dispatch(fetchMatchLineups({ id, matchId }));
    if (event === "match.updated" || event === "schedule.shifted") {
      dispatch(fetchTournamentMatch(matchId));
      dispatch(fetchMatchLineups({ id, matchId }));
    }
  });

  if (!data)
    return (
      <Screen title="Team sheets">
        {loadingLineups || !errorLineups ? (
          <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
        ) : (
          <Note top={60}>{errorLineups}</Note>
        )}
      </Screen>
    );

  const sideName = (side: TeamSide) =>
    data[side]?.name ?? fixture?.[side]?.name ?? "To be decided";
  const final = SIDES.every((s) => data[s]?.status === "FINAL");
  const status = fixture?.status ?? "SCHEDULED";

  return (
    <Screen title={data.label.split(" · ")[0]}>
      <T s={24} c={c.sub} style={{ textAlign: "center" }}>
        {[
          dayjs(data.slotStart).format("ddd D MMM"),
          fClock(data.slotStart),
          fixture?.pitch.name,
        ]
          .filter(Boolean)
          .join(" · ")}
      </T>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: px(60),
          marginTop: px(26),
        }}
      >
        {SIDES.map((side, i) => (
          <React.Fragment key={side}>
            {i === 1 && (
              <T s={36} w="700">
                vs
              </T>
            )}
            <View style={{ alignItems: "center", gap: px(10), width: px(200) }}>
              <Pent name={sideName(side)} size={84} />
              <T s={23} w="600" numberOfLines={1}>
                {sideName(side)}
              </T>
            </View>
          </React.Fragment>
        ))}
      </View>

      <Tabs
        tabs={["Details", "Team sheets", "Live"] as Tab[]}
        value={tab}
        onChange={setTab}
      />

      {tab === "Details" && (
        <View style={{ marginTop: px(20) }}>
          <KV label="Kick-off" value={fClock(data.slotStart)} />
          {!!fixture && <KV label="Pitch" value={fixture.pitch.name} />}
          <KV label="Team sheets due" value={fClock(data.dueAt)} />
          {!!fixture?.referee && (
            <KV
              label="Referee"
              value={
                fixture.referee.user
                  ? personName(fixture.referee.user)
                  : (fixture.referee.guestName ?? "Referee")
              }
            />
          )}
        </View>
      )}
      {tab === "Live" && (
        <>
          {status === "SCHEDULED" ? (
            <Note top={30}>The score shows here once the match kicks off.</Note>
          ) : (
            <View style={{ alignItems: "center", marginTop: px(40) }}>
              <T s={64} w="700">
                {`${fixture?.score.teamOne ?? 0} – ${fixture?.score.teamTwo ?? 0}`}
              </T>
              <T s={23} c={status === "LIVE" ? c.red : c.sub}>
                {status === "LIVE" ? "Live" : "Full time"}
              </T>
            </View>
          )}
          <Outline
            title="Open the match"
            onPress={() =>
              router.push({
                pathname: "/tournaments/[id]/match/[matchId]",
                params: { id, matchId },
              })
            }
            style={{ marginTop: px(36) }}
          />
        </>
      )}
      {tab === "Team sheets" && (
        <>
          {final && (
            <View style={{ alignSelf: "flex-start", marginTop: px(24) }}>
              <Tag text="FINAL" />
            </View>
          )}
          <View
            style={{ flexDirection: "row", gap: px(24), marginTop: px(24) }}
          >
            {SIDES.map((side) => (
              <SheetColumn
                key={side}
                name={sideName(side)}
                sheet={data[side]}
              />
            ))}
          </View>
          <Note top={26}>
            {final
              ? "These are the final team sheets. Only players who start or come on get the match on their record."
              : `Each team sheet shows here as soon as it's in, and both teams get a notification. Final at ${fClock(data.dueAt)}.`}
          </Note>
        </>
      )}
    </Screen>
  );
}

function SheetColumn({
  name,
  sheet,
}: {
  name: string;
  /** null: the team isn't known yet. */
  sheet: LineupSide | null;
}) {
  const c = useTournamentColors();
  const starters = sheet?.starters;
  const subs = sheet?.subs ?? [];
  return (
    <View style={{ flex: 1 }}>
      <T s={24} w="600" numberOfLines={1} style={{ marginBottom: px(14) }}>
        {name}
      </T>
      {!sheet ? (
        <T s={23} c={c.sub}>
          Team not decided yet
        </T>
      ) : !starters ? (
        <T s={23} c={c.sub}>
          {`Waiting for ${possessive(name)} team sheet`}
        </T>
      ) : (
        <>
          {starters.map((p) => (
            <View
              key={p._id}
              style={{
                backgroundColor: c.row,
                borderBottomWidth: px(3),
                borderBottomColor: c.rowLine,
                paddingHorizontal: px(18),
                paddingVertical: px(16),
                marginBottom: px(8),
              }}
            >
              <T s={23} numberOfLines={1}>
                {p.position
                  ? `${firstName(personName(p))} · ${p.position}`
                  : firstName(personName(p))}
              </T>
            </View>
          ))}
          <T
            s={19}
            w="700"
            c={c.sub}
            style={{ marginTop: px(14), letterSpacing: px(1) }}
          >
            BENCH
          </T>
          <T s={23}>
            {subs.length
              ? subs.map((p) => firstName(personName(p))).join(", ")
              : "No subs"}
          </T>
          {sheet.source && sheet.source !== "CAPTAIN" && (
            <T s={20} c={c.sub} style={{ marginTop: px(10) }}>
              Filled in: no sheet was sent in time
            </T>
          )}
        </>
      )}
    </View>
  );
}
