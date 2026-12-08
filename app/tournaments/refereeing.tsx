import React, { useCallback } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Toast } from "toastify-react-native";
import {
  ButtonPair,
  Note,
  Outline,
  Pill,
  Row,
  Screen,
  Section,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import {
  fetchMyTournamentRefereeing,
  respondTournamentRefereeInvite,
} from "@/api/tournamentsThunk";
import { MyTournamentRefereeing } from "@/components/typings/tournament";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { fDay, showError, statusLabel } from "@/utils/tournament";

// Tournament refereeing: invites to answer, and the pitches I referee (or
// hold the phone for, when a guest referees on it).
export default function Refereeing() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const me = useAppSelector((s) => s.auth.user?._id);
  const { myRefereeing, loadingMyRefereeing, loadingAction } = useAppSelector(
    (s) => s.tournaments,
  );

  useFocusEffect(
    useCallback(() => {
      dispatch(fetchMyTournamentRefereeing());
    }, [dispatch]),
  );

  const isMine = (r: MyTournamentRefereeing) =>
    (typeof r.user === "string" ? r.user : r.user?._id) === me;
  const invites = myRefereeing.filter(
    (r) => r.status === "INVITED" && r.mode === "OWN_PHONE" && isMine(r),
  );
  const accepted = myRefereeing.filter((r) => r.status === "ACCEPTED");

  const respond = (r: MyTournamentRefereeing, accept: boolean) =>
    dispatch(respondTournamentRefereeInvite({ refereeId: r._id, accept }))
      .unwrap()
      .then(() => {
        Toast.show({
          type: "success",
          text1: accept ? "You're refereeing" : "Invite declined",
          text2: accept
            ? `${r.pitchName ?? "Pitch"} · ${r.tournament?.name ?? ""}`
            : undefined,
        });
        dispatch(fetchMyTournamentRefereeing());
      })
      .catch((e) => showError(e, "Couldn't answer the invite"));

  // The fixtures: tap a match on your pitch to record it.
  const open = (r: MyTournamentRefereeing) =>
    router.push({
      pathname: "/tournaments/[id]",
      params: { id: r.tournament?._id ?? r.tournamentId, tab: "Fixtures" },
    });

  return (
    <Screen title="Refereeing">
      {loadingMyRefereeing && !myRefereeing.length ? (
        <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
      ) : !invites.length && !accepted.length ? (
        <Note top={80}>
          {
            "No tournament refereeing yet. Invites from organisers show up here."
          }
        </Note>
      ) : null}

      {!!invites.length && <Section title="Invites" top={40} />}
      {invites.map((r) => (
        <View
          key={r._id}
          style={{
            backgroundColor: c.row,
            borderRadius: px(30),
            padding: px(33),
            marginBottom: px(24),
          }}
        >
          <T s={31} w="600">
            {r.tournament?.name ?? "Tournament"}
          </T>
          <T s={25} c={c.sub}>
            {r.pitchName ?? "Pitch"}
            {r.tournament ? ` · ${fDay(r.tournament.startsAt)}` : ""}
          </T>
          <Note top={10}>
            {
              "You referee every match on this pitch on your own phone. Players in the tournament can't referee it."
            }
          </Note>
          <ButtonPair
            top={22}
            left={<Outline title="Decline" onPress={() => respond(r, false)} />}
            right={
              <Solid
                title="Accept"
                disabled={loadingAction}
                onPress={() => respond(r, true)}
              />
            }
          />
        </View>
      ))}

      {!!accepted.length && <Section title="Refereeing" top={40} />}
      {accepted.map((r) => (
        <TouchableOpacity
          key={r._id}
          onPress={() => open(r)}
          accessibilityRole="button"
        >
          <Row style={{ minHeight: px(130) }}>
            <View style={{ flex: 1 }}>
              <T s={30} w="600" numberOfLines={1}>
                {r.tournament?.name ?? "Tournament"}
              </T>
              <T s={24} c={c.sub} numberOfLines={1}>
                {r.pitchName ?? "Pitch"}
                {r.tournament ? ` · ${fDay(r.tournament.startsAt)}` : ""}
                {r.mode === "CAPTAIN_DEVICE"
                  ? ` · ${r.guestName ?? "Guest"} on your phone`
                  : ""}
              </T>
            </View>
            {r.tournament?.status === "LIVE" ? (
              <Tag text="LIVE" dark />
            ) : (
              <Pill
                text={
                  r.tournament ? statusLabel[r.tournament.status] : "Accepted"
                }
              />
            )}
          </Row>
        </TouchableOpacity>
      ))}
    </Screen>
  );
}
