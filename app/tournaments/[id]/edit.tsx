import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Toast } from "toastify-react-native";
import {
  DateField,
  Field,
  goBack,
  Label,
  Note,
  Row,
  Screen,
  Section,
  SelectField,
  Solid,
  T,
  TrophyIcon,
} from "@/components/tournaments/ui";
import {
  cancelTournament,
  fetchTournament,
  updateTournament,
} from "@/api/tournamentsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import dayjs from "dayjs";
import {
  atMinute,
  commas,
  EDITABLE_STATUSES,
  fDayTime,
  hhmm,
  minutesOf,
  TIME_OPTIONS,
  PrizeInput,
  prizeInputOf,
  prizeOf,
  prizeProblem,
  showError,
} from "@/utils/tournament";

const TWO_HOURS = 2 * 3600 * 1000;

// Organiser: name, description and prize until play starts. While it's a
// draft (e.g. a pitch owner declined) also the date, times and when entries
// close. Cancelling refunds everyone.
export default function EditTournament() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const { loadingAction } = useAppSelector((s) => s.tournaments);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [prize, setPrize] = useState<PrizeInput>({
    champions: "",
    runnersUp: "",
    third: "",
  });
  // Draft only: the (single) day and entries closing.
  const [date, setDate] = useState("");
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [closesAt, setClosesAt] = useState("");

  useEffect(() => {
    if (!t) dispatch(fetchTournament(id));
  }, [dispatch, id, t]);

  // Start from what's saved.
  const loaded = !!t;
  useEffect(() => {
    if (!t) return;
    setName(t.name);
    setDescription(t.description ?? "");
    setPrize(prizeInputOf(t.prize));
    const day = t.days[0];
    if (day) {
      setDate(day.date);
      setStart(minutesOf(day.startTime));
      setEnd(minutesOf(day.mustFinishBy));
    }
    setClosesAt(t.entry.closesAt);
    // Only when the tournament first arrives, not on every live update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  if (!t)
    return (
      <Screen title="Edit Tournament">
        <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
      </Screen>
    );

  if (!EDITABLE_STATUSES.includes(t.status))
    return (
      <Screen title="Edit Tournament" lines={[t.name]}>
        <Note top={60}>
          {"Play has started, so the tournament can't be changed any more."}
        </Note>
      </Screen>
    );

  // Dates can only change in a draft, and here only for a one-day
  // tournament. A range keeps its days (cancel and create again to change).
  const editDates = t.status === "DRAFT" && t.days.length === 1;
  const day = t.days[0];
  const kickOff = date ? atMinute(date, start).valueOf() : 0;
  const closes = new Date(closesAt).getTime();
  const datesChanged =
    editDates &&
    (date !== day?.date ||
      hhmm(start) !== day?.startTime ||
      hhmm(end) !== day?.mustFinishBy);
  const closesChanged =
    editDates && closes !== new Date(t.entry.closesAt).getTime();

  const problem = !name.trim()
    ? "Give the tournament a name"
    : editDates && end <= start
      ? "It must finish after it starts"
      : editDates && closes > kickOff - TWO_HOURS
        ? "Entries must close at least 2 hours before kick-off"
        : editDates && closes <= Date.now()
          ? "Entries must close in the future"
          : prizeProblem(prize);

  const save = () =>
    dispatch(
      updateTournament({
        id,
        changes: {
          name: name.trim(),
          description: description.trim(),
          prize: prizeOf(prize),
          // Every pitch moves to the new day (pitches replace the bookings).
          ...(datesChanged && {
            pitches: t.pitches
              .filter((p) => p.status !== "DECLINED")
              .map((p) => ({
                locationId: p.locationId,
                days: [
                  { date, startTime: hhmm(start), mustFinishBy: hhmm(end) },
                ],
              })),
          }),
          ...((datesChanged || closesChanged) && {
            entry: { ...t.entry, closesAt: new Date(closesAt).toISOString() },
          }),
        },
      }),
    )
      .unwrap()
      .then(() => {
        Toast.show({ type: "success", text1: "Saved" });
        goBack();
      })
      .catch((e) => showError(e, "Couldn't save"));

  const cancel = () =>
    Alert.alert(
      "Cancel this tournament?",
      "Every team is refunded and the pitch bookings are released. This can't be undone.",
      [
        { text: "Keep it", style: "cancel" },
        {
          text: "Cancel and refund",
          style: "destructive",
          onPress: () =>
            dispatch(
              cancelTournament({ id, reason: "Cancelled by the organiser" }),
            )
              .unwrap()
              .then(() => {
                Toast.show({ type: "success", text1: "Tournament cancelled" });
                router.dismissTo("/(tabs)/tournaments");
              })
              .catch((e) => showError(e, "Couldn't cancel")),
        },
      ],
    );

  const prizeRow = (label: string, key: keyof PrizeInput, color: string) => (
    <Row style={{ minHeight: px(87) }}>
      <TrophyIcon size={42} color={color} />
      <T s={30} style={{ flex: 1, marginLeft: px(28) }}>
        {label}
      </T>
      <T s={29} w="600">
        ₦
      </T>
      <TextInput
        accessibilityLabel={`${label} prize in naira`}
        value={prize[key]}
        onChangeText={(v) => setPrize((p) => ({ ...p, [key]: commas(v) }))}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor={c.sub}
        style={{
          padding: 0,
          minWidth: px(60),
          textAlign: "right",
          color: c.ink,
          fontWeight: "600",
          fontSize: px(29),
        }}
      />
    </Row>
  );

  return (
    <Screen title="Edit Tournament" lines={[t.name]}>
      <View style={{ gap: px(26), marginTop: px(36) }}>
        <Field
          label="Tournament name"
          value={name}
          onChangeText={setName}
          maxLength={80}
        />
        <View>
          <Label>Description</Label>
          <TextInput
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={1000}
            placeholder="Rules, kit colours, what to bring…"
            placeholderTextColor={c.sub + "90"}
            style={{
              minHeight: px(200),
              borderWidth: px(3),
              borderColor: c.line,
              borderRadius: px(20),
              padding: px(28),
              color: c.ink,
              fontSize: px(29),
              textAlignVertical: "top",
            }}
          />
        </View>
      </View>

      {editDates && (
        <>
          <Section title="Date and entries" />
          <View style={{ gap: px(26) }}>
            <DateField
              label="Date"
              icon
              value={atMinute(date, start).toDate()}
              text={atMinute(date, start).format("dddd, MMM D")}
              onChange={(x) => setDate(dayjs(x).format("YYYY-MM-DD"))}
            />
            <View style={{ flexDirection: "row", gap: px(24) }}>
              <View style={{ flex: 1 }}>
                <SelectField
                  label="Starts"
                  value={String(start)}
                  options={TIME_OPTIONS}
                  onChange={(v) => setStart(Number(v))}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SelectField
                  label="Must finish by"
                  value={String(end)}
                  options={TIME_OPTIONS.filter((o) => Number(o.value) > start)}
                  onChange={(v) => setEnd(Number(v))}
                />
              </View>
            </View>
            <DateField
              label="Entries close"
              value={new Date(closesAt)}
              text={fDayTime(closesAt)}
              onChange={(x) => setClosesAt(x.toISOString())}
            />
          </View>
          <Note>
            {datesChanged
              ? "A new date or time asks every pitch owner to approve again, and the schedule is checked again."
              : "At least 2 hours before kick-off."}
          </Note>
        </>
      )}

      <Section title="Prizes" />
      {prizeRow("Champions", "champions", c.gDeep)}
      {prizeRow("Runners-up", "runnersUp", c.sub)}
      {prizeRow("Third place", "third", c.sub)}
      <Note top={0}>
        {problem ??
          (editDates
            ? "Pitches are changed from the tournament screen. Teams and the entry fee stay as they are."
            : "Dates, pitches, teams and the entry fee are fixed once sent for approval.")}
      </Note>

      <Solid
        title="Save changes"
        disabled={!!problem || loadingAction}
        onPress={save}
        style={{ marginTop: px(36) }}
      />
      <T
        s={27}
        w="600"
        c={c.red}
        accessibilityRole="button"
        onPress={cancel}
        style={{ textAlign: "center", marginTop: px(44) }}
      >
        Cancel tournament
      </T>
    </Screen>
  );
}
