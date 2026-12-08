import React, { ReactNode, useEffect, useState } from "react";
import { ActivityIndicator, Alert, TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Toast } from "toastify-react-native";
import {
  Banner,
  DateField,
  Note,
  Radio,
  Screen,
  Solid,
  T,
} from "@/components/tournaments/ui";
import {
  cancelTournament,
  extendEntries,
  fetchTournament,
} from "@/api/tournamentsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  fCountdown,
  fDayTime,
  naira,
  plural,
  showError,
} from "@/utils/tournament";

const TWO_HOURS = 2 * 3600 * 1000;

type Choice = "extend" | "cancel";

// T10 · Not full at deadline
export default function Deadline() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const teams = useAppSelector((s) => s.tournaments.teams[id]) ?? [];
  const { loadingAction } = useAppSelector((s) => s.tournaments);
  const [choice, setChoice] = useState<Choice>("extend");
  const [closeAt, setCloseAt] = useState<Date | null>(null);

  useEffect(() => {
    dispatch(fetchTournament(id));
  }, [dispatch, id]);

  if (!t)
    return (
      <Screen title="What next?">
        <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
      </Screen>
    );

  // Latest allowed: 2 hours before the first match.
  const latest = new Date(new Date(t.startsAt).getTime() - TWO_HOURS);
  const picked =
    closeAt ??
    new Date(Math.min(Date.now() + 24 * 3600 * 1000, latest.getTime()));
  const tooLate = picked.getTime() > latest.getTime();
  const past = picked.getTime() <= Date.now();
  const paying = teams.filter(
    (x) => (x.status === "FORMING" || x.status === "READY") && x.pool.paid > 0,
  );
  const refund = paying.reduce((sum, x) => sum + x.pool.paid, 0);
  const decideIn = t.decisionDeadline
    ? new Date(t.decisionDeadline).getTime() - Date.now()
    : 0;

  const extend = () =>
    dispatch(extendEntries({ id, closesAt: picked.toISOString() }))
      .unwrap()
      .then(() => {
        Toast.show({ type: "success", text1: "Entries are open again" });
        dispatch(fetchTournament(id));
        router.back();
      })
      .catch((e) => showError(e, "Couldn't extend the deadline"));

  const option = (
    value: Choice,
    title: string,
    text: string,
    extra?: ReactNode,
  ) => {
    const on = choice === value;
    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setChoice(value)}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        style={{
          flexDirection: "row",
          gap: px(30),
          borderWidth: px(3),
          borderRadius: px(26),
          borderColor: on ? c.g : c.line,
          backgroundColor: on ? c.row : c.card,
          padding: px(33),
        }}
      >
        <Radio on={on} />
        <View style={{ flex: 1 }}>
          <T s={32} w="600">
            {title}
          </T>
          <T s={26} c={c.sub} style={{ marginTop: px(6) }}>
            {text}
          </T>
          {on && extra}
        </View>
      </TouchableOpacity>
    );
  };

  const cancelAll = () =>
    Alert.alert(
      "Cancel this tournament?",
      "Everyone is refunded and the pitch bookings are released.",
      [
        { text: "Keep it", style: "cancel" },
        {
          text: "Cancel and refund",
          style: "destructive",
          onPress: () =>
            dispatch(
              cancelTournament({ id, reason: "Not enough teams entered" }),
            )
              .unwrap()
              .then(() => router.dismissTo("/(tabs)/tournaments"))
              .catch((e) => showError(e, "Couldn't cancel")),
        },
      ],
    );

  return (
    <Screen
      title="What next?"
      lines={[t.name, "Organiser view"]}
      bookmark
      banner={
        <Banner
          amber
          title={`Entries closed: ${t.teamsRegistered} of ${t.teamCount} teams`}
          text={
            decideIn > 0
              ? `Decide within ${fCountdown(decideIn)}, or it's cancelled and everyone is refunded`
              : `Not enough teams to start ${t.name}`
          }
        />
      }
    >
      <View style={{ gap: px(28), marginTop: px(38) }}>
        {option(
          "extend",
          "Extend the deadline",
          "Keep everyone's entry and give teams more time to join.",
          <View style={{ marginTop: px(22) }}>
            <DateField
              label="New closing date"
              icon
              value={picked}
              text={fDayTime(picked.toISOString())}
              onChange={setCloseAt}
            />
            <Note top={20}>
              {tooLate
                ? `Too late: entries must close by ${fDayTime(latest.toISOString())}, 2 hours before the first match.`
                : past
                  ? "Pick a time in the future."
                  : "At least 2 hours before the first match. Entrants are notified."}
            </Note>
          </View>,
        )}
        {option(
          "cancel",
          "Cancel and refund everyone",
          refund
            ? `${plural(paying.length, "team", "teams")} refunded ${naira(refund)} in total (card fees aren't refundable). Pitch bookings are released.`
            : "Nobody has paid yet. Pitch bookings are released.",
        )}
      </View>
      <Solid
        title={choice === "extend" ? "Extend deadline" : "Cancel and refund"}
        disabled={loadingAction || (choice === "extend" && (tooLate || past))}
        onPress={choice === "extend" ? extend : cancelAll}
        style={{ marginTop: px(48) }}
      />
    </Screen>
  );
}
