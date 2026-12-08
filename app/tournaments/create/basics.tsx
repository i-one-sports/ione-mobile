import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import dayjs from "dayjs";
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
import {
  TOURNAMENT_CITIES,
  TournamentCreateForm,
  TournamentFormat,
} from "@/components/typings/tournament";
import { setTournamentDraft } from "@/redux/reducers/tournaments";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px } from "@/constants/tournamentTheme";
import { atMinute, formatLabel, TIME_OPTIONS } from "@/utils/tournament";

const FORMATS: TournamentFormat[] = ["KNOCKOUT", "LEAGUE", "GROUPS_KNOCKOUT"];
const HINT: Record<TournamentFormat, string> = {
  KNOCKOUT: "Single elimination · draws go to penalties",
  LEAGUE: "Everyone plays everyone · most points wins",
  GROUPS_KNOCKOUT: "Groups of about 4 · top 2 go to the knockouts",
};
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
// The backend's limits: 2–32 teams; a league needs 3; groups (about 4 teams
// each, see groupsFor) need 6 so there are at least 2 groups of 3. Uneven
// knockouts are fine: the top seeds get byes.
const TEAMS: Record<TournamentFormat, number[]> = {
  KNOCKOUT: range(2, 32),
  LEAGUE: range(3, 32),
  GROUPS_KNOCKOUT: range(6, 32),
};
// 5- to 11-a-side are the formats people play. Dev builds also get 1–4 so a
// full tournament can be tested with a few accounts (the backend allows 1–11).
const PLAYERS_PER_SIDE = [...(__DEV__ ? [1, 2, 3, 4] : []), 5, 6, 7, 8, 9, 11];
const opts = (values: number[], label: (n: number) => string = String) =>
  values.map((n) => ({ value: String(n), label: label(n) }));
const TIMES = TIME_OPTIONS;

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
  const dispatch = useAppDispatch();
  const d = useAppSelector((s) => s.tournaments.draft);
  const set = (change: Partial<TournamentCreateForm>) =>
    dispatch(setTournamentDraft(change));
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
                teamCount: Math.min(
                  32,
                  Math.max(TEAMS[format][0], d.teamCount),
                ),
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
            value={String(d.playersPerSide)}
            options={opts(PLAYERS_PER_SIDE, (n) => `${n}-a-side`)}
            onChange={(v) =>
              set({
                playersPerSide: Number(v),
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
              Array.from({ length: 8 }, (_, i) => d.playersPerSide + i),
            )}
            onChange={(v) => set({ squadSize: Number(v) })}
          />
          <SelectField
            label="Match length"
            value={String(d.matchLengthMin)}
            options={opts(
              [10, 20, 30, 40, 50, 60, 90],
              (n) => `2 × ${n / 2} min`,
            )}
            onChange={(v) => set({ matchLengthMin: Number(v) })}
          />
        </Pair>
        <SelectField
          label="City"
          caret
          value={d.city}
          options={TOURNAMENT_CITIES.map((x) => ({ value: x, label: x }))}
          onChange={(city) => set({ city, pitches: [] })}
        />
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
