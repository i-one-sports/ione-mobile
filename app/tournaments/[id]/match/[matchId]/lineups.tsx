import React, { useState } from "react";
import { View } from "react-native";
import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import {
  KV,
  Note,
  Pent,
  Screen,
  T,
  Tabs,
  Tag,
} from "@/components/tournaments/ui";
import { fClock, firstName } from "@/components/tournaments/Lineup";
import {
  lineupSample as S,
  SampleLineup,
  SheetPlayer,
} from "@/constants/lineupSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";

type Tab = "Details" | "Team sheets" | "Live";

// LU04 · Both team sheets on the match page, each as soon as it's in;
// "Final" after the deadline. Sample data: the server has no team sheets
// yet. ?waiting=1 shows the second team's sheet still to come.
export default function MatchLineups() {
  const c = useTournamentColors();
  const { waiting } = useLocalSearchParams<{ waiting?: string }>();
  const [tab, setTab] = useState<Tab>("Team sheets");
  const { match, home, away } = S;
  const final = Date.now() >= new Date(match.lineupDueAt).getTime();

  const sides = [
    { name: home.name, squad: home.squad, sheet: home.submitted },
    {
      name: away.name,
      squad: away.squad,
      sheet: waiting === "1" ? null : away.submitted,
    },
  ];

  return (
    <Screen title={match.label}>
      <T s={24} c={c.sub} style={{ textAlign: "center" }}>
        {`${dayjs(match.kickOff).format("ddd D MMM")} · ${fClock(match.kickOff)} · ${match.pitch}`}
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
        {sides.map((s, i) => (
          <React.Fragment key={s.name}>
            {i === 1 && (
              <T s={36} w="700">
                vs
              </T>
            )}
            <View style={{ alignItems: "center", gap: px(10), width: px(200) }}>
              <Pent name={s.name} size={84} />
              <T s={23} w="600" numberOfLines={1}>
                {s.name}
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
          <KV label="Kick-off" value={fClock(match.kickOff)} />
          <KV label="Pitch" value={match.pitch} />
          <KV label="Team sheets due" value={fClock(match.lineupDueAt)} />
        </View>
      )}
      {tab === "Live" && (
        <Note top={30}>The score shows here once the match kicks off.</Note>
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
            {sides.map((s) => (
              <SheetColumn key={s.name} {...s} />
            ))}
          </View>
          <Note top={26}>
            {final
              ? "These are the final team sheets."
              : `Each team sheet shows here as soon as it's in, and both teams get a notification. Final at ${fClock(match.lineupDueAt)}.`}
          </Note>
        </>
      )}
    </Screen>
  );
}

function SheetColumn({
  name,
  squad,
  sheet,
}: {
  name: string;
  squad: SheetPlayer[];
  sheet: SampleLineup | null;
}) {
  const c = useTournamentColors();
  const byId = (pid: string) => squad.find((p) => p._id === pid);
  return (
    <View style={{ flex: 1 }}>
      <T s={24} w="600" numberOfLines={1} style={{ marginBottom: px(14) }}>
        {name}
      </T>
      {!sheet ? (
        <T
          s={23}
          c={c.sub}
        >{`Waiting for ${name.endsWith("s") ? `${name}'` : `${name}'s`} team sheet`}</T>
      ) : (
        <>
          {sheet.starters.map((pid) => {
            const p = byId(pid);
            return (
              <View
                key={pid}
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
                  {p ? `${firstName(p.name)} · ${p.position}` : "Player"}
                </T>
              </View>
            );
          })}
          <T
            s={19}
            w="700"
            c={c.sub}
            style={{ marginTop: px(14), letterSpacing: px(1) }}
          >
            BENCH
          </T>
          <T s={23}>
            {sheet.subs.length
              ? sheet.subs
                  .map((pid) => firstName(byId(pid)?.name ?? "Player"))
                  .join(", ")
              : "No subs"}
          </T>
        </>
      )}
    </View>
  );
}
