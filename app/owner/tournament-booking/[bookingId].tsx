import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, TouchableOpacity, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import dayjs from "dayjs";
import { Toast } from "toastify-react-native";
import {
  ButtonPair,
  Field,
  goBack,
  KV,
  Note,
  Outline,
  Screen,
  SelectField,
  Sheet,
  Solid,
  T,
} from "@/components/tournaments/ui";
import {
  decideTournamentBooking,
  declineTournamentBooking,
  fetchOwnerTournamentBookings,
} from "@/api/tournamentsThunk";
import {
  BookingDayDecision,
  TournamentPitchDay,
} from "@/components/typings/tournament";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  fMinutes,
  hhmm,
  minutesOf,
  naira,
  plural,
  showError,
  TIME_OPTIONS,
} from "@/utils/tournament";

/** "14:00", "17:00" → "2–5 PM" style, via fMinutes. */
const fClock = (from: string, to: string) =>
  `${fMinutes(minutesOf(from))} – ${fMinutes(minutesOf(to))}`;
const fDate = (date: string) => dayjs(date).format("ddd D MMM");

// TL03 · The pitch owner answers each day asked at their pitch: approve,
// decline (with a reason), or suggest other hours (TL04). Every day still
// waiting is answered in one send.
export default function TournamentBooking() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const {
    ownerBookings,
    loadingOwnerBookings,
    errorOwnerBookings,
    loadingAction,
  } = useAppSelector((s) => s.tournaments);
  const b = ownerBookings.find((x) => x.bookingId === bookingId);

  const [answers, setAnswers] = useState<Record<string, BookingDayDecision>>(
    {},
  );
  // The day a sheet is open for.
  const [suggesting, setSuggesting] = useState<TournamentPitchDay | null>(null);
  const [declining, setDeclining] = useState<TournamentPitchDay | null>(null);
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    dispatch(fetchOwnerTournamentBookings());
  }, [dispatch]);

  if (!b)
    return (
      <Screen title="Tournament Request">
        <View style={{ alignItems: "center", paddingVertical: px(120) }}>
          {loadingOwnerBookings ? (
            <ActivityIndicator color={c.g} />
          ) : (
            <T s={28} c={c.sub}>
              {errorOwnerBookings ?? "This booking request is no longer open."}
            </T>
          )}
        </View>
      </Screen>
    );

  const waiting = b.days.filter((d) => d.status === "PENDING");
  const canAnswer =
    b.tournament.status === "PENDING_PITCH_APPROVAL" && waiting.length > 0;
  const count = (kind: BookingDayDecision["decision"]) =>
    waiting.filter((d) => answers[d.date]?.decision === kind).length;
  const left = waiting.length - Object.keys(answers).length;

  const set = (answer: BookingDayDecision) =>
    setAnswers((a) => ({ ...a, [answer.date]: answer }));
  const approveAll = () =>
    setAnswers(
      Object.fromEntries(
        waiting.map((d) => [d.date, { date: d.date, decision: "APPROVE" }]),
      ),
    );

  const openSuggest = (d: TournamentPitchDay) => {
    const prev = answers[d.date];
    setFrom(
      String(
        minutesOf(prev?.decision === "SUGGEST" ? prev.startTime : d.startTime),
      ),
    );
    setUntil(
      String(
        minutesOf(
          prev?.decision === "SUGGEST" ? prev.mustFinishBy : d.mustFinishBy,
        ),
      ),
    );
    setSuggesting(d);
  };
  const openDecline = (d: TournamentPitchDay) => {
    const prev = answers[d.date];
    setReason(prev?.decision === "DECLINE" ? (prev.reason ?? "") : "");
    setDeclining(d);
  };

  const fromMin = Number(from);
  const untilMin = Number(until);
  const sameAsAsked =
    !!suggesting &&
    hhmm(fromMin) === suggesting.startTime &&
    hhmm(untilMin) === suggesting.mustFinishBy;
  const suggestProblem = !suggesting
    ? null
    : untilMin <= fromMin
      ? "Until must be after From"
      : sameAsAsked
        ? "Pick hours different from what was asked"
        : null;

  const send = () =>
    dispatch(
      decideTournamentBooking({
        bookingId: b.bookingId,
        days: waiting.map((d) => answers[d.date]),
      }),
    )
      .unwrap()
      .then((res) => {
        Toast.show({
          type: "success",
          text1: "Answer sent",
          text2:
            res.tournamentStatus === "OPEN"
              ? "The tournament is open for entries."
              : "The organiser has been told.",
        });
        dispatch(fetchOwnerTournamentBookings());
        goBack();
      })
      .catch((e) => showError(e, "Couldn't send your answer"));

  const declineAll = () =>
    Alert.alert(
      "Decline every day?",
      "Those hours are freed on your calendar. The organiser can ask another pitch.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Decline all",
          style: "destructive",
          onPress: () =>
            dispatch(declineTournamentBooking({ bookingId: b.bookingId }))
              .unwrap()
              .then(() => {
                Toast.show({ type: "success", text1: "Request declined" });
                goBack();
              })
              .catch((e) => showError(e, "Couldn't decline")),
        },
      ],
    );

  const dayLine = (d: TournamentPitchDay) => {
    const a = answers[d.date];
    if (a?.decision === "DECLINE")
      return {
        text: a.reason ? `Declined · ${a.reason}` : "Declined",
        color: c.red,
      };
    if (a?.decision === "SUGGEST")
      return {
        text: `You suggested ${fClock(a.startTime, a.mustFinishBy)}`,
        color: c.amber,
      };
    switch (d.status) {
      case "APPROVED":
        return {
          text: `Approved · ${fClock(d.startTime, d.mustFinishBy)}`,
          color: c.gDeep,
        };
      case "DECLINED":
        return {
          text: d.declineReason ? `Declined · ${d.declineReason}` : "Declined",
          color: c.red,
        };
      case "SUGGESTED":
        return {
          text: `You suggested ${fClock(d.startTime, d.mustFinishBy)} · waiting for the organiser`,
          color: c.amber,
        };
      case "RELEASED":
        return {
          text: "Released · matches moved to another day, free for sessions",
          color: c.sub,
        };
      default:
        return { text: fClock(d.startTime, d.mustFinishBy), color: c.sub };
    }
  };

  const Choice = ({
    on,
    icon,
    tone,
    label,
    onPress,
  }: {
    on: boolean;
    icon: "check" | "x" | "rotate-ccw";
    tone: string;
    label: string;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      hitSlop={6}
      style={{
        width: px(62),
        height: px(62),
        borderRadius: px(12),
        backgroundColor: on ? tone : c.seg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Feather
        name={icon}
        size={px(30)}
        color={on ? (tone === c.red ? "#fff" : "#000") : c.sub}
      />
    </TouchableOpacity>
  );

  return (
    <Screen
      title="Tournament Request"
      lines={[`${b.tournament.name} · ${b.pitch.name}`]}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginTop: px(10),
          marginBottom: px(16),
        }}
      >
        <T s={30} w="600">
          {`${plural(b.days.length, "day", "days")} requested`}
        </T>
        {canAnswer && (
          <T
            s={26}
            w="600"
            c={c.gDeep}
            accessibilityRole="button"
            onPress={approveAll}
          >
            Approve all
          </T>
        )}
      </View>

      {b.days.map((d) => {
        const line = dayLine(d);
        const a = answers[d.date]?.decision;
        const open = canAnswer && d.status === "PENDING";
        return (
          <View
            key={d.date}
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: c.row,
              borderBottomWidth: px(3),
              borderBottomColor: c.rowLine,
              paddingHorizontal: px(26),
              paddingVertical: px(20),
              marginBottom: px(14),
              gap: px(14),
            }}
          >
            <View style={{ flex: 1, gap: px(4) }}>
              <T s={28} w="600">
                {fDate(d.date)}
              </T>
              <T s={23} c={line.color}>
                {line.text}
              </T>
            </View>
            {open && (
              <>
                <Choice
                  on={a === "APPROVE"}
                  icon="check"
                  tone={c.g}
                  label={`Approve ${fDate(d.date)}`}
                  onPress={() => set({ date: d.date, decision: "APPROVE" })}
                />
                <Choice
                  on={a === "DECLINE"}
                  icon="x"
                  tone={c.red}
                  label={`Decline ${fDate(d.date)}`}
                  onPress={() => openDecline(d)}
                />
                <Choice
                  on={a === "SUGGEST"}
                  icon="rotate-ccw"
                  tone={c.amber}
                  label={`Suggest other hours on ${fDate(d.date)}`}
                  onPress={() => openSuggest(d)}
                />
              </>
            )}
          </View>
        );
      })}

      <View
        style={{
          backgroundColor: c.row,
          borderRadius: px(24),
          paddingHorizontal: px(30),
          paddingVertical: px(12),
          marginTop: px(16),
        }}
      >
        <KV
          strong
          label="Pitch hire"
          value={
            b.hireTotal != null ? naira(b.hireTotal) : "Agree with organiser"
          }
          color={c.gDeep}
        />
      </View>

      <Note top={20}>
        {canAnswer
          ? "Approving holds those hours only. Declined days and the rest of each day stay free for your normal bookings. The organiser pays you for the hire directly."
          : b.tournament.status === "PENDING_PITCH_APPROVAL"
            ? "You've answered every day. The organiser decides on any hours you suggested."
            : "This request is closed."}
      </Note>

      {canAnswer && (
        <ButtonPair
          top={30}
          left={<Outline title="Decline all" onPress={declineAll} />}
          right={
            <Solid
              title={
                left > 0
                  ? `Answer ${plural(left, "more day", "more days")}`
                  : `Send ${count("APPROVE")} ✓ · ${count("DECLINE")} ✕ · ${count("SUGGEST")} ⟲`
              }
              disabled={left > 0 || loadingAction}
              onPress={send}
            />
          }
        />
      )}

      {/* TL04 · Suggest other hours for one day */}
      <Sheet
        visible={!!suggesting}
        title="Suggest other hours"
        onClose={() => setSuggesting(null)}
      >
        {suggesting && (
          <>
            <T s={25} c={c.sub}>
              {`${fDate(suggesting.date)} · asked for ${fClock(suggesting.startTime, suggesting.mustFinishBy)}`}
            </T>
            <View
              style={{ flexDirection: "row", gap: px(20), marginTop: px(24) }}
            >
              <View style={{ flex: 1 }}>
                <SelectField
                  label="From"
                  value={from}
                  options={TIME_OPTIONS}
                  onChange={setFrom}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SelectField
                  label="Until"
                  value={until}
                  options={TIME_OPTIONS}
                  onChange={setUntil}
                />
              </View>
            </View>
            <Note top={16}>
              {suggestProblem ??
                "Only these hours stay held. The organiser can accept them or drop this day at your pitch."}
            </Note>
            <ButtonPair
              top={26}
              left={
                <Outline title="Cancel" onPress={() => setSuggesting(null)} />
              }
              right={
                <Solid
                  title="Suggest"
                  disabled={!!suggestProblem}
                  onPress={() => {
                    const d = suggesting;
                    set({
                      date: d.date,
                      decision: "SUGGEST",
                      startTime: hhmm(fromMin),
                      mustFinishBy: hhmm(untilMin),
                    });
                    setSuggesting(null);
                  }}
                />
              }
            />
          </>
        )}
      </Sheet>

      {/* Decline one day, with an optional reason for the organiser */}
      <Sheet
        visible={!!declining}
        title={declining ? `Decline ${fDate(declining.date)}?` : ""}
        onClose={() => setDeclining(null)}
      >
        {declining && (
          <>
            <Field
              label="Reason (optional)"
              value={reason}
              onChangeText={setReason}
              placeholder="e.g. Christmas Day"
              maxLength={300}
            />
            <Note top={16}>
              The day is freed on your calendar. The organiser sees the reason.
            </Note>
            <ButtonPair
              top={26}
              left={
                <Outline title="Cancel" onPress={() => setDeclining(null)} />
              }
              right={
                <Solid
                  title="Decline day"
                  onPress={() => {
                    const d = declining;
                    set({
                      date: d.date,
                      decision: "DECLINE",
                      ...(reason.trim() && { reason: reason.trim() }),
                    });
                    setDeclining(null);
                  }}
                />
              }
            />
          </>
        )}
      </Sheet>
    </Screen>
  );
}
