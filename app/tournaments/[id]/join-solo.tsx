import React from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  Avatar,
  goBack,
  KV,
  Line,
  Row,
  Screen,
  Section,
  Solid,
  T,
} from "@/components/tournaments/ui";
import { demoTournament } from "@/constants/tournamentSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { naira } from "@/utils/tournament";

const HOW = [
  "When entries close, solo players are put into teams",
  "Teams are balanced by rating, so averages are close",
  "Every team gets at least one defender or keeper",
  "Not enough solo players for a full team? You're refunded",
];

// T08 · Join as solo player
export default function JoinSolo() {
  const c = useTournamentColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = demoTournament(id);
  const total = t.feeAmount + t.serviceFee;
  const card = { backgroundColor: c.card, borderRadius: px(30) };

  return (
    <Screen title="Join as Solo Player" background={c.mint}>
      <View
        style={[
          card,
          {
            flexDirection: "row",
            alignItems: "center",
            padding: px(36),
            marginTop: px(40),
          },
        ]}
      >
        <Avatar name="Chidi Okafor" size={126} />
        <View style={{ flex: 1, marginLeft: px(36) }}>
          <T s={35} w="600">
            Chidi Okafor
          </T>
          <T s={26} c={c.sub}>
            Forward · Midfielder
          </T>
        </View>
        <View
          style={{
            backgroundColor: c.block,
            borderRadius: px(26),
            width: px(117),
            height: px(105),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <T s={46} w="600" c={c.g} style={{ lineHeight: px(54) }}>
            5.7
          </T>
          <T s={19} c="#A7ABAF">
            RATING
          </T>
        </View>
      </View>

      <Section title="How solo entry works" />
      {HOW.map((text, i) => (
        <Row key={text} style={{ minHeight: px(86), paddingVertical: px(18) }}>
          <View
            style={{
              width: px(48),
              height: px(48),
              borderRadius: px(24),
              backgroundColor: c.g,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <T s={23} w="700" c={c.onG}>
              {i + 1}
            </T>
          </View>
          <T s={28} style={{ flex: 1, marginLeft: px(26) }}>
            {text}
          </T>
        </Row>
      ))}

      <View
        style={[card, { paddingHorizontal: px(33), paddingVertical: px(20) }]}
      >
        <KV label="Entry fee" value={naira(t.feeAmount)} />
        <KV label="Service fee" value={naira(t.serviceFee)} />
        <Line m={8} />
        <KV strong label="Total" value={naira(total)} />
      </View>
      <Solid
        title={`Pay ${naira(total)} with Paystack`}
        onPress={goBack}
        style={{ marginTop: px(36) }}
      />
    </Screen>
  );
}
