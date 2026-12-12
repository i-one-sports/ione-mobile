import React, { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import {
  ButtonPair,
  ComboField,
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
import { formatLabel, MAX_DAYS, playingDays } from "@/utils/tournament";
import When from "@/components/tournaments/When";

const FORMATS: TournamentFormat[] = ["KNOCKOUT", "LEAGUE", "GROUPS_KNOCKOUT"];
const HINT: Record<TournamentFormat, string> = {
  KNOCKOUT: "Single elimination · draws go to penalties",
  LEAGUE: "Everyone plays everyone · most points wins",
  GROUPS_KNOCKOUT: "Groups of about 4 · top 2 go to the knockouts",
};
// Minutes per half (a match is 2 halves). 5–45 is the range the app has always
// sent (10–90 minutes in total).
const HALF_MIN = 5;
const HALF_MAX = 45;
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
  const days = playingDays(d);

  // Match length: the 2 halves are fixed, the minutes per half are typed.
  const [half, setHalf] = useState(String(Math.round(d.matchLengthMin / 2)));
  const halfOk = Number(half) >= HALF_MIN && Number(half) <= HALF_MAX;
  // City: pick one from the list, or type one that isn't on it.
  const listed = (TOURNAMENT_CITIES as readonly string[]).includes(d.city);

  const problem = !days.length
    ? "Pick at least one playing day"
    : days.length > MAX_DAYS
      ? `A tournament can have up to ${MAX_DAYS} playing days. You've picked ${days.length}.`
      : days.some((x) => x.end <= x.start)
        ? "Each day must finish after it starts"
        : !halfOk
          ? `Each half must be ${HALF_MIN}–${HALF_MAX} minutes`
          : !d.city.trim()
            ? "Pick a city or type one"
            : null;
  const ready = !!d.name.trim() && !problem;

  return (
    <Screen
      title="Create Tournament"
      top={<Steps n={1} />}
      footer={
        <>
          {!!problem && <Note top={0}>{problem}</Note>}
          <ButtonPair
            top={problem ? 16 : 0}
            left={<Outline title="Cancel" onPress={goBack} />}
            right={
              <Solid
                title="Next"
                disabled={!ready}
                onPress={() => router.push("/tournaments/create/pitches")}
              />
            }
          />
        </>
      }
    >
      <View style={{ gap: px(26) }}>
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
          <Field
            label="Match length"
            prefix="2 ×"
            suffix="min"
            keyboardType="number-pad"
            maxLength={2}
            placeholder="15"
            value={half}
            onChangeText={(t) => {
              const v = t.replace(/\D/g, "");
              setHalf(v);
              const n = Number(v);
              if (n >= HALF_MIN && n <= HALF_MAX)
                set({ matchLengthMin: n * 2 });
            }}
          />
        </Pair>
        <ComboField
          label="City"
          placeholder="Select or type a city"
          value={d.city}
          options={[...TOURNAMENT_CITIES]}
          onChange={(city) =>
            set({ city, pitches: city === d.city ? d.pitches : [] })
          }
        />
        {!listed && !!d.city.trim() && (
          <Note top={0}>
            {
              "Pitches are listed by city, so a city that isn't on the list may have none yet."
            }
          </Note>
        )}
        <When />
      </View>
    </Screen>
  );
}
