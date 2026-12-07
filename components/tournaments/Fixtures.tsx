import React from "react";
import { ScrollView, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Fixture } from "@/components/typings/tournament";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import dayjs from "dayjs";
import { Note, T } from "./ui";

// T12 · Fixtures
export default function FixtureList({
  fixtures,
  note,
}: {
  fixtures: Fixture[];
  note?: string;
}) {
  const c = useTournamentColors();
  return (
    <View style={{ marginTop: px(16) }}>
      {fixtures.map((f) => {
        const live = f.status === "LIVE";
        const scored = f.status !== "SCHEDULED";
        const w = scored ? "600" : "400";
        return (
          <View
            key={f._id}
            style={{
              flexDirection: "row",
              paddingVertical: px(26),
              borderBottomWidth: px(3),
              borderBottomColor: c.line,
            }}
          >
            <T s={29} w="600" style={{ width: px(117) }}>
              {dayjs(f.startAt).format("h:mm")}
            </T>
            <View style={{ flex: 1, gap: px(14) }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                <T s={24} c={c.sub}>
                  {f.label}
                </T>
                <T s={24} c={c.sub}>
                  {f.pitchNumber ? `Pitch ${f.pitchNumber} · ` : ""}
                  {f.pitchName}
                </T>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <T s={29} w={w} numberOfLines={1} style={{ flex: 1 }}>
                  {f.placeholder ?? (
                    <>
                      {f.home}
                      <T s={29} c={c.sub}>
                        {" vs "}
                      </T>
                      {f.away}
                    </>
                  )}
                </T>
                {scored ? (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: px(16),
                    }}
                  >
                    <T s={30} w="600">
                      {f.homeScore} – {f.awayScore}
                    </T>
                    {live && (
                      <View
                        style={{
                          backgroundColor: c.red,
                          borderRadius: px(10),
                          paddingHorizontal: px(11),
                          paddingVertical: px(3),
                        }}
                      >
                        <T s={21} w="600" c="#fff">
                          LIVE
                        </T>
                      </View>
                    )}
                  </View>
                ) : (
                  <Feather name="arrow-right" size={px(40)} color={c.ink} />
                )}
              </View>
            </View>
          </View>
        );
      })}
      {note && <Note top={18}>{note}</Note>}
    </View>
  );
}

export function Bracket({ fixtures }: { fixtures: Fixture[] }) {
  const c = useTournamentColors();
  const rounds = [...new Set(fixtures.map((f) => f.round ?? 1))].sort(
    (a, b) => a - b,
  );
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: px(-48) }}
      contentContainerStyle={{ padding: px(48), gap: px(30) }}
    >
      {rounds.map((r) => (
        <View
          key={r}
          style={{
            width: px(380),
            justifyContent: "space-around",
            gap: px(22),
          }}
        >
          {fixtures
            .filter((f) => (f.round ?? 1) === r)
            .map((f) => (
              <View
                key={f._id}
                style={{
                  backgroundColor: c.row,
                  borderBottomWidth: px(3),
                  borderBottomColor: c.rowLine,
                  padding: px(22),
                  gap: px(6),
                }}
              >
                <T s={22} c={c.sub}>
                  {f.label.split(" · ")[0]}
                </T>
                {f.placeholder ? (
                  <T s={27}>{f.placeholder}</T>
                ) : (
                  [
                    [f.home, f.homeScore],
                    [f.away, f.awayScore],
                  ].map(([name, score]) => (
                    <View
                      key={name}
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                      }}
                    >
                      <T s={27} w="500">
                        {name}
                      </T>
                      <T s={27} w="600">
                        {score ?? ""}
                      </T>
                    </View>
                  ))
                )}
              </View>
            ))}
        </View>
      ))}
    </ScrollView>
  );
}
