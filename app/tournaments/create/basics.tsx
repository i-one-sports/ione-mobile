import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import dayjs from "dayjs";
import { useCreateDraft } from "@/components/tournaments/CreateDraft";
import {
  ButtonPair,
  DateField,
  Field,
  goBack,
  Label,
  Note,
  Outline,
  Screen,
  Segmented,
  SelectField,
  Solid,
  Steps,
} from "@/components/tournaments/ui";
import { TournamentFormat } from "@/components/typings/tournament";
import { px } from "@/constants/tournamentTheme";
import { atMinute, fMinutes, formatLabel } from "@/utils/tournament";

const FORMATS: TournamentFormat[] = ["KNOCKOUT", "LEAGUE", "GROUPS_KNOCKOUT"];
const HINT: Record<TournamentFormat, string> = {
  KNOCKOUT: "Single elimination · draws go to penalties",
  LEAGUE: "Everyone plays everyone · most points wins",
  GROUPS_KNOCKOUT: "Groups first · top 2 go to the knockouts",
};
const TEAMS: Record<TournamentFormat, number[]> = {
  KNOCKOUT: [4, 8, 16, 32],
  LEAGUE: [3, 4, 5, 6, 7, 8, 10],
  GROUPS_KNOCKOUT: [8, 12, 16],
};
const opts = (values: number[], label: (n: number) => string = String) =>
  values.map((n) => ({ value: String(n), label: label(n) }));
const TIMES = opts(
  Array.from({ length: 35 }, (_, i) => 360 + i * 30),
  fMinutes,
);

const Pair = ({ children }: { children: React.ReactNode[] }) => (
  <View style={{ flexDirection: "row", gap: px(24) }}>
    {children.map((child, i) => (
      <View key={i} style={{ flex: 1 }}>
        {child}
      </View>
    ))}
  </View>
);

// T02 · Create · Basics
export default function Basics() {
  const { draft: d, set } = useCreateDraft();
  const day = atMinute(d.date, d.start);
  const ready = !!d.name.trim() && d.end > d.start;

  return (
    <Screen title="Create Tournament">
      <Steps n={1} />
      <View style={{ gap: px(26), marginTop: px(36) }}>
        <Field
          label="Tournament name"
          value={d.name}
          onChangeText={(name) => set({ name })}
          placeholder="e.g. Lekki Super Cup"
        />
        <View>
          <Label>Format</Label>
          <Segmented
            options={FORMATS.map((f) => ({ value: f, label: formatLabel[f] }))}
            value={d.format}
            onChange={(format) =>
              set({
                format,
                teamCount: TEAMS[format].includes(d.teamCount)
                  ? d.teamCount
                  : 8,
              })
            }
          />
          <Note top={12}>{HINT[d.format]}</Note>
        </View>
        <Pair>
          <SelectField
            label="Teams"
            caret
            value={String(d.teamCount)}
            options={opts(TEAMS[d.format])}
            onChange={(v) => set({ teamCount: Number(v) })}
          />
          <SelectField
            label="Players per team"
            value={String(d.playersPerTeam)}
            options={opts([5, 6, 7, 8, 9, 11], (n) => `${n}-a-side`)}
            onChange={(v) =>
              set({
                playersPerTeam: Number(v),
                squadSize: Math.max(d.squadSize, Number(v)),
              })
            }
          />
        </Pair>
        <Pair>
          <SelectField
            label="Squad size (incl. subs)"
            value={String(d.squadSize)}
            options={opts(
              Array.from({ length: 8 }, (_, i) => d.playersPerTeam + i),
            )}
            onChange={(v) => set({ squadSize: Number(v) })}
          />
          <SelectField
            label="Match length"
            value={String(d.halfMinutes)}
            options={opts([5, 10, 15, 20, 25, 30, 45], (n) => `2 × ${n} min`)}
            onChange={(v) => set({ halfMinutes: Number(v) })}
          />
        </Pair>
        <DateField
          label="Date"
          icon
          value={day.toDate()}
          text={day.format("dddd, MMM D")}
          onChange={(x) => set({ date: dayjs(x).format("YYYY-MM-DD") })}
        />
        <Pair>
          <SelectField
            label="Starts"
            value={String(d.start)}
            options={TIMES}
            onChange={(v) => set({ start: Number(v) })}
          />
          <SelectField
            label="Must finish by"
            value={String(d.end)}
            options={TIMES.filter((o) => Number(o.value) > d.start)}
            onChange={(v) => set({ end: Number(v) })}
          />
        </Pair>
      </View>
      <ButtonPair
        left={<Outline title="Cancel" onPress={goBack} />}
        right={
          <Solid
            title="Next"
            disabled={!ready}
            onPress={() => router.push("/tournaments/create/pitches")}
          />
        }
      />
    </Screen>
  );
}
