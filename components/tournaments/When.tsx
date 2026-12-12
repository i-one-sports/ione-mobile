import React, { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import dayjs from "dayjs";
import { Feather } from "@expo/vector-icons";
import { TournamentCreateForm } from "@/components/typings/tournament";
import { setTournamentDraft } from "@/redux/reducers/tournaments";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  datesBetween,
  fMinutes,
  isPlayed,
  MAX_RANGE_DAYS,
  playingDays,
  TIME_OPTIONS,
} from "@/utils/tournament";
import { DateField, Label, Segmented, SelectField, Solid, T } from "./ui";

/** Monday first, as the design shows. 0 = Sunday. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const LETTER = ["S", "M", "T", "W", "T", "F", "S"];
const SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PLURAL = [
  "Sundays",
  "Mondays",
  "Tuesdays",
  "Wednesdays",
  "Thursdays",
  "Fridays",
  "Saturdays",
];

const ymd = (x: Date | dayjs.Dayjs) => dayjs(x).format("YYYY-MM-DD");

/** [5] → "Fridays", [6, 0] → "Sat & Sun", [1, 3, 5] → "Mon, Wed & Fri" */
const groupName = (weekdays: number[]) =>
  weekdays.length === 1
    ? PLURAL[weekdays[0]]
    : weekdays
        .map((w) => SHORT[w])
        .join(", ")
        .replace(/, ([^,]*)$/, " & $1");

/** "5 PM – 10 PM" */
const fRange = (start: number, end: number) =>
  `${fMinutes(start).replace(":00", "")} – ${fMinutes(end).replace(":00", "")}`;

interface Editing {
  /** The group's weekdays. */
  weekdays: number[];
  /** The ones the new hours apply to (all of them by default). */
  apply: number[];
  start: number;
  end: number;
}

