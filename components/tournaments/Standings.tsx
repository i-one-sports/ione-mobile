import React from "react";
import { View } from "react-native";
import { StandingsTable } from "@/components/typings/tournament";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { Note, Section, T } from "./ui";

const COLS = ["P", "W", "D", "L", "GD", "Pts"];

// T13 · Group table
export default function Standings({
  groups,
  qualify = 0,
  note,
}: {
  groups: StandingsTable[];
  /** Places that go through (highlighted). */
  qualify?: number;
  note?: string;
}) {
  const c = useTournamentColors();
  const cell = { width: px(60), textAlign: "center" } as const;
  return (
    <View>
      {groups.map((g) => (
        <View key={g.groupKey ?? "table"}>
          <Section title={g.groupKey ? `Group ${g.groupKey}` : "Table"} />
          <View
            style={{
              flexDirection: "row",
              paddingLeft: px(18),
              paddingRight: px(18),
              paddingBottom: px(12),
            }}
          >
            <T s={24} c={c.sub} style={{ flex: 1 }}>
              Team
            </T>
            {COLS.map((x) => (
              <T key={x} s={24} c={c.sub} style={cell}>
                {x}
              </T>
            ))}
          </View>
          {g.rows.map((r, i) => {
            const through = i < qualify;
            return (
              <View
                key={r.teamId}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  height: px(75),
                  marginBottom: px(9),
                  paddingLeft: px(18),
                  paddingRight: px(18),
                  borderLeftWidth: px(9),
                  borderLeftColor: through ? c.g : "transparent",
                  backgroundColor: through ? c.row : "transparent",
                }}
              >
                <T
                  s={28}
                  w={through ? "600" : "400"}
                  numberOfLines={1}
                  style={{ flex: 1 }}
                >
                  {r.position}. {r.name}
                </T>
                {[
                  r.played,
                  r.won,
                  r.drawn,
                  r.lost,
                  r.goalDifference > 0
                    ? `+${r.goalDifference}`
                    : String(r.goalDifference).replace("-", "−"),
                ].map((v, n) => (
                  <T key={n} s={26} c={c.sub} style={cell}>
                    {v}
                  </T>
                ))}
                <T s={27} w="700" style={cell}>
                  {r.points}
                </T>
              </View>
            );
          })}
        </View>
      ))}
      {note && <Note>{note}</Note>}
    </View>
  );
}
