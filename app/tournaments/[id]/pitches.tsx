import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Toast } from "toastify-react-native";
import {
  Banner,
  ButtonPair,
  goBack,
  Note,
  Outline,
  Screen,
  Solid,
  T,
} from "@/components/tournaments/ui";
import PitchPicker from "@/components/tournaments/PitchPicker";
import {
  estimateTournament,
  fetchTournament,
  submitTournament,
  updateTournament,
} from "@/api/tournamentsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { plural, showError } from "@/utils/tournament";

// Organiser: a pitch owner declined, so the tournament is back in draft.
// Swap pitches and send it for approval again.
export default function ChangePitches() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const { estimate: est, loadingAction } = useAppSelector((s) => s.tournaments);
  const [picked, setPicked] = useState<string[] | null>(null);

  useEffect(() => {
    dispatch(fetchTournament(id));
  }, [dispatch, id]);

  // Start from the pitches that weren't declined.
  const declined =
    t?.pitches
      .filter((p) => p.status === "DECLINED")
      .map((p) => p.locationId) ?? [];
  const chosen =
    picked ??
    t?.pitches
      .filter((p) => p.status !== "DECLINED")
      .map((p) => p.locationId) ??
    [];

  // How many pitches the schedule needs, from the server.
  const estimateKey = t
    ? JSON.stringify({
        format: t.format,
        teamCount: t.teamCount,
        ...(t.groups && { groups: t.groups }),
        thirdPlaceMatch: t.thirdPlaceMatch,
        matchLengthMin: t.matchLengthMin,
        changeoverMin: t.changeoverMin,
        days: t.days.map(({ date, startTime, mustFinishBy }) => ({
          date,
          startTime,
          mustFinishBy,
        })),
        ...(chosen.length && { pitchCount: chosen.length }),
      })
    : null;
  useEffect(() => {
    if (estimateKey) dispatch(estimateTournament(JSON.parse(estimateKey)));
  }, [dispatch, estimateKey]);

  if (!t)
    return (
      <Screen title="Change Pitches">
        <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
      </Screen>
    );

  if (t.status !== "DRAFT")
    return (
      <Screen title="Change Pitches" lines={[t.name]}>
        <Note top={60}>
          {"Pitches can only be changed while the tournament is a draft."}
        </Note>
      </Screen>
    );

  const min = est?.minPitches ?? null;
  const declinedNames = t.pitches
    .filter((p) => p.status === "DECLINED")
    .map((p) => p.name);

  const toggle = (locationId: string) =>
    setPicked(
      chosen.includes(locationId)
        ? chosen.filter((x) => x !== locationId)
        : [...chosen, locationId],
    );

  const send = async () => {
    try {
      await dispatch(
        updateTournament({ id, changes: { pitchIds: chosen } }),
      ).unwrap();
      await dispatch(submitTournament(id)).unwrap();
      Toast.show({
        type: "success",
        text1: "Sent for approval",
        text2: "Entries open once every pitch owner approves.",
      });
      router.back();
    } catch (e) {
      showError(e, "Couldn't send it");
    }
  };

  return (
    <Screen title="Change Pitches" lines={[t.name]}>
      {!!declinedNames.length && (
        <View style={{ marginTop: px(34) }}>
          <Banner
            amber
            title={`${declinedNames.join(", ")} declined`}
            text="Pick another pitch, then send it for approval again."
          />
        </View>
      )}
      {min != null && (
        <T s={27} c={c.sub} style={{ marginTop: px(30) }}>
          {`The schedule needs at least ${plural(min, "pitch", "pitches")}. You've picked ${chosen.length}.`}
        </T>
      )}

      <PitchPicker
        city={t.city}
        picked={chosen}
        declined={declined}
        onToggle={(p) => toggle(p.id)}
      />

      <Note>
        Owners who already approved don&apos;t need to approve again. Only the
        new pitches are sent for approval.
      </Note>
      <ButtonPair
        top={32}
        left={<Outline title="Back" onPress={goBack} />}
        right={
          <Solid
            title="Send for approval"
            disabled={
              loadingAction ||
              !chosen.length ||
              (min != null && chosen.length < min)
            }
            onPress={send}
          />
        }
      />
    </Screen>
  );
}