// TL01 · When: one day, or a date range with its playing days and hours.
export default function When() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const d = useAppSelector((s) => s.tournaments.draft);
  const set = (change: Partial<TournamentCreateForm>) =>
    dispatch(setTournamentDraft(change));
  const [editing, setEditing] = useState<Editing | null>(null);

  const days = playingDays(d);

  const setWhen = (when: TournamentCreateForm["when"]) =>
    set({
      when,
      // A fresh range runs a week from the first date.
      ...(when === "RANGE" &&
        d.endDate <= d.date && {
          endDate: ymd(dayjs(d.date).add(6, "day")),
        }),
    });

  const setFrom = (x: Date) => {
    const date = ymd(x);
    const last = dayjs(date).add(MAX_RANGE_DAYS - 1, "day");
    const end = dayjs(d.endDate);
    set({
      date,
      endDate:
        end.isBefore(date) || d.when === "ONE"
          ? ymd(dayjs(date).add(d.when === "ONE" ? 0 : 6, "day"))
          : end.isAfter(last)
            ? ymd(last)
            : d.endDate,
    });
  };
  const setTo = (x: Date) => {
    const first = dayjs(d.date);
    const to = dayjs(x);
    const last = first.add(MAX_RANGE_DAYS - 1, "day");
    set({
      endDate: ymd(to.isBefore(first) ? first : to.isAfter(last) ? last : to),
    });
  };

  const toggleWeekday = (w: number) =>
    set({
      weekdays: d.weekdays.includes(w)
        ? d.weekdays.filter((x) => x !== w)
        : [...d.weekdays, w],
    });
  const everyDay = () =>
    set({ weekdays: d.weekdays.length === 7 ? [] : [...WEEK] });

  // Tap a date to play it or not, whatever its weekday says.
  const toggleDate = (date: string) => {
    const on = isPlayed(d, date);
    const added = d.addedDates.filter((x) => x !== date);
    const removed = d.removedDates.filter((x) => x !== date);
    const byWeekday = d.weekdays.includes(dayjs(date).day());
    set(
      on
        ? {
            addedDates: added,
            removedDates: byWeekday ? [...removed, date] : removed,
          }
        : {
            removedDates: removed,
            addedDates: byWeekday ? added : [...added, date],
          },
    );
  };

  // The weekdays being played, grouped by their hours.
  const playedWeekdays = WEEK.filter((w) =>
    days.some((x) => dayjs(x.date).day() === w),
  );
  const hoursOf = (w: number) => d.hours[w] ?? { start: d.start, end: d.end };
  const groups: { weekdays: number[]; start: number; end: number }[] = [];
  playedWeekdays.forEach((w) => {
    const h = hoursOf(w);
    const g = groups.find((x) => x.start === h.start && x.end === h.end);
    if (g) g.weekdays.push(w);
    else groups.push({ weekdays: [w], ...h });
  });

  const saveHours = () => {
    if (!editing) return;
    const hours = { ...d.hours };
    editing.apply.forEach((w) => {
      hours[w] = { start: editing.start, end: editing.end };
    });
    set({ hours });
    setEditing(null);
  };

  const range = datesBetween(d.date, d.endDate);
  const first = dayjs(d.date);
  const last = dayjs(d.endDate);
  const rangeText =
    first.month() === last.month()
      ? `${first.format("D")} – ${last.format("D MMM")}`
      : `${first.format("D MMM")} – ${last.format("D MMM")}`;

  return (
    <View style={{ gap: px(26) }}>
      <View>
        <Label>When</Label>
        <Segmented
          options={[
            { value: "ONE", label: "One day" },
            { value: "RANGE", label: "Date range" },
          ]}
          value={d.when}
          onChange={setWhen}
        />
      </View>

      {d.when === "ONE" ? (
        <>
          <DateField
            label="Date"
            icon
            value={first.toDate()}
            text={first.format("dddd, MMM D")}
            onChange={setFrom}
          />
          <Hours
            start={d.start}
            end={d.end}
            onChange={(start, end) => set({ start, end })}
          />
        </>
      ) : (
        <>
          <View style={{ flexDirection: "row", gap: px(24) }}>
            <View style={{ flex: 1 }}>
              <DateField
                label="From"
                value={first.toDate()}
                text={first.format("ddd, D MMM")}
                onChange={setFrom}
              />
            </View>
            <View style={{ flex: 1 }}>
              <DateField
                label="To"
                value={last.toDate()}
                text={last.format("ddd, D MMM")}
                onChange={setTo}
              />
            </View>
          </View>

          <View>
            <Label>Playing days</Label>
            <View style={{ flexDirection: "row", gap: px(14) }}>
              {WEEK.map((w) => {
                const on = d.weekdays.includes(w);
                return (
                  <TouchableOpacity
                    key={w}
                    onPress={() => toggleWeekday(w)}
                    accessibilityRole="checkbox"
                    accessibilityLabel={PLURAL[w]}
                    accessibilityState={{ checked: on }}
                    style={{
                      flex: 1,
                      height: px(84),
                      borderRadius: px(16),
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: on ? c.g : c.seg,
                    }}
                  >
                    <T s={28} w="700" c={on ? c.onG : c.sub}>
                      {LETTER[w]}
                    </T>
                  </TouchableOpacity>
                );
              })}
            </View>
            <T s={23} c={c.sub} style={{ marginTop: px(12) }}>
              {"Tap the days you play · or "}
              <T
                s={23}
                w="600"
                c={c.gDeep}
                accessibilityRole="button"
                onPress={everyDay}
              >
                {d.weekdays.length === 7 ? "clear" : "Every day"}
              </T>
            </T>
          </View>

          {!!groups.length && (
            <View>
              <Label>Hours</Label>
              <View style={{ gap: px(14) }}>
                {groups.map((g) => {
                  const key = g.weekdays.join("");
                  const open = editing?.weekdays.join("") === key;
                  return (
                    <View
                      key={key}
                      style={{
                        backgroundColor: c.card,
                        borderWidth: px(2),
                        borderColor: c.rowLine,
                        borderRadius: px(24),
                        paddingHorizontal: px(30),
                        paddingVertical: px(24),
                        gap: px(20),
                        shadowColor: "#000",
                        shadowOpacity: 0.04,
                        shadowRadius: 6,
                        shadowOffset: { width: 0, height: 2 },
                        elevation: 1,
                      }}
                    >
                      <View
                        style={{ flexDirection: "row", alignItems: "center" }}
                      >
                        <T s={28} w="600" style={{ flex: 1 }}>
                          {groupName(g.weekdays)}
                        </T>
                        <T s={27}>{fRange(g.start, g.end)}</T>
                        {!open && (
                          <T
                            s={27}
                            w="600"
                            c={c.gDeep}
                            accessibilityRole="button"
                            onPress={() =>
                              setEditing({
                                weekdays: g.weekdays,
                                apply: g.weekdays,
                                start: g.start,
                                end: g.end,
                              })
                            }
                            style={{ marginLeft: px(20) }}
                          >
                            Edit
                          </T>
                        )}
                      </View>
                      {open && editing && (
                        <>
                          <Hours
                            start={editing.start}
                            end={editing.end}
                            onChange={(start, end) =>
                              setEditing({ ...editing, start, end })
                            }
                          />
                          {g.weekdays.length > 1 && (
                            <View
                              style={{
                                flexDirection: "row",
                                flexWrap: "wrap",
                                alignItems: "center",
                                gap: px(14),
                              }}
                            >
                              <T s={24} c={c.sub}>
                                Apply to
                              </T>
                              {g.weekdays.map((w) => {
                                const on = editing.apply.includes(w);
                                return (
                                  <TouchableOpacity
                                    key={w}
                                    onPress={() =>
                                      setEditing({
                                        ...editing,
                                        apply: on
                                          ? editing.apply.filter((x) => x !== w)
                                          : [...editing.apply, w],
                                      })
                                    }
                                    accessibilityRole="checkbox"
                                    accessibilityState={{ checked: on }}
                                    style={{
                                      paddingHorizontal: px(22),
                                      paddingVertical: px(10),
                                      borderRadius: px(14),
                                      borderWidth: px(3),
                                      borderColor: on ? c.g : c.line,
                                      backgroundColor: on
                                        ? c.mintTag
                                        : "transparent",
                                    }}
                                  >
                                    <T s={24} w={on ? "600" : "400"}>
                                      {SHORT[w]}
                                    </T>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          )}
                          <Solid
                            title="Done"
                            disabled={
                              !editing.apply.length ||
                              editing.end <= editing.start
                            }
                            onPress={saveHours}
                          />
                        </>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <View
            style={{
              backgroundColor: c.mint,
              borderWidth: px(3),
              borderColor: c.g + "55",
              borderRadius: px(28),
              padding: px(32),
              gap: px(18),
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: px(16),
              }}
            >
              <T s={32} w="700" style={{ flex: 1 }}>
                {`${days.length} playing ${days.length === 1 ? "day" : "days"}`}
              </T>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: px(12),
                  backgroundColor: c.card,
                  borderRadius: 99,
                  paddingHorizontal: px(24),
                  paddingVertical: px(10),
                }}
              >
                <Feather name="calendar" size={px(28)} color={c.gDeep} />
                <T s={26} w="700" c={c.gDeep}>
                  {rangeText}
                </T>
              </View>
            </View>
            <T s={24} c={c.sub}>
              Tap a date to add or remove it
            </T>
            <View
              style={{ flexDirection: "row", flexWrap: "wrap", gap: px(12) }}
            >
              {range.map((date) => {
                const on = isPlayed(d, date);
                return (
                  <TouchableOpacity
                    key={date}
                    onPress={() => toggleDate(date)}
                    accessibilityRole="checkbox"
                    accessibilityLabel={dayjs(date).format("dddd D MMMM")}
                    accessibilityState={{ checked: on }}
                    style={{
                      width: px(96),
                      alignItems: "center",
                      paddingVertical: px(12),
                      borderRadius: px(18),
                      borderWidth: px(2),
                      borderColor: on ? c.g : c.line,
                      backgroundColor: on ? c.g : c.card,
                    }}
                  >
                    <T s={20} w="600" c={on ? c.onG : c.sub}>
                      {dayjs(date).format("ddd")}
                    </T>
                    <T s={30} w="700" c={on ? c.onG : c.ink}>
                      {dayjs(date).format("D")}
                    </T>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </>
      )}
    </View>
  );
}

/** Starts / Must finish by. */
function Hours({
  start,
  end,
  onChange,
}: {
  start: number;
  end: number;
  onChange: (start: number, end: number) => void;
}) {
  return (
    <View style={{ flexDirection: "row", gap: px(24) }}>
      <View style={{ flex: 1 }}>
        <SelectField
          label="Starts"
          value={String(start)}
          options={TIME_OPTIONS}
          onChange={(v) => {
            const s = Number(v);
            // Keep the finish after the start.
            onChange(s, end > s ? end : Math.min(s + 240, 23 * 60));
          }}
        />
      </View>
      <View style={{ flex: 1 }}>
        <SelectField
          label="Must finish by"
          value={String(end)}
          options={TIME_OPTIONS.filter((o) => Number(o.value) > start)}
          onChange={(v) => onChange(start, Number(v))}
        />
      </View>
    </View>
  );
}
