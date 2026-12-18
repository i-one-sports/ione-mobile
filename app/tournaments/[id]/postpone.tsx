import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import dayjs from "dayjs";
import {
  Banner,
  DateField,
  Field,
  Note,
  Section,
  Segmented,
  SelectField,
  Screen,
  Solid,
  T,
} from "@/components/tournaments/ui";
import {
  fetchFixtures,
  fetchTournament,
  postponeTournamentMatches,
} from "@/api/tournamentsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  Fixture,
  PostponeInput,
  PostponeResult,
} from "@/components/typings/tournament";
import {
  atMinute,
  fDayTime,
  fMinutes,
  fTime,
  hhmm,
  minutesOf,
  plural,
  sideName,
  TIME_OPTIONS,
} from "@/utils/tournament";

type Mode = "day" | "matches";

const dayOf = (iso: string) => dayjs(iso).format("YYYY-MM-DD");
const fDate = (date: string) => dayjs(date).format("ddd D MMM");
/** A kick-off rounded down to the half hour, as minutes of the day. */
const halfHourOf = (iso: string) => {
  const d = dayjs(iso);
  return d.hour() * 60 + (d.minute() >= 30 ? 30 : 0);
};
const LATEST = 23 * 60;
/** The half-hour choices, plus the current value if it's off the grid
 * (a pitch booked from 7:15, say), so the field never shows raw minutes. */
const timeOptions = (current: number) =>
  TIME_OPTIONS.some((o) => Number(o.value) === current)
    ? TIME_OPTIONS
    : [
        ...TIME_OPTIONS,
        { value: String(current), label: fMinutes(current) },
      ].sort((a, b) => Number(a.value) - Number(b.value));

