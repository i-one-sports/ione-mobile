import React, { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  Avatar,
  ButtonPair,
  goBack,
  Outline,
  Pill,
  Radio,
  Row,
  Screen,
  Section,
  SelectField,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import { demoMyTeams, demoTournament } from "@/constants/tournamentSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { naira } from "@/utils/tournament";

// T07 · Register a team
export default function RegisterTeam() {
  const c = useTournamentColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = demoTournament(id);
  const [teamId, setTeamId] = useState(demoMyTeams[0]._id);
  const [payMode, setPayMode] = useState<"EACH" | "CAPTAIN">("EACH");
  const [all, setAll] = useState(false);

  const team = demoMyTeams.find((x) => x._id === teamId) ?? demoMyTeams[0];
  const shown = all ? team.players : team.players.slice(0, 4);
  const more = team.players.length - shown.length;
  const has = (p: string) => team.players.some((x) => x.position === p);

  const payOption = (
    mode: "EACH" | "CAPTAIN",
    title: string,
    amount: string,
  ) => {
    const on = payMode === mode;
    return (
      <TouchableOpacity
        onPress={() => setPayMode(mode)}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: px(20),
          height: px(128),
          paddingHorizontal: px(24),
          borderWidth: px(3),
          borderRadius: px(24),
          borderColor: on ? c.g : c.line,
          backgroundColor: on ? c.row : c.card,
        }}
      >
        <Radio on={on} />
        <View>
          <T s={27} w="600">
            {title}
          </T>
          <T s={24} c={c.sub}>
            {amount}
          </T>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Screen title="Register Team">
      <View style={{ marginTop: px(22) }}>
        <SelectField
          label="Team"
          caret
          value={teamId}
          options={demoMyTeams.map((x) => ({ value: x._id, label: x.name }))}
          onChange={setTeamId}
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: px(18),
          marginTop: px(22),
        }}
      >
        <Pill
          tick={team.players.length >= t.squadSize}
          text={`Squad ${team.players.length}/${t.squadSize}`}
        />
        <Pill tick={has("GK") && has("DF")} text="Has GK & DF" />
        <Pill text={`Avg rating ${team.avgRating?.toFixed(1)}`} />
      </View>

      <Section title="Squad" top={40} />
      {shown.map((p) => (
        <Row key={p._id}>
          <Avatar name={p.name} />
          <View style={{ flex: 1, marginLeft: px(28) }}>
            <T s={29}>{p.name}</T>
            <T s={23} c={c.sub}>
              {p.position}
              {p.captain ? " · Captain" : ""}
            </T>
          </View>
          {p.paid ? <Pill text="Paid" /> : <Tag text="PENDING" />}
        </Row>
      ))}
      {more > 0 && (
        <T
          s={25}
          c={c.sub}
          onPress={() => setAll(true)}
          style={{ textAlign: "center" }}
        >
          + {more} more players
        </T>
      )}

      <Section title="Who pays?" />
      <View style={{ flexDirection: "row", gap: px(24) }}>
        {payOption("EACH", "Each player", `${naira(t.feeAmount)} each`)}
        {payOption(
          "CAPTAIN",
          "I pay for all",
          naira(t.feeAmount * t.squadSize),
        )}
      </View>
      <ButtonPair
        top={30}
        left={<Outline title="Cancel" onPress={goBack} />}
        right={<Solid title="Register & pay" onPress={goBack} />}
      />
    </Screen>
  );
}
