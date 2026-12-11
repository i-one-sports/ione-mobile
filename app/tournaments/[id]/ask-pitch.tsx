import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import dayjs from "dayjs";
import { Toast } from "toastify-react-native";
import {
  ButtonPair,
  goBack,
  Note,
  Outline,
  Screen,
  Section,
  Solid,
  T,
} from "@/components/tournaments/ui";
import PitchPicker, { PickerPitch } from "@/components/tournaments/PitchPicker";
import PitchCalendar, {
  problemsOf,
  problemText,
} from "@/components/tournaments/PitchCalendar";
import {
  askAnotherPitch,
  availabilityKey,
  fetchPitchAvailability,
  fetchTournament,
} from "@/api/tournamentsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { minutesOf, PlayingDay, plural, showError } from "@/utils/tournament";
import { monthsOf } from "@/utils/pitchAvailability";

// Organiser, while PENDING_PITCH_APPROVAL: ask a pitch for more days, e.g.
// one another owner declined. A pitch already in the tournament gets the
// days added. ?date= preselects a day.
export default function AskPitch() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const params = useLocalSearchParams<{ id: string; date?: string }>();
  const id = params.id;
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const availability = useAppSelector((s) => s.tournaments.availability);
  const { loadingAction } = useAppSelector((s) => s.tournaments);
  const [pitch, setPitch] = useState<PickerPitch | null>(null);
  const [picked, setPicked] = useState<string[] | null>(null);

  useEffect(() => {
    if (!t) dispatch(fetchTournament(id));
  }, [dispatch, id, t]);

  // The tournament's days, at their hours (earliest start to latest finish).
  const days: PlayingDay[] = (t?.days ?? []).map((d) => ({
    date: d.date,
    start: minutesOf(d.startTime),
    end: minutesOf(d.mustFinishBy),
  }));
  // Days nobody holds any more.
  const uncovered = days
    .map((d) => d.date)
    .filter((date) =>
      (t?.pitches ?? []).every((p) =>
        p.days.every((x) => x.date !== date || x.status === "DECLINED"),
      ),
    );
  const chosen = picked ?? (params.date ? [params.date] : uncovered);

  // Days this pitch is already asked for (and not declined) can't be asked again.
  const booking = pitch
    ? t?.pitches.find((p) => p.locationId === pitch.id)
    : undefined;
  const held = (booking?.days ?? [])
    .filter((x) => x.status !== "DECLINED")
    .map((x) => x.date);
  const asking = days.filter(
    (d) => chosen.includes(d.date) && !held.includes(d.date),
  );

  // The pitch's calendar without this tournament's own holds.
  const months = monthsOf(days);
  const monthsKey = pitch ? months.join(",") : "";
  const pitchId = pitch?.id;
  useEffect(() => {
    if (!pitchId) return;
    monthsKey
      .split(",")
      .filter(Boolean)
      .forEach((month) =>
        dispatch(
          fetchPitchAvailability({
            locationId: pitchId,
            month,
            excludeTournament: id,
          }),
        ),
      );
  }, [dispatch, pitchId, monthsKey, id]);
  const byMonth = pitchId
    ? Object.fromEntries(
        months.map((m) => [m, availability[availabilityKey(pitchId, m, id)]]),
      )
    : {};
  const problems = pitchId ? problemsOf(asking, byMonth) : [];

  if (!t)
    return (
      <Screen title="Ask Another Pitch">
        <ActivityIndicator color={c.g} style={{ marginTop: px(80) }} />
      </Screen>
    );

  const toggle = (date: string) => {
    if (held.includes(date)) {
      Toast.show({
        type: "info",
        text1: `${pitch?.name} is already asked for ${dayjs(date).format("ddd D")}`,
      });
      return;
    }
    setPicked(
      chosen.includes(date)
        ? chosen.filter((x) => x !== date)
        : [...chosen, date],
    );
  };

  const send = () =>
    pitch &&
    dispatch(
      askAnotherPitch({
        id,
        locationId: pitch.id,
        days: asking.map((d) => {
          const day = t.days.find((x) => x.date === d.date)!;
          return {
            date: day.date,
            startTime: day.startTime,
            mustFinishBy: day.mustFinishBy,
          };
        }),
      }),
    )
      .unwrap()
      .then(() => {
        Toast.show({
          type: "success",
          text1: `Asked ${pitch.name}`,
          text2: "The owner is asked for just those days.",
        });
        router.back();
      })
      .catch((e) => showError(e, `Couldn't ask ${pitch.name}`));

  return (
    <Screen title="Ask Another Pitch" lines={[t.name]}>
      {!!uncovered.length && (
        <Note top={10}>
          {`No pitch holds ${uncovered.map((d) => dayjs(d).format("ddd D")).join(", ")} right now.`}
        </Note>
      )}

      <PitchPicker
        city={t.city}
        picked={pitch ? [pitch.id] : []}
        onToggle={(p) => setPitch(pitch?.id === p.id ? null : p)}
      />

      {pitch && (
        <>
          <Section title={`Days to ask ${pitch.name} for`} />
          <PitchCalendar
            pitchName={pitch.name}
            days={days}
            byMonth={byMonth}
            off={days
              .map((d) => d.date)
              .filter((d) => !chosen.includes(d) || held.includes(d))}
            onToggle={toggle}
          />
          <Note>
            {`Tap a day to add or remove it. Each day is asked at the tournament's hours that day.${held.length ? ` ${pitch.name} is already asked for ${plural(held.length, "day", "days")}.` : ""}`}
          </Note>
          {problems.map((x) => {
            const { title } = problemText(x);
            return (
              <View
                key={x.day.date}
                style={{
                  marginTop: px(20),
                  backgroundColor: c.redBg,
                  borderWidth: px(3),
                  borderColor: c.red,
                  borderRadius: px(20),
                  padding: px(24),
                  gap: px(6),
                }}
              >
                <T s={26} w="600">
                  {title}
                </T>
                <T s={24} c={c.sub}>
                  Untap that day, or pick another pitch.
                </T>
              </View>
            );
          })}
        </>
      )}

      <ButtonPair
        top={32}
        left={<Outline title="Back" onPress={goBack} />}
        right={
          <Solid
            title={
              asking.length
                ? `Ask for ${plural(asking.length, "day", "days")}`
                : "Pick days"
            }
            disabled={
              !pitch || !asking.length || !!problems.length || loadingAction
            }
            onPress={send}
          />
        }
      />
    </Screen>
  );
}
