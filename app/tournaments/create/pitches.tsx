import React, { useEffect, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import {
  ButtonPair,
  goBack,
  Note,
  Outline,
  Screen,
  Section,
  Solid,
  Steps,
  T,
} from "@/components/tournaments/ui";
import PitchCalendar, {
  problemsOf,
  problemText,
} from "@/components/tournaments/PitchCalendar";
import PitchPicker, { PickerPitch } from "@/components/tournaments/PitchPicker";
import {
  estimateTournament,
  fetchPitchAvailability,
} from "@/api/tournamentsThunk";
import { setTournamentDraft } from "@/redux/reducers/tournaments";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  budget,
  fTime,
  naira,
  pitchDays,
  playingDays,
  plural,
  toEstimatePayload,
} from "@/utils/tournament";
import { checkDay, monthsOf } from "@/utils/pitchAvailability";
import dayjs from "dayjs";

// T03 · Create · Pitches
export default function Pitches() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const d = useAppSelector((s) => s.tournaments.draft);
  const {
    estimate: est,
    loadingEstimate,
    errorEstimate,
  } = useAppSelector((s) => s.tournaments);
  // The server works out matches, slots and how many pitches it needs.
  const payload = JSON.stringify(toEstimatePayload(d));
  useEffect(() => {
    const timer = setTimeout(
      () => dispatch(estimateTournament(JSON.parse(payload))),
      250,
    );
    return () => clearTimeout(timer);
  }, [dispatch, payload]);

  const pickedIds = d.pitches.map((p) => p.id);

  // TL02: each ticked pitch's calendar for the playing days.
  const days = playingDays(d);
  const months = monthsOf(days);
  const availability = useAppSelector((s) => s.tournaments.availability);
  const need = pickedIds.flatMap((id) => months.map((m) => `${id}:${m}`));
  const needKey = need.join(",");
  useEffect(() => {
    needKey
      .split(",")
      .filter(Boolean)
      .forEach((key) => {
        const [locationId, month] = key.split(":");
        dispatch(fetchPitchAvailability({ locationId, month }));
      });
  }, [dispatch, needKey]);
  const byMonthOf = (id: string) =>
    Object.fromEntries(months.map((m) => [m, availability[`${id}:${m}`]]));
  const [viewing, setViewing] = useState<string | null>(null);
  const shown = d.pitches.find((p) => p.id === viewing) ?? d.pitches[0];
  // Each pitch is asked only for its own days (all, until some are ticked off).
  const daysAt = (id: string) => pitchDays(d, id);
  const offAt = (id: string) => d.offDays?.[id] ?? [];
  const problems = shown
    ? problemsOf(daysAt(shown.id), byMonthOf(shown.id))
    : [];
  const partly = shown
    ? daysAt(shown.id).filter((day) => {
        const av = availability[`${shown.id}:${day.date.slice(0, 7)}`];
        return av && checkDay(av, day).status === "PARTLY";
      })
    : [];
  // Every ticked pitch, so a clash on one you aren't looking at still shows.
  const clashing = d.pitches.filter(
    (p) => problemsOf(daysAt(p.id), byMonthOf(p.id)).length > 0,
  );
  const empty = d.pitches.filter((p) => !daysAt(p.id).length);
  // Playing days no pitch is asked for: no matches then.
  const uncovered = d.pitches.length
    ? days.filter((day) =>
        d.pitches.every((p) => offAt(p.id).includes(day.date)),
      )
    : [];
  const toggleDay = (pitchId: string, date: string) => {
    const off = offAt(pitchId);
    dispatch(
      setTournamentDraft({
        offDays: {
          ...d.offDays,
          [pitchId]: off.includes(date)
            ? off.filter((x) => x !== date)
            : [...off, date],
        },
      }),
    );
  };
  const { hours, hire } = budget(d);
  const min = est?.minPitches ?? null;
  // With pitches picked, the server runs the real scheduler on exactly those
  // pitches and their own days.
  const fits = est?.pickedFits ?? (min != null && d.pitches.length >= min);
  const finishWith = (n: number) =>
    est?.options.find((o) => o.pitches === n)?.finishAt ?? null;

  const toggle = (p: PickerPitch) =>
    dispatch(
      setTournamentDraft({
        pitches: pickedIds.includes(p.id)
          ? d.pitches.filter((x) => x.id !== p.id)
          : [
              ...d.pitches,
              {
                id: p.id,
                name: p.name,
                address: p.address,
                hirePerHour: p.hirePerHour,
              },
            ],
      }),
    );

  return (
    <Screen
      title="Create Tournament"
      top={<Steps n={2} />}
      footer={
        <ButtonPair
          top={0}
          left={<Outline title="Back" onPress={goBack} />}
          right={
            <Solid
              title="Next"
              disabled={
                !d.pitches.length ||
                !fits ||
                !!clashing.length ||
                !!empty.length
              }
              onPress={() => router.push("/tournaments/create/entry")}
            />
          }
        />
      }
    >
      <View
        style={{
          backgroundColor: c.block,
          borderRadius: px(30),
          padding: px(36),
          marginTop: px(40),
          gap: px(10),
        }}
      >
        {!est ? (
          loadingEstimate ? (
            <ActivityIndicator color={c.g} />
          ) : (
            <T s={26} c="#999">
              {errorEstimate ?? "Working out the schedule…"}
            </T>
          )
        ) : (
          <>
            <T s={32} w="600" c="#fff">
              {min
                ? `You need at least ${plural(min, "pitch", "pitches")}`
                : "Not enough time"}
            </T>
            <T s={26} c="#999" style={{ lineHeight: px(39) }}>
              {`${d.teamCount} teams · ${plural(est.totalMatches, "match", "matches")} · ${est.slotMin}-min slots (${d.matchLengthMin} min + changeover). `}
              {min ? (
                <>
                  {`With ${plural(min, "pitch", "pitches")} you finish at `}
                  <T s={26} w="600" c={c.g}>
                    {fTime(finishWith(min) ?? undefined)}
                  </T>
                  {d.pitches.length > min && finishWith(d.pitches.length)
                    ? `. With your ${d.pitches.length} you'd finish at ${fTime(finishWith(d.pitches.length)!)}.`
                    : "."}
                </>
              ) : (
                "It can't finish in time. Go back and allow more time or fewer teams."
              )}
            </T>
            {!!errorEstimate && (
              <T s={24} c={c.amber}>
                {errorEstimate}
              </T>
            )}
          </>
        )}
      </View>

      <PitchPicker city={d.city} picked={pickedIds} onToggle={toggle} />

      {!!shown && (
        <>
          <Section title="Pitch calendar" />
          {d.pitches.length > 1 && (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: px(14),
                marginBottom: px(24),
              }}
            >
              {d.pitches.map((p) => {
                const on = p.id === shown.id;
                const bad = clashing.some((x) => x.id === p.id);
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => setViewing(p.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    style={{
                      paddingHorizontal: px(24),
                      paddingVertical: px(12),
                      borderRadius: px(16),
                      borderWidth: px(3),
                      borderColor: bad ? c.red : on ? c.g : c.line,
                      backgroundColor: on ? c.mint : "transparent",
                    }}
                  >
                    <T s={25} w={on ? "600" : "400"}>
                      {bad
                        ? `${p.name} · clash`
                        : days.length > 1
                          ? `${p.name} · ${daysAt(p.id).length}/${days.length}`
                          : p.name}
                    </T>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          <PitchCalendar
            pitchName={shown.name}
            days={days}
            byMonth={byMonthOf(shown.id)}
            off={offAt(shown.id)}
            onToggle={
              days.length > 1 ? (date) => toggleDay(shown.id, date) : undefined
            }
          />
          {days.length > 1 && (
            <Note>
              {`Tap a day to take it off ${shown.name} (or put it back). ${shown.name} plays ${plural(daysAt(shown.id).length, "day", "days")}.`}
            </Note>
          )}
          {problems.map((x) => {
            const { title, text } = problemText(x);
            return (
              <View
                key={x.day.date}
                style={{
                  marginTop: px(24),
                  backgroundColor: c.redBg,
                  borderWidth: px(3),
                  borderColor: c.red,
                  borderRadius: px(20),
                  padding: px(26),
                  gap: px(6),
                }}
              >
                <T s={26} w="600">
                  {title}
                </T>
                <T s={24} c={c.sub}>
                  {text}
                </T>
                <View
                  style={{
                    flexDirection: "row",
                    gap: px(40),
                    marginTop: px(6),
                  }}
                >
                  {days.length > 1 && (
                    <T
                      s={25}
                      w="600"
                      c={c.gDeep}
                      accessibilityRole="button"
                      onPress={() => toggleDay(shown.id, x.day.date)}
                    >
                      {`Skip ${dayjs(x.day.date).format("ddd D")} here`}
                    </T>
                  )}
                  <T
                    s={25}
                    w="600"
                    c={c.gDeep}
                    accessibilityRole="button"
                    onPress={goBack}
                  >
                    Change hours
                  </T>
                </View>
              </View>
            );
          })}
          {!!partly.length && (
            <Note>
              {`${partly.map((x) => dayjs(x.date).format("ddd D")).join(", ")} ${partly.length === 1 ? "has" : "have"} other bookings at ${shown.name}, outside your hours, so they don't clash.`}
            </Note>
          )}
        </>
      )}

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: px(6),
          marginTop: px(18),
        }}
      >
        <T s={29}>
          Pitch hire ({hours} pitch-{hours === 1 ? "hour" : "hours"})
        </T>
        <T s={29} w="600">
          {naira(hire)}
        </T>
      </View>
      {!!uncovered.length && (
        <Note>
          {`No pitch on ${uncovered.map((x) => dayjs(x.date).format("ddd D")).join(", ")}, so no matches then.`}
        </Note>
      )}
      {!!empty.length && (
        <Note>
          {`${empty.map((p) => p.name).join(", ")} ${empty.length === 1 ? "has" : "have"} no days. Give it a day or untick it.`}
        </Note>
      )}
      {!!clashing.length && (
        <Note>
          {`Fix the clashes at ${clashing.map((p) => p.name).join(", ")} first: sending for approval would be refused.`}
        </Note>
      )}
      {!!est && !!d.pitches.length && est.pickedFits === false && (
        <Note>
          {
            "Every match doesn't fit on these pitches and days. Add a pitch, put a day back, or allow more hours."
          }
        </Note>
      )}
    </Screen>
  );
}
