import React, { useState } from "react";
import { ScrollView, TextInput, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Outline, T } from "@/components/tournaments/ui";
import TournamentCard from "@/components/tournaments/TournamentCard";
import { TournamentFormat } from "@/components/typings/tournament";
import { demoList } from "@/constants/tournamentSample";
import { fonts, px, useTournamentColors } from "@/constants/tournamentTheme";
import { formatLabel } from "@/utils/tournament";

const FILTERS: (TournamentFormat | null)[] = [
  null,
  "KNOCKOUT",
  "LEAGUE",
  "GROUPS_KNOCKOUT",
];

// T01 · Tournaments
export default function Tournaments() {
  const c = useTournamentColors();
  const { top, bottom } = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [format, setFormat] = useState<TournamentFormat | null>(null);

  const needle = q.trim().toLowerCase();
  const shown = demoList().filter(
    (t) =>
      (!format || t.format === format) &&
      [t.name, ...t.pitches.map((p) => p.name)].some((s) =>
        s.toLowerCase().includes(needle),
      ),
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingTop: top + px(10),
        paddingHorizontal: px(48),
        paddingBottom: bottom + px(160),
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Dev builds: hold the title for a list of all 16 screens. */}
        <T
          s={50}
          w="700"
          onLongPress={
            __DEV__ ? () => router.push("/tournaments/preview") : undefined
          }
        >
          Tournaments
        </T>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: px(14),
            backgroundColor: c.mintTag,
            borderRadius: 99,
            paddingHorizontal: px(24),
            paddingVertical: px(8),
          }}
        >
          <Feather name="map-pin" size={px(28)} color={c.gDeep} />
          <T s={26} w="600" c={c.gDeep}>
            Lagos
          </T>
        </View>
      </View>

      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search tournaments or pitches"
        placeholderTextColor={c.sub + "A0"}
        style={{
          height: px(102),
          marginTop: px(36),
          borderWidth: px(3),
          borderColor: c.line,
          borderRadius: px(20),
          paddingHorizontal: px(30),
          color: c.ink,
          fontFamily: fonts["400"],
          fontSize: px(29),
        }}
      />

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: px(18),
          marginVertical: px(28),
        }}
      >
        {FILTERS.map((f) => {
          const on = f === format;
          return (
            <TouchableOpacity
              key={f ?? "all"}
              onPress={() => setFormat(f)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{
                backgroundColor: on ? c.g : c.chip,
                borderRadius: px(12),
                paddingHorizontal: px(21),
                paddingVertical: px(9),
              }}
            >
              <T s={27} w="600" c={on ? c.onG : c.ink}>
                {f ? formatLabel[f] : "All"}
              </T>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ gap: px(27) }}>
        {shown.map((t) => (
          <TournamentCard
            key={t._id}
            tournament={t}
            onPress={() => router.push(`/tournaments/${t._id}`)}
          />
        ))}
        {!shown.length && (
          <View style={{ alignItems: "center", paddingVertical: px(90) }}>
            <T s={32} w="600">
              No tournaments found
            </T>
            <T s={26} c={c.sub}>
              Try another search, or create one.
            </T>
          </View>
        )}
      </View>

      <Outline
        title="Create New Tournament"
        onPress={() => router.push("/tournaments/create/basics")}
        icon={<Feather name="plus" size={px(40)} color={c.gDeep} />}
        style={{ marginTop: px(36), height: px(114) }}
      />
    </ScrollView>
  );
}
