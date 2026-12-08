import React, { useEffect } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Toast } from "toastify-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ButtonPair,
  goBack,
  KV,
  Line,
  Note,
  Outline,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import {
  approveTournamentBooking,
  declineTournamentBooking,
  fetchOwnerTournamentBookings,
} from "@/api/tournamentsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { fDay, fWindowLong, naira, showError } from "@/utils/tournament";

// T05 · Pitch owner approves
export default function TournamentBooking() {
  const c = useTournamentColors();
  const { bottom } = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const {
    ownerBookings,
    loadingOwnerBookings,
    errorOwnerBookings,
    loadingAction,
  } = useAppSelector((s) => s.tournaments);
  const b = ownerBookings.find((x) => x.bookingId === bookingId);

  useEffect(() => {
    dispatch(fetchOwnerTournamentBookings());
  }, [dispatch]);

  const days = b?.tournament.days ?? [];
  const hours = days.reduce(
    (sum, d) =>
      sum +
      (new Date(d.endsAt).getTime() - new Date(d.startsAt).getTime()) / 3600000,
    0,
  );
  const decide = (approve: boolean) =>
    b &&
    (approve
      ? dispatch(approveTournamentBooking(b.bookingId)).unwrap()
      : dispatch(declineTournamentBooking({ bookingId: b.bookingId })).unwrap()
    )
      .then(() => {
        Toast.show({
          type: "success",
          text1: approve ? "Booking approved" : "Booking declined",
        });
        goBack();
      })
      .catch((e) => showError(e, "Couldn't save your answer"));

  return (
    <View style={{ flex: 1, justifyContent: "flex-end" }}>
      <Pressable
        onPress={goBack}
        accessibilityLabel="Close"
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: "rgba(0,0,0,0.42)",
        }}
      />
      <View
        style={{
          backgroundColor: c.card,
          borderTopLeftRadius: px(54),
          borderTopRightRadius: px(54),
          paddingHorizontal: px(48),
          paddingTop: px(30),
          paddingBottom: bottom + px(30),
        }}
      >
        <View
          style={{
            alignSelf: "center",
            width: px(132),
            height: px(9),
            borderRadius: px(5),
            backgroundColor: c.chip,
            marginBottom: px(58),
          }}
        />
        {!b ? (
          <View style={{ alignItems: "center", paddingVertical: px(80) }}>
            {loadingOwnerBookings ? (
              <ActivityIndicator color={c.g} />
            ) : (
              <T s={28} c={c.sub}>
                {errorOwnerBookings ??
                  "This booking request is no longer open."}
              </T>
            )}
          </View>
        ) : (
          <>
            <View style={{ alignItems: "center", gap: px(16) }}>
              <Tag text="PITCH OWNER" />
              <T s={40} w="600">
                Tournament booking request
              </T>
              <T s={26} c={c.sub}>
                An organiser wants to use your pitch
              </T>
            </View>
            <View
              style={{
                backgroundColor: c.row,
                borderRadius: px(30),
                paddingHorizontal: px(33),
                paddingVertical: px(22),
                marginTop: px(38),
              }}
            >
              <KV label="Tournament" value={b.tournament.name} />
              <KV label="Pitch" value={b.pitch.name} />
              {days.map((d) => (
                <KV
                  key={d.date}
                  label={fDay(d.startsAt)}
                  value={fWindowLong(d.startsAt, d.endsAt)}
                />
              ))}
              <Line m={8} />
              <KV
                strong
                label={`Pitch hire (${Math.round(hours * 10) / 10} hrs)`}
                value={
                  b.hireTotal != null
                    ? naira(b.hireTotal)
                    : "Agree with organiser"
                }
                color={c.gDeep}
              />
            </View>
            <Note top={22}>
              {b.status === "PENDING"
                ? "The time is blocked on your calendar once you approve. The organiser pays you for the hire directly. If the tournament is cancelled, the time is released."
                : `You ${b.status === "APPROVED" ? "approved" : "declined"} this request.`}
            </Note>
            {b.status === "PENDING" && (
              <ButtonPair
                left={<Outline title="Decline" onPress={() => decide(false)} />}
                right={
                  <Solid
                    title="Approve"
                    disabled={loadingAction}
                    onPress={() => decide(true)}
                  />
                }
              />
            )}
          </>
        )}
      </View>
    </View>
  );
}
