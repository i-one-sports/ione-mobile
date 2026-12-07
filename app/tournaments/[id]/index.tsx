import React, { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import FixtureList, { Bracket } from "@/components/tournaments/Fixtures";
import Standings from "@/components/tournaments/Standings";
import {
  Banner,
  ButtonPair,
  Outline,
  Pent,
  Row,
  Screen,
  Solid,
  T,
  Tabs,
  TrophyIcon,
} from "@/components/tournaments/ui";
import { Tournament } from "@/components/typings/tournament";
import {
  demoFixtures,
  demoStandings,
  demoTeams,
  demoList,
  demoTournament,
} from "@/constants/tournamentSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  fCountdown,
  fDay,
  feeLabel,
  formatLabel,
  fWindowLong,
  naira,
  prizeText,
} from "@/utils/tournament";

type Tab = "Teams" | "Fixtures" | "Table" | "Bracket" | "Rewards";

const tabsOf = (t: Tournament): Tab[] => {
  if (t.status === "OPEN") return ["Teams", "Fixtures", "Rewards"];
  if (t.format === "GROUPS_KNOCKOUT") return ["Fixtures", "Table", "Bracket"];
  if (t.format === "LEAGUE") return ["Teams", "Fixtures", "Table", "Rewards"];
  return ["Teams", "Fixtures", "Bracket", "Rewards"];
};

// T06 · Tournament details, with T12 (Fixtures) and T13 (Table) as tabs
export default function TournamentDetails() {
  const c = useTournamentColors();
  const params = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const t =
    demoList().find((x) => x._id === params.id && x._id === "demo-league") ??
    demoTournament(params.id);
  const tabs = tabsOf(t);
  const [tab, setTab] = useState<Tab>(
    params.tab && tabs.includes(params.tab) ? params.tab : tabs[0],
  );
  const open = t.status === "OPEN";

  const lines = open
    ? [
        t.pitches.map((p) => p.name).join(" + "),
        `${fDay(t.startAt)} · ${fWindowLong(t.startAt, t.endAt)}`,
      ]
    : [
        `${t.format === "GROUPS_KNOCKOUT" ? "Groups + Knockout" : formatLabel[t.format]} · ${t.pitches.length} ${t.pitches.length === 1 ? "pitch" : "pitches"}`,
        fDay(t.startAt),
      ];

  const left = new Date(t.entriesCloseAt).getTime() - Date.now();
  const facts = [
    ["Format", `${formatLabel[t.format]} · ${t.teamCount} teams`],
    ["Teams", `${t.playersPerTeam}-a-side · squad of ${t.squadSize}`],
    ["Entry", feeLabel(t, " per ")],
    ["Prize money", prizeText(t)],
  ];

  return (
    <Screen
      title={t.name}
      lines={lines}
      bookmark
      banner={
        open && (
          <Banner
            title={`Entries open · closes ${left > 0 ? `in ${fCountdown(left)}` : fDay(t.entriesCloseAt)}`}
            text={`${t.registeredTeams} of ${t.teamCount} teams · ${t.soloWaiting} solo players waiting`}
          />
        )
      }
    >
      {open && (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "space-between",
            rowGap: px(21),
            marginTop: px(38),
          }}
        >
          {facts.map(([label, value]) => (
            <View
              key={label}
              style={{
                width: "48.7%",
                backgroundColor: c.row,
                borderRadius: px(26),
                paddingHorizontal: px(26),
                paddingVertical: px(20),
                gap: px(4),
              }}
            >
              <T s={24} c={c.sub}>
                {label}
              </T>
              <T s={29} w="600" numberOfLines={1} adjustsFontSizeToFit>
                {value}
              </T>
            </View>
          ))}
        </View>
      )}

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === "Teams" && <Teams t={t} />}
      {tab === "Fixtures" &&
        (open ? (
          <Empty text="Fixtures come out once entries close and teams are confirmed." />
        ) : (
          <FixtureList
            fixtures={demoFixtures}
            note="40-min slots · finishes 4:40 PM · draws go to penalties"
          />
        ))}
      {tab === "Table" && (
        <Standings
          groups={demoStandings}
          note="Win 3 · Draw 1 · Loss 0. Level on points → goal difference → goals scored → head-to-head. Top 2 in each group go to the semi-finals."
        />
      )}
      {tab === "Bracket" && <Bracket fixtures={demoFixtures} />}
      {tab === "Rewards" && (
        <View style={{ marginTop: px(30) }}>
          {t.prizes.map((p) => (
            <Row key={p.place} style={{ minHeight: px(87) }}>
              <TrophyIcon size={42} color={p.place === 1 ? c.gDeep : c.sub} />
              <T s={30} style={{ flex: 1, marginLeft: px(28) }}>
                {p.place === 1 ? "Champions" : "Runners-up"}
              </T>
              <T s={29} w="600">
                {naira(p.amount)}
              </T>
            </Row>
          ))}
          {t.status === "COMPLETED" && (
            <Solid
              title="See awards"
              onPress={() => router.push(`/tournaments/${t._id}/awards`)}
              style={{ marginTop: px(24) }}
            />
          )}
        </View>
      )}

      {open && (
        <ButtonPair
          top={34}
          left={
            <Outline
              title="Join solo"
              onPress={() => router.push(`/tournaments/${t._id}/join-solo`)}
            />
          }
          right={
            <Solid
              title="Register team"
              onPress={() => router.push(`/tournaments/${t._id}/register-team`)}
            />
          }
        />
      )}
    </Screen>
  );
}

const Empty = ({ text }: { text: string }) => {
  const { sub } = useTournamentColors();
  return (
    <T s={26} c={sub} style={{ textAlign: "center", paddingVertical: px(80) }}>
      {text}
    </T>
  );
};

function Teams({ t }: { t: Tournament }) {
  const c = useTournamentColors();
  const teams = demoTeams(t._id).slice(0, t.registeredTeams);
  const shown = t.status === "OPEN" ? teams.slice(0, 3) : teams;
  const more = teams.length - shown.length;
  const slots = t.teamCount - t.registeredTeams;
  return (
    <View>
      {shown.map((team) => (
        <Row key={team._id}>
          <Pent name={team.name} />
          <View style={{ marginLeft: px(30) }}>
            <T s={30} w="600">
              {team.name}
            </T>
            <T s={24} c={c.sub}>
              Registered · {team.paidCount}/{team.squadSize} paid
            </T>
          </View>
        </Row>
      ))}
      {more > 0 && (
        <T s={25} c={c.sub} style={{ textAlign: "center" }}>
          + {more} more {more === 1 ? "team" : "teams"} · {slots} open{" "}
          {slots === 1 ? "slot" : "slots"}
        </T>
      )}
    </View>
  );
}
