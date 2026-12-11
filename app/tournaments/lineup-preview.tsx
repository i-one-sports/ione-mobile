import React, { useState } from "react";
import { TouchableOpacity } from "react-native";
import { Href, router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Note, Row, Screen, T } from "@/components/tournaments/ui";
import { firstName, SubstitutionSheet } from "@/components/tournaments/Lineup";
import { lineupSample as S } from "@/constants/lineupSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";

const base = `/tournaments/${S.tournament._id}`;
const match = `${base}/match/${S.match._id}`;

// Development only: every team sheet screen (LU01–LU07) with sample data.
// Open with i-one://tournaments/lineup-preview
export default function LineupPreview() {
  const c = useTournamentColors();
  const { home } = S;
  const [starters, setStarters] = useState(home.submitted.starters);
  const [bench, setBench] = useState(home.submitted.subs);
  const [subs, setSubs] = useState(false);
  const byId = (pid: string) => home.squad.find((p) => p._id === pid)!;

  const screens: { code: string; title: string; href?: Href }[] = [
    {
      code: "LU01",
      title: "Captain reminder",
      href: `${base}/team-sheet-due?push=1` as Href,
    },
    {
      code: "LU02",
      title: "Pick the team sheet (submit → LU03)",
      href: `${match}/lineup` as Href,
    },
    {
      code: "LU04",
      title: "Both team sheets",
      href: `${match}/lineups` as Href,
    },
    {
      code: "LU04",
      title: "Waiting for the other team",
      href: `${match}/lineups?waiting=1` as Href,
    },
    {
      code: "LU05",
      title: "Notifications · you're starting",
      href: `${match}/starting?push=1` as Href,
    },
    {
      code: "LU05",
      title: "You're on the bench",
      href: `${match}/starting?bench=1` as Href,
    },
    { code: "LU06", title: "Referee records subs" },
    { code: "LU07", title: "Grow the squad", href: `${base}/squad` as Href },
  ];

  if (!__DEV__) return <Screen title="Team sheets">{null}</Screen>;

  return (
    <Screen title="Team sheets · preview" lines={["Sample data, not saved"]}>
      {screens.map((s) => (
        <TouchableOpacity
          key={s.title}
          onPress={() => (s.href ? router.push(s.href) : setSubs(true))}
          accessibilityRole="button"
        >
          <Row style={{ minHeight: px(100), marginBottom: px(12) }}>
            <T s={22} w="700" c={c.gDeep} style={{ width: px(90) }}>
              {s.code}
            </T>
            <T s={26} style={{ flex: 1 }}>
              {s.title}
            </T>
            <Feather name="chevron-right" size={px(34)} color={c.sub} />
          </Row>
        </TouchableOpacity>
      ))}
      <Note>
        {`On the pitch now: ${starters.map((p) => firstName(byId(p).name)).join(", ")}. Bench: ${bench.map((p) => firstName(byId(p).name)).join(", ") || "none"}.`}
      </Note>

      <SubstitutionSheet
        visible={subs}
        team={home.name}
        clock="18:24"
        onPitch={starters.map(byId)}
        bench={bench.map(byId)}
        onClose={() => setSubs(false)}
        onConfirm={(off, on) => {
          setStarters((x) => x.map((p) => (p === off._id ? on._id : p)));
          setBench((x) => x.map((p) => (p === on._id ? off._id : p)));
        }}
      />
    </Screen>
  );
}
