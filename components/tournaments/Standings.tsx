import React from "react";
import { View } from "react-native";
import { GroupTable } from "@/components/typings/tournament";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { Note, Section, T } from "./ui";

const COLS = ["P", "W", "D", "L", "GD", "Pts"];

// T13 · Group table
export default function Standings({
  groups,
  note,
}: {
  groups: GroupTable[];
  note?: string;
}) {
  const c = useTournamentColors();
  const cell = { width: px(60), textAlign: "center" } as const;
  return (
    <View>
      {groups.map((g) => (
        <View key={g.name}>
          <Section title={g.name} />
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
            const through = i < g.qualify;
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
                  {i + 1}. {r.name}
                </T>
                {[
                  r.p,
                  r.w,
                  r.d,
                  r.l,
                  r.gd > 0 ? `+${r.gd}` : String(r.gd).replace("-", "−"),
                ].map((v, n) => (
                  <T key={n} s={26} c={c.sub} style={cell}>
                    {v}
                  </T>
                ))}
                <T s={27} w="700" style={cell}>
                  {r.pts}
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
