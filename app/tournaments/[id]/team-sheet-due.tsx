import React from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Note, Row, Screen, Section, T } from "@/components/tournaments/ui";
import {
  fClock,
  leftText,
  PushCard,
  TeamSheetCard,
  useTimeLeft,
} from "@/components/tournaments/Lineup";
import { lineupSample as S } from "@/constants/lineupSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";

// LU01 · Captain reminder: the team sheet is due 30 minutes before
// kick-off, and the captain is reminded until it's in. Sample data.
export default function TeamSheetDue() {
  const c = useTournamentColors();
  const { id, push } = useLocalSearchParams<{ id: string; push?: string }>();
  const { match, home, away } = S;
  const left = useTimeLeft(match.lineupDueAt);
  const kickOffMs = new Date(match.kickOff).getTime();
  const short = `${home.name.split(" ").pop()} v ${away.name.split(" ").pop()}`;

  const reminders = [
    { label: "When fixtures are published", at: match.publishedAt },
    { label: "24 hours before", at: kickOffMs - 24 * 3600000 },
    { label: "2 hours before", at: kickOffMs - 2 * 3600000 },
    { label: "45 minutes before", at: kickOffMs - 45 * 60000 },
  ].map((r) => ({ ...r, ms: new Date(r.at).getTime() - Date.now() }));

  return (
    <Screen title={S.tournament.name}>
      {push === "1" && (
        <View style={{ marginBottom: px(30) }}>
          <PushCard
            title={`Pick your team for ${short}`}
            text={`Team sheet due ${fClock(match.lineupDueAt)} · ${leftText(left)}`}
          />
        </View>
      )}

      <TeamSheetCard
        home={home.name}
        away={away.name}
        kickOff={match.kickOff}
        dueAt={match.lineupDueAt}
        onPick={() =>
          router.push({
            pathname: "/tournaments/[id]/match/[matchId]/lineup",
            params: { id: id ?? S.tournament._id, matchId: match._id },
          })
        }
      />

      <Section title="Reminders you'll get" top={44} />
      {reminders.map((r) => {
        const sent = r.ms <= 0;
        const now = Math.abs(r.ms) < 60000;
        return (
          <Row
            key={r.label}
            style={{ minHeight: px(96), marginBottom: px(12) }}
          >
            <T s={25} style={{ flex: 1 }}>
              {r.label}
            </T>
            {now ? (
              <T s={22} w="700" c={c.gDeep}>
                now
              </T>
            ) : sent ? (
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <Feather name="check" size={px(26)} color={c.gDeep} />
                <T s={22} c={c.gDeep}>
                  sent
                </T>
              </View>
            ) : (
              <T s={22} c={c.sub}>
                {fClock(new Date(r.at).toISOString())}
              </T>
            )}
          </Row>
        );
      })}
      <Note>Miss it and your last team sheet is used.</Note>
    </Screen>
  );
}
