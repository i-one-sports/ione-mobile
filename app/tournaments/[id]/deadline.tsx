import React, { ReactNode, useState } from "react";
import { Alert, TouchableOpacity, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  Banner,
  DateField,
  goBack,
  Note,
  Radio,
  Screen,
  Solid,
  T,
} from "@/components/tournaments/ui";
import { demoTournament } from "@/constants/tournamentSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { fDayTime, naira } from "@/utils/tournament";

type Choice = "extend" | "cancel";

// T10 · Not full at deadline
export default function Deadline() {
  const c = useTournamentColors();
  useLocalSearchParams<{ id: string }>();
  const t = demoTournament("demo-short");
  const [choice, setChoice] = useState<Choice>("extend");
  const [closeAt, setCloseAt] = useState(new Date("2026-11-20T18:00"));

  const option = (
    value: Choice,
    title: string,
    text: string,
    extra?: ReactNode,
  ) => {
    const on = choice === value;
    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setChoice(value)}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        style={{
          flexDirection: "row",
          gap: px(30),
          borderWidth: px(3),
          borderRadius: px(26),
          borderColor: on ? c.g : c.line,
          backgroundColor: on ? c.row : c.card,
          padding: px(33),
        }}
      >
        <Radio on={on} />
        <View style={{ flex: 1 }}>
          <T s={32} w="600">
            {title}
          </T>
          <T s={26} c={c.sub} style={{ marginTop: px(6) }}>
            {text}
          </T>
          {on && extra}
        </View>
      </TouchableOpacity>
    );
  };

  const cancelAll = () =>
    Alert.alert(
      "Cancel this tournament?",
      "Everyone is refunded and the pitch bookings are released.",
      [
        { text: "Keep it", style: "cancel" },
        { text: "Cancel and refund", style: "destructive", onPress: goBack },
      ],
    );

  return (
    <Screen
      title="What next?"
      lines={[t.name, "Organiser view"]}
      bookmark
      banner={
        <Banner
          amber
          title={`Entries closed: ${t.registeredTeams} of ${t.teamCount} teams`}
          text={`Not enough teams to start ${t.name}`}
        />
      }
    >
      <View style={{ gap: px(28), marginTop: px(38) }}>
        {option(
          "extend",
          "Extend the deadline",
          "Keep everyone's entry and give teams more time to join.",
          <View style={{ marginTop: px(22) }}>
            <DateField
              label="New closing date"
              icon
              value={closeAt}
              text={fDayTime(closeAt.toISOString())}
              onChange={setCloseAt}
            />
            <Note top={20}>
              Must be before the tournament starts. Entrants are notified.
            </Note>
          </View>,
        )}
        {option(
          "cancel",
          "Cancel and refund everyone",
          `${t.refund?.players} players refunded ${naira(t.refund?.total)} in total. Pitch bookings are released.`,
        )}
      </View>
      <Solid
        title={choice === "extend" ? "Extend deadline" : "Cancel and refund"}
        onPress={choice === "extend" ? goBack : cancelAll}
        style={{ marginTop: px(48) }}
      />
    </Screen>
  );
}
