import React from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import dayjs from "dayjs";
import { PitchAvailability } from "@/components/typings/tournament";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { PlayingDay } from "@/utils/tournament";
import {
  checkDay,
  DayCheck,
  fOpening,
  fSpan,
  monthsOf,
} from "@/utils/pitchAvailability";
import { T } from "./ui";

const HEAD = ["M", "T", "W", "T", "F", "S", "S"];

export interface DayProblem {
  day: PlayingDay;
  check: DayCheck;
  av: PitchAvailability;
}

/** Playing days that clash or fall outside the pitch's opening hours. */
export function problemsOf(
  days: PlayingDay[],
  byMonth: Record<string, PitchAvailability | undefined>,
): DayProblem[] {
  return days.flatMap((day) => {
    const av = byMonth[day.date.slice(0, 7)];
    if (!av) return [];
    const check = checkDay(av, day);
    return check.status === "CLASH" || check.status === "CLOSED"
      ? [{ day, check, av }]
      : [];
  });
}

/** "Sun 27 Dec clashes with a session 2–4 PM" + what to do about it. */
export function problemText({ day, check, av }: DayProblem) {
  const date = dayjs(day.date).format("ddd D MMM");
  if (check.status === "CLOSED")
    return {
      title: `${date} is outside the pitch's hours`,
      text: `It's open ${fOpening(av)}. Change that day's hours.`,
    };
  const what = check.clashes
    .map(
      (b) =>
        `a ${b.kind === "SESSION" ? "session" : "tournament"} ${fSpan(b.start, b.end)}`,
    )
    .join(" and ");
  return {
    title: `${date} clashes with ${what}`,
    text: check.gap
      ? `Change that day's hours, or ask for ${fSpan(check.gap.start, check.gap.end)} only.`
      : "Change that day's hours, drop the day, or pick another pitch.",
  };
}

// TL02 · A pitch's calendar for the playing days: free, partly booked, clash.
export default function PitchCalendar({
  pitchName,
  days,
  byMonth,
  off = [],
  onToggle,
}: {
  pitchName: string;
  /** Every playing day of the tournament. */
  days: PlayingDay[];
  /** Availability by "YYYY-MM"; undefined while it loads. */
  byMonth: Record<string, PitchAvailability | undefined>;
  /** Playing days this pitch isn't asked for. */
  off?: string[];
  /** Tap a playing day to take it off this pitch, or put it back. */
  onToggle?: (date: string) => void;
}) {
  const c = useTournamentColors();
  const playing = new Map(days.map((d) => [d.date, d]));
  const tone = {
    FREE: { bg: c.mint, line: c.g },
    PARTLY: { bg: c.amberBg, line: c.amber },
    CLASH: { bg: c.redBg, line: c.red },
    CLOSED: { bg: c.redBg, line: c.red },
    PAST: { bg: c.seg, line: c.line },
  };

  return (
    <View style={{ gap: px(30) }}>
      {monthsOf(days).map((month) => {
        const av = byMonth[month];
        const first = dayjs(`${month}-01`);
        // Monday-first grid: blanks before the 1st.
        const lead = (first.day() + 6) % 7;
        const cells: (string | null)[] = [
          ...Array<null>(lead).fill(null),
          ...Array.from({ length: first.daysInMonth() }, (_, i) =>
            first.add(i, "day").format("YYYY-MM-DD"),
          ),
        ];
        while (cells.length % 7) cells.push(null);
        const weeks = Array.from({ length: cells.length / 7 }, (_, i) =>
          cells.slice(i * 7, i * 7 + 7),
        );
        return (
          <View key={month}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "baseline",
                marginBottom: px(14),
              }}
            >
              <T s={28} w="600">
                {first.format("MMMM")}
              </T>
              <T s={22} c={c.sub}>
                {`Your playing days at ${pitchName}`}
              </T>
            </View>
            <View style={{ flexDirection: "row", marginBottom: px(8) }}>
              {HEAD.map((h, i) => (
                <T
                  key={i}
                  s={22}
                  c={c.sub}
                  style={{ flex: 1, textAlign: "center" }}
                >
                  {h}
                </T>
              ))}
            </View>
            {!av ? (
              <ActivityIndicator
                color={c.g}
                style={{ marginVertical: px(40) }}
              />
            ) : (
              weeks.map((week, w) => (
                <View
                  key={w}
                  style={{
                    flexDirection: "row",
                    gap: px(8),
                    marginBottom: px(8),
                  }}
                >
                  {week.map((date, i) => {
                    const day = date ? playing.get(date) : undefined;
                    const skipped = !!day && off.includes(day.date);
                    const t =
                      day && !skipped ? tone[checkDay(av, day).status] : null;
                    return (
                      <TouchableOpacity
                        key={i}
                        disabled={!day || !onToggle}
                        onPress={() => day && onToggle?.(day.date)}
                        accessibilityRole={
                          day && onToggle ? "button" : undefined
                        }
                        accessibilityLabel={
                          day
                            ? `${dayjs(day.date).format("ddd D MMM")}, ${skipped ? "not at" : "at"} ${pitchName}`
                            : undefined
                        }
                        style={{
                          flex: 1,
                          height: px(62),
                          borderRadius: px(12),
                          alignItems: "center",
                          justifyContent: "center",
                          borderWidth: date ? px(3) : 0,
                          borderStyle: skipped ? "dashed" : "solid",
                          borderColor: skipped ? c.sub : (t?.line ?? c.line),
                          backgroundColor: t?.bg ?? "transparent",
                        }}
                      >
                        {date && (
                          <T
                            s={23}
                            w={day && !skipped ? "700" : "400"}
                            c={day && !skipped ? c.ink : c.sub}
                            style={
                              skipped
                                ? { textDecorationLine: "line-through" }
                                : undefined
                            }
                          >
                            {dayjs(date).date()}
                          </T>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))
            )}
          </View>
        );
      })}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: px(26) }}>
        {[
          ["Free", c.g],
          ["Partly booked", c.amber],
          ["Clash", c.red],
          ...(onToggle ? [["Not at this pitch", c.sub]] : []),
        ].map(([label, color]) => (
          <View
            key={label}
            style={{ flexDirection: "row", alignItems: "center", gap: px(8) }}
          >
            <View
              style={{
                width: px(16),
                height: px(16),
                borderRadius: px(3),
                backgroundColor: color,
              }}
            />
            <T s={22} c={c.sub}>
              {label}
            </T>
          </View>
        ))}
      </View>
    </View>
  );
}
