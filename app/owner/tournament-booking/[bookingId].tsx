import React from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ButtonPair,
  goBack,
  KV,
  Line,
  Note,
  Outline,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import { demoBooking as b } from "@/constants/tournamentSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { fDay, fWindowLong, naira } from "@/utils/tournament";

// T05 · Pitch owner approves
export default function TournamentBooking() {
  const c = useTournamentColors();
  const { bottom } = useSafeAreaInsets();
  const hours =
    (new Date(b.endAt).getTime() - new Date(b.startAt).getTime()) / 3600000;

  return (
    <View style={{ flex: 1, justifyContent: "flex-end" }}>
      <Pressable
        onPress={goBack}
        accessibilityLabel="Close"
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: "rgba(0,0,0,0.42)",
        }}
      />
      <View
        style={{
          backgroundColor: c.card,
          borderTopLeftRadius: px(54),
          borderTopRightRadius: px(54),
          paddingHorizontal: px(48),
          paddingTop: px(30),
          paddingBottom: bottom + px(30),
        }}
      >
        <View
          style={{
            alignSelf: "center",
            width: px(132),
            height: px(9),
            borderRadius: px(5),
            backgroundColor: c.chip,
            marginBottom: px(58),
          }}
        />
        <View style={{ alignItems: "center", gap: px(16) }}>
          <Tag text="PITCH OWNER" />
          <T s={40} w="600">
            Tournament booking request
          </T>
          <T s={26} c={c.sub}>
            {b.organiserName} wants to use your pitch
          </T>
        </View>
        <View
          style={{
            backgroundColor: c.row,
            borderRadius: px(30),
            paddingHorizontal: px(33),
            paddingVertical: px(22),
            marginTop: px(38),
          }}
        >
          <KV label="Tournament" value={b.tournamentName} />
          <KV label="Pitch" value={b.pitchName} />
          <KV label="Date" value={fDay(b.startAt)} />
          <KV
            label="Time"
            value={`${fWindowLong(b.startAt, b.endAt)} (${hours} hrs)`}
          />
          <Line m={8} />
          <KV
            strong
            label="You receive"
            value={naira(b.amount)}
            color={c.gDeep}
          />
        </View>
        <Note top={22}>
          {
            "The slot is blocked on your calendar once you approve. You're paid from the entry pot to your wallet when entries close, before kick-off. If it's cancelled before then, the slot is released."
          }
        </Note>
        <ButtonPair
          left={<Outline title="Decline" onPress={goBack} />}
          right={<Solid title="Approve" onPress={goBack} />}
        />
      </View>
    </View>
  );
}
