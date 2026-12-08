import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import {
  ButtonPair,
  goBack,
  Note,
  Outline,
  Screen,
  Solid,
  Steps,
  T,
} from "@/components/tournaments/ui";
import PitchPicker, { PickerPitch } from "@/components/tournaments/PitchPicker";
import { estimateTournament } from "@/api/tournamentsThunk";
import { setTournamentDraft } from "@/redux/reducers/tournaments";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  budget,
  fTime,
  naira,
  plural,
  toEstimatePayload,
} from "@/utils/tournament";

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
  const { hours, hire } = budget(d);
  const min = est?.minPitches ?? null;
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
    <Screen title="Create Tournament">
      <Steps n={2} />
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

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: px(6),
          marginTop: px(18),
        }}
      >
        <T s={29}>
          Pitch hire ({d.pitches.length} × {hours} {hours === 1 ? "hr" : "hrs"})
        </T>
        <T s={29} w="600">
          {naira(hire)}
        </T>
      </View>
      <Note>
        Each pitch owner approves the booking. You pay pitch owners directly;
        prices without a rate are agreed with the owner.
      </Note>
      <ButtonPair
        top={32}
        left={<Outline title="Back" onPress={goBack} />}
        right={
          <Solid
            title="Next"
            disabled={!min || d.pitches.length < min}
            onPress={() => router.push("/tournaments/create/entry")}
          />
        }
      />
    </Screen>
  );
}