// Organiser: move a whole day's unplayed matches, or picked ones, to
// another day (rain, a pitch problem, teams asking for Saturday). Each
// match keeps its pitch and order. ?date= preselects a day, ?matchId= a
// match (opens on "Picked matches").
export default function Postpone() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const params = useLocalSearchParams<{
    id: string;
    date?: string;
    matchId?: string;
  }>();
  const id = params.id;
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const all = useAppSelector((s) => s.tournaments.fixtures[id]?.fixtures);
  const { loadingAction } = useAppSelector((s) => s.tournaments);

  const [mode, setMode] = useState<Mode>(params.matchId ? "matches" : "day");
  const [fromDate, setFromDate] = useState<string | null>(params.date ?? null);
  const [picked, setPicked] = useState<string[]>(
    params.matchId ? [params.matchId] : [],
  );
  const [toDate, setToDate] = useState<Date | null>(null);
  const [start, setStart] = useState<number | null>(null);
  const [finish, setFinish] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PostponeResult | null>(null);

  useEffect(() => {
    dispatch(fetchTournament(id));
    dispatch(fetchFixtures(id));
  }, [dispatch, id]);

  if (!t || !all)
    return (
      <Screen title="Postpone matches">
        <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
      </Screen>
    );

  if (result) return <Done result={result} onDone={() => router.back()} />;

  // Only matches that haven't started can move, grouped by day.
  const unplayed = all
    .filter((f) => f.status === "SCHEDULED")
    .sort((a, b) => a.slotStart.localeCompare(b.slotStart));
  const days = [...new Set(unplayed.map((f) => dayOf(f.slotStart)))];
  const onDay = (date: string) =>
    unplayed.filter((f) => dayOf(f.slotStart) === date);

  // The server only moves matches while the tournament is on.
  if (t.status !== "SCHEDULED" && t.status !== "LIVE")
    return (
      <Screen title="Postpone matches" lines={[t.name]}>
        <Note top={40}>
          {t.status === "COMPLETED"
            ? "This tournament is finished, so its matches can't be moved."
            : "Matches can be moved once the schedule is published."}
        </Note>
      </Screen>
    );

  if (!unplayed.length)
    return (
      <Screen title="Postpone matches" lines={[t.name]}>
        <Note top={40}>
          {
            "Every match has started or finished, so there's nothing left to move."
          }
        </Note>
      </Screen>
    );

  const from = fromDate && days.includes(fromDate) ? fromDate : days[0];
  const moving =
    mode === "day"
      ? onDay(from)
      : unplayed.filter((f) => picked.includes(f._id));
  const first = moving[0];

  // Each match keeps its pitch: does every one of those pitches already
  // have the new day? Then its booked hours apply and no finish is needed.
  const bookingIds = [...new Set(moving.map((f) => f.pitch.bookingId))];

  // Where they go. Default: the next day those pitches are already booked,
  // after today; else the day after they're on, but never in the past.
  const today = dayjs().format("YYYY-MM-DD");
  const leaving = first ? dayOf(first.slotStart) : from;
  const bookedAhead = t.pitches
    .filter((p) => bookingIds.includes(p.bookingId))
    .flatMap((p) => p.days)
    .filter((d) => d.status === "APPROVED" && d.date > today)
    .map((d) => d.date)
    .filter((d) => d !== leaving)
    .sort()[0];
  const dayAfter = dayjs(leaving).add(1, "day").format("YYYY-MM-DD");
  const tomorrow = dayjs().add(1, "day").format("YYYY-MM-DD");
  const target =
    toDate ??
    dayjs(bookedAhead ?? (dayAfter > today ? dayAfter : tomorrow)).toDate();
  const to = dayjs(target).format("YYYY-MM-DD");

  const held = bookingIds.map((b) => {
    const pitch = t.pitches.find((p) => p.bookingId === b);
    const day = pitch?.days.find(
      (d) => d.date === to && d.status === "APPROVED",
    );
    return { name: pitch?.name ?? "the pitch", day };
  });
  const missing = held.filter((h) => !h.day);
  const needFinish = missing.length > 0;
  const heldDay = held.find((h) => h.day)?.day;

  const startAt =
    start ??
    (heldDay
      ? minutesOf(heldDay.startTime)
      : first
        ? halfHourOf(first.slotStart)
        : 18 * 60);
  const finishAt = finish ?? Math.min(startAt + 180, LATEST);

  const sameDay = mode === "day" && to === from;
  const past = atMinute(to, startAt).isBefore(dayjs());
  const badFinish = needFinish && finishAt <= startAt;
  const outside = held.find(
    (h) =>
      h.day &&
      (startAt < minutesOf(h.day.startTime) ||
        startAt >= minutesOf(h.day.mustFinishBy)),
  );
  const problem = !moving.length
    ? mode === "day"
      ? "No unplayed matches that day."
      : "Tick the matches to move."
    : sameDay
      ? "Pick a different day from the one they're on."
      : past
        ? "That start time has already passed."
        : badFinish
          ? "The finish has to be after the start."
          : outside?.day
            ? `${outside.name} is booked ${fMinutes(minutesOf(outside.day.startTime))} – ${fMinutes(minutesOf(outside.day.mustFinishBy))} that day. Start inside those hours.`
            : null;

  const toggle = (matchId: string) =>
    setPicked((p) =>
      p.includes(matchId) ? p.filter((x) => x !== matchId) : [...p, matchId],
    );

  const send = () => {
    const body: PostponeInput = {
      ...(mode === "day" ? { fromDate: from } : { matchIds: picked }),
      toDate: to,
      startTime: hhmm(startAt),
      ...(needFinish && { mustFinishBy: hhmm(finishAt) }),
      ...(reason.trim() && { reason: reason.trim() }),
    };
    setError(null);
    dispatch(postponeTournamentMatches({ id, ...body }))
      .unwrap()
      .then((r) => {
        setResult(r);
        dispatch(fetchFixtures(id));
        dispatch(fetchTournament(id));
      })
      .catch((e) =>
        setError(
          (e as { msg?: string })?.msg ??
            "Couldn't postpone. Check your connection and try again.",
        ),
      );
  };

  const confirm = () =>
    Alert.alert(
      `Postpone ${plural(moving.length, "match", "matches")}?`,
      `They move to ${fDate(to)} from ${fMinutes(startAt)}. Players, referees and the pitch owner are told.`,
      [
        { text: "Not yet", style: "cancel" },
        { text: "Postpone", onPress: send },
      ],
    );

  const matchRow = (f: Fixture) => {
    const on = picked.includes(f._id);
    return (
      <TouchableOpacity
        key={f._id}
        onPress={() => toggle(f._id)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: on }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: px(24),
          paddingVertical: px(22),
          borderBottomWidth: px(2),
          borderBottomColor: c.line,
        }}
      >
        <Feather
          name={on ? "check-square" : "square"}
          size={px(40)}
          color={on ? c.gDeep : c.sub}
        />
        <View style={{ flex: 1 }}>
          <T s={28} w="600" numberOfLines={1}>
            {`${sideName(f, "teamOne", all)} v ${sideName(f, "teamTwo", all)}`}
          </T>
          <T s={24} c={c.sub} numberOfLines={1}>
            {`${fTime(f.slotStart)} · ${f.pitch.name} · ${f.label.split(" · ")[0]}`}
          </T>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Screen
      title="Postpone matches"
      lines={[t.name]}
      footer={
        <Solid
          title={
            moving.length
              ? `Postpone ${plural(moving.length, "match", "matches")}`
              : "Pick matches"
          }
          disabled={!!problem || loadingAction}
          onPress={confirm}
        />
      }
    >
      <Segmented
        options={[
          { label: "A whole day", value: "day" },
          { label: "Picked matches", value: "matches" },
        ]}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setError(null);
        }}
      />

      {mode === "day" ? (
        <View style={{ marginTop: px(32) }}>
          <SelectField
            label="Move every unplayed match on"
            value={from}
            options={days.map((d) => ({
              value: d,
              label: `${fDate(d)} · ${plural(onDay(d).length, "match", "matches")}`,
            }))}
            onChange={setFromDate}
          />
          <Note>
            Matches that have started or finished stay where they are.
          </Note>
        </View>
      ) : (
        days.map((d) => (
          <View key={d}>
            <Section title={fDate(d)} top={32} />
            {onDay(d).map(matchRow)}
          </View>
        ))
      )}

      <Section title="Move them to" top={44} />
      <View style={{ gap: px(26) }}>
        <DateField
          label="New day"
          icon
          value={target}
          text={dayjs(target).format("ddd D MMM YYYY")}
          onChange={(d) => {
            setToDate(d);
            // New day, new hours: drop picks made for the old one.
            setStart(null);
            setFinish(null);
          }}
        />
        <SelectField
          label="Start from"
          value={String(startAt)}
          options={timeOptions(startAt)}
          onChange={(v) => setStart(Number(v))}
        />
        {needFinish && (
          <SelectField
            label="Must finish by"
            value={String(finishAt)}
            options={timeOptions(finishAt).filter(
              (o) => Number(o.value) > startAt,
            )}
            onChange={(v) => setFinish(Number(v))}
          />
        )}
      </View>
      <Note>
        {needFinish
          ? `${missing.map((m) => m.name).join(" and ")} ${missing.length === 1 ? "isn't" : "aren't"} booked on ${fDate(to)}. This adds the day to ${missing.length === 1 ? "its" : "their"} booking.`
          : heldDay
            ? `Booked ${fMinutes(minutesOf(heldDay.startTime))} – ${fMinutes(minutesOf(heldDay.mustFinishBy))} that day.`
            : ""}
      </Note>

      <View style={{ marginTop: px(32) }}>
        <Field
          label="Reason (optional)"
          placeholder="e.g. Rain, or teams asked for Saturday"
          value={reason}
          onChangeText={setReason}
          maxLength={200}
        />
      </View>

      {!!(problem && moving.length) && <Note top={28}>{problem}</Note>}
      {!!error && (
        <View
          style={{
            marginTop: px(28),
            backgroundColor: c.redBg,
            borderWidth: px(3),
            borderColor: c.red,
            borderRadius: px(20),
            padding: px(24),
            gap: px(6),
          }}
        >
          <T s={26} w="600">
            {"Couldn't postpone"}
          </T>
          <T s={24} c={c.sub}>
            {error}
          </T>
        </View>
      )}
    </Screen>
  );
}

