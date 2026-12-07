import React from "react";
import { ScrollView, Share, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useIsFocused } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Avatar,
  ButtonPair,
  Outline,
  Solid,
  T,
  TrophyIcon,
} from "@/components/tournaments/ui";
import { demoTournament } from "@/constants/tournamentSample";
import { px } from "@/constants/tournamentTheme";
import { naira } from "@/utils/tournament";

const G = "#1EEC93";
const CARD = "#202423";
const MUTED = "#A0A4A8";

// T14 · Champions & prize (dark in both themes)
export default function Champions() {
  const { top, bottom } = useSafeAreaInsets();
  const focused = useIsFocused();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = demoTournament("demo-done");
  const w = t.champion!;
  const final = `${w.teamName} ${w.score} ${w.runnerUpName}`;
  const stats = [
    [String(w.players), "Players get the trophy"],
    [
      w.goldenBoot?.name.split(" ")[0] ?? "–",
      `Golden Boot · ${w.goldenBoot?.goals ?? 0}`,
    ],
    [naira(t.prizes[1]?.amount), "Runners-up prize"],
  ];

  return (
    <View style={{ flex: 1, backgroundColor: "#141414" }}>
      {focused && <StatusBar style="light" />}
      <ScrollView
        contentContainerStyle={{
          alignItems: "center",
          paddingTop: top + px(80),
          paddingBottom: bottom + px(40),
          paddingHorizontal: px(54),
        }}
      >
        <View
          style={{
            borderWidth: px(3),
            borderColor: G,
            borderRadius: 99,
            paddingHorizontal: px(33),
            paddingVertical: px(12),
          }}
        >
          <T s={25} w="600" c={G} style={{ letterSpacing: px(3) }}>
            {t.name.toUpperCase()} · FINAL
          </T>
        </View>
        <View
          style={{
            width: px(300),
            height: px(300),
            borderRadius: px(150),
            borderWidth: px(6),
            borderColor: G,
            backgroundColor: "#14251C",
            alignItems: "center",
            justifyContent: "center",
            marginTop: px(48),
            marginBottom: px(40),
          }}
        >
          <TrophyIcon size={142} color={G} />
        </View>
        <T s={51} w="600" c="#fff" adjustsFontSizeToFit numberOfLines={1}>
          {w.teamName} are champions
        </T>
        <T s={29} c={MUTED} style={{ marginTop: px(14) }}>
          Final · {final}
        </T>

        <View
          style={{
            alignSelf: "stretch",
            backgroundColor: CARD,
            borderRadius: px(36),
            padding: px(36),
            marginTop: px(48),
            gap: px(24),
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <T s={27} c={MUTED}>
              {"Prize paid to captain's wallet"}
            </T>
            <T s={48} w="600" c={G}>
              {naira(t.prizes[0].amount)}
            </T>
          </View>
          <View
            style={{ flexDirection: "row", alignItems: "center", gap: px(24) }}
          >
            <View style={{ backgroundColor: "#141414", borderRadius: 99 }}>
              <Avatar name={w.captainName} size={72} />
            </View>
            <T s={29} c="#fff">
              {w.captainName} · Captain
            </T>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            gap: px(24),
            marginTop: px(30),
            alignSelf: "stretch",
          }}
        >
          {stats.map(([value, label]) => (
            <View
              key={label}
              style={{
                flex: 1,
                backgroundColor: CARD,
                borderRadius: px(30),
                minHeight: px(165),
                paddingVertical: px(22),
                paddingHorizontal: px(12),
                alignItems: "center",
                gap: px(8),
              }}
            >
              <T s={36} w="600" c="#fff" numberOfLines={1} adjustsFontSizeToFit>
                {value}
              </T>
              <T
                s={23}
                c={MUTED}
                style={{ textAlign: "center", lineHeight: px(27) }}
              >
                {label}
              </T>
            </View>
          ))}
        </View>
        <T s={25} c={MUTED} style={{ textAlign: "center", marginTop: px(28) }}>
          {
            "Award voting is open for 24 hours. Every match here counts toward players' ratings."
          }
        </T>
        <View style={{ alignSelf: "stretch" }}>
          <ButtonPair
            left={
              <Outline
                title="Share"
                color={G}
                onPress={() =>
                  Share.share({
                    message: `${w.teamName} are ${t.name} champions! Final: ${final}`,
                  }).catch(() => {})
                }
              />
            }
            right={
              <Solid
                title="Vote for awards"
                onPress={() => router.push(`/tournaments/${id}/awards/vote`)}
              />
            }
          />
        </View>
      </ScrollView>
    </View>
  );
}
