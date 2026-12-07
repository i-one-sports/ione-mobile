import React from "react";
import { TextInput, View } from "react-native";
import { router } from "expo-router";
import { useCreateDraft } from "@/components/tournaments/CreateDraft";
import {
  ButtonPair,
  DateField,
  Field,
  goBack,
  KV,
  Label,
  Line,
  Note,
  Outline,
  Row,
  Screen,
  Section,
  Segmented,
  Solid,
  Steps,
  T,
  TrophyIcon,
} from "@/components/tournaments/ui";
import { FeeMode } from "@/components/typings/tournament";
import { demoPitches } from "@/constants/tournamentSample";
import { fonts, px, useTournamentColors } from "@/constants/tournamentTheme";
import { budget, fDayTime, naira } from "@/utils/tournament";

const FEES: { value: FeeMode; label: string }[] = [
  { value: "FREE", label: "Free" },
  { value: "PER_PLAYER", label: "Per player" },
  { value: "PER_TEAM", label: "Per team" },
];
const commas = (typed: string) => {
  const n = parseInt(typed.replace(/\D/g, ""), 10);
  return n ? n.toLocaleString("en-US") : "";
};

// T04 · Create · Entry & prizes
export default function Entry() {
  const c = useTournamentColors();
  const { draft: d, set } = useCreateDraft();
  const b = budget(
    d,
    demoPitches.filter((p) => d.pitchIds.includes(p._id)).map((p) => p.rate),
  );
  const perTeam = d.feeMode === "PER_TEAM";
  const potLabel =
    d.feeMode === "FREE"
      ? "Entry pot"
      : `Entry pot (${perTeam ? `${d.teamCount} teams` : `${b.players} players`} × ${naira(b.fee)})`;
  const ready = d.feeMode === "FREE" || b.fee > 0;

  const prize = (
    label: string,
    key: "champions" | "runnersUp",
    color: string,
  ) => (
    <Row style={{ minHeight: px(87) }}>
      <TrophyIcon size={42} color={color} />
      <T s={30} style={{ flex: 1, marginLeft: px(28) }}>
        {label}
      </T>
      <T s={29} w="600">
        ₦
      </T>
      <TextInput
        accessibilityLabel={`${label} prize in naira`}
        value={d[key]}
        onChangeText={(v) => set({ [key]: commas(v) })}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor={c.sub}
        style={{
          padding: 0,
          minWidth: px(60),
          textAlign: "right",
          color: c.ink,
          fontFamily: fonts["600"],
          fontSize: px(29),
        }}
      />
    </Row>
  );

  return (
    <Screen title="Create Tournament">
      <Steps n={3} />
      <View style={{ marginTop: px(36) }}>
        <Label>Entry fee</Label>
        <Segmented
          options={FEES}
          value={d.feeMode}
          onChange={(feeMode) => set({ feeMode })}
        />
      </View>
      <View style={{ flexDirection: "row", gap: px(24), marginTop: px(26) }}>
        {d.feeMode !== "FREE" && (
          <View style={{ flex: 1 }}>
            <Field
              label={perTeam ? "Amount per team" : "Amount per player"}
              prefix="₦"
              keyboardType="number-pad"
              placeholder="0"
              value={d.fee}
              onChangeText={(v) => set({ fee: commas(v) })}
            />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <DateField
            label="Entries close"
            value={new Date(d.closeAt)}
            text={fDayTime(d.closeAt)}
            onChange={(x) => set({ closeAt: x.toISOString() })}
          />
        </View>
      </View>

      <View
        style={{
          backgroundColor: c.row,
          borderRadius: px(30),
          paddingHorizontal: px(33),
          paddingVertical: px(20),
          marginTop: px(24),
        }}
      >
        <T s={27} w="600">
          Budget if all {d.teamCount} teams enter
        </T>
        <KV label={potLabel} value={naira(b.pot)} />
        <KV label="Pitch hire" value={`- ${naira(b.hire)}`} />
        <KV label="Prizes" value={`- ${naira(b.prizes)}`} />
        <Line m={8} />
        <KV
          strong
          label="Organiser earns"
          value={`${b.earns < 0 ? "- " : ""}${naira(Math.abs(b.earns))}`}
          color={b.earns < 0 ? c.red : c.gDeep}
        />
      </View>

      <Section title="Prizes" />
      {prize("Champions", "champions", c.gDeep)}
      {prize("Runners-up", "runnersUp", c.sub)}
      <Note top={0}>
        Fees are held by i-One. Pitch owners are paid when entries close, prizes
        go to the winning captain after the final, and the rest goes to your
        wallet.
      </Note>
      <ButtonPair
        top={28}
        left={<Outline title="Back" onPress={goBack} />}
        right={
          <Solid
            title="Send for approval"
            disabled={!ready}
            onPress={() => router.dismissTo("/(tabs)/tournaments")}
          />
        }
      />
    </Screen>
  );
}
