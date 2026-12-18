import React from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Fixture } from "@/components/typings/tournament";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import dayjs from "dayjs";
import { sideName } from "@/utils/tournament";
import { Note, T, Tag } from "./ui";

// T12 · Fixtures
export default function FixtureList({
  fixtures,
  note,
  onPress,
}: {
  fixtures: Fixture[];
  note?: string;
  /** Opens the match (score, recording, review). */
  onPress?: (fixture: Fixture) => void;
}) {
  const c = useTournamentColors();
  return (
    <View style={{ marginTop: px(16) }}>
      {fixtures.map((f) => {
        const live = f.status === "LIVE";
        const scored = f.status !== "SCHEDULED";
        const known = !!f.teamOne && !!f.teamTwo;
        const w = scored ? "600" : "400";
        return (
          <TouchableOpacity
            key={f._id}
            disabled={!onPress}
            onPress={() => onPress?.(f)}
            accessibilityRole={onPress ? "button" : undefined}
            style={{
              flexDirection: "row",
              paddingVertical: px(26),
              borderBottomWidth: px(3),
              borderBottomColor: c.line,
            }}
          >
            <T s={29} w="600" style={{ width: px(117) }}>
              {dayjs(f.slotStart).format("h:mm")}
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
                  {f.pitch.name}
                </T>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <T s={29} w={w} numberOfLines={1} style={{ flex: 1 }}>
                  {sideName(f, "teamOne", fixtures)}
                  <T s={29} c={c.sub}>
                    {" vs "}
                  </T>
                  {sideName(f, "teamTwo", fixtures)}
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
                      {f.score.teamOne} – {f.score.teamTwo}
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
                ) : known ? (
                  <Feather name="arrow-right" size={px(40)} color={c.ink} />
                ) : null}
              </View>
              {!scored && !!f.postponed && (
                <PostponedBadge
                  postponed={f.postponed}
                  slotStart={f.slotStart}
                />
              )}
              {!scored && known && !!f.lineupStatus && (
                <SheetsBadge status={f.lineupStatus} />
              )}
            </View>
          </TouchableOpacity>
        );
      })}
      {note && <Note top={18}>{note}</Note>}
    </View>
  );
}

/** Red POSTPONED tag, "was Fri 18 Dec, 7 PM → Sat 19 Dec, 6:36 PM · Rain".
 * `from` stays the first kick-off however often it moves. */
function PostponedBadge({
  postponed,
  slotStart,
}: {
  postponed: NonNullable<Fixture["postponed"]>;
  slotStart: string;
}) {
  const c = useTournamentColors();
  const when = (iso: string) => {
    const d = dayjs(iso);
    return d.format(d.minute() ? "ddd D MMM, h:mm A" : "ddd D MMM, h A");
  };
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: px(12) }}>
      <Tag text="POSTPONED" tone="red" />
      <T s={22} c={c.sub} numberOfLines={2} style={{ flex: 1 }}>
        {`${when(postponed.from)} → ${when(slotStart)}${postponed.reason ? ` · ${postponed.reason}` : ""}`}
      </T>
    </View>
  );
}

/** "Team sheets 1/2", "Both team sheets in", "Team sheets final". */
function SheetsBadge({ status }: { status: Fixture["lineupStatus"] }) {
  const c = useTournamentColors();
  const sides = [status.teamOne, status.teamTwo];
  const inCount = sides.filter((s) => s !== "MISSING").length;
  const text = sides.every((s) => s === "FINAL")
    ? "Team sheets final"
    : inCount === 2
      ? "Both team sheets in"
      : `Team sheets ${inCount}/2`;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: px(8) }}>
      <Feather
        name={inCount === 2 ? "check-circle" : "clipboard"}
        size={px(24)}
        color={inCount === 2 ? c.gDeep : c.sub}
      />
      <T s={22} c={inCount === 2 ? c.gDeep : c.sub}>
        {text}
      </T>
    </View>
  );
}

export function Bracket({
  fixtures,
  onPress,
}: {
  fixtures: Fixture[];
  onPress?: (fixture: Fixture) => void;
}) {
  const c = useTournamentColors();
  const rounds = [...new Set(fixtures.map((f) => f.round))].sort(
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
            .filter((f) => f.round === r)
            .map((f) => (
              <TouchableOpacity
                key={f._id}
                disabled={!onPress}
                onPress={() => onPress?.(f)}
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
                {(
                  [
                    ["teamOne", f.score.teamOne],
                    ["teamTwo", f.score.teamTwo],
                  ] as const
                ).map(([side, score]) => {
                  const name = sideName(f, side, fixtures);
                  return (
                    <View
                      key={side}
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                      }}
                    >
                      <T
                        s={27}
                        w={
                          f.winner && f.winner === f[side]?._id ? "700" : "500"
                        }
                        c={f[side] ? undefined : c.sub}
                        numberOfLines={1}
                        style={{ flex: 1 }}
                      >
                        {name}
                      </T>
                      <T s={27} w="600">
                        {f.status === "SCHEDULED" ? "" : score}
                      </T>
                    </View>
                  );
                })}
              </TouchableOpacity>
            ))}
        </View>
      ))}
    </ScrollView>
  );
}