/** What happened: new times, days added or given back, referees to call. */
function Done({
  result,
  onDone,
}: {
  result: PostponeResult;
  onDone: () => void;
}) {
  const c = useTournamentColors();
  const { moved, newDay, releasedDays, callReferees } = result;
  const day = moved[0] ? fDate(dayOf(moved[0].slotStart)) : "";
  return (
    <Screen
      title="Postponed"
      onBack={onDone}
      footer={<Solid title="Done" onPress={onDone} />}
      banner={
        <Banner
          title={`${plural(moved.length, "match", "matches")} moved to ${day}`}
          text="Players, referees and the pitch owner have been told."
        />
      }
    >
      <Section title="New times" top={8} />
      {moved.map((m) => (
        <View
          key={m.matchId}
          style={{
            paddingVertical: px(20),
            borderBottomWidth: px(2),
            borderBottomColor: c.line,
          }}
        >
          <T s={28} w="600" numberOfLines={1}>
            {m.label}
          </T>
          <T s={25} c={c.sub}>
            {`${fDayTime(m.from)}  →  ${fDayTime(m.slotStart)}`}
          </T>
        </View>
      ))}

      {!!newDay && (
        <>
          <Section title="Day added" />
          <T s={27}>
            {`${fDate(newDay.date)}, ${fMinutes(minutesOf(newDay.startTime))} – ${fMinutes(minutesOf(newDay.mustFinishBy))} at ${newDay.pitchName}.`}
          </T>
        </>
      )}

      {!!releasedDays.length && (
        <>
          <Section title="Given back to the pitch" />
          {releasedDays.map((d) => (
            <T key={`${d.bookingId}-${d.date}`} s={27}>
              {`${fDate(d.date)} at ${d.pitchName}`}
            </T>
          ))}
          <Note>
            No match is left there, so the pitch is free for sessions again and
            the owner has been told.
          </Note>
        </>
      )}

      {!!callReferees.length && (
        <>
          <Section title="Tell these referees" />
          <Note top={0}>
            {"They referee without an account, so they don't get notices."}
          </Note>
          {callReferees.map((r) => (
            <View
              key={`${r.phone}-${r.pitchName}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(20),
                paddingVertical: px(20),
                borderBottomWidth: px(2),
                borderBottomColor: c.line,
              }}
            >
              <View style={{ flex: 1 }}>
                <T s={28} w="600">
                  {`${r.name} · ${r.pitchName}`}
                </T>
                <T s={24} c={c.sub}>
                  {r.relayedTo
                    ? `${r.relayedTo.name} was asked to pass it on`
                    : r.phone}
                </T>
              </View>
              <TouchableOpacity
                onPress={() => Linking.openURL(`tel:${r.phone}`)}
                accessibilityRole="button"
                accessibilityLabel={`Call ${r.name}`}
                hitSlop={10}
              >
                <Feather name="phone" size={px(40)} color={c.gDeep} />
              </TouchableOpacity>
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}
