import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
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
import {
  fetchFixtures,
  fetchMyTeam,
  fetchTournament,
} from "@/api/tournamentsThunk";
import { TeamSide } from "@/components/typings/tournament";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { nextSheetDue } from "@/utils/tournament";

const HOUR = 3600000;

// LU01 · Captain reminder: the team sheet is due 30 minutes before
// kick-off, and the captain is reminded until it's in. Opens on matchId, or
// on the captain's next match still missing a sheet. ?push=1 also shows the
// notification as the phone does.
export default function TeamSheetDue() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id, matchId, push } = useLocalSearchParams<{
    id: string;
    matchId?: string;
    push?: string;
  }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const fixtures = useAppSelector((s) => s.tournaments.fixtures[id]);
  const myTeam = useAppSelector((s) => s.tournaments.myTeam[id]);

  useEffect(() => {
    if (!t) dispatch(fetchTournament(id));
    dispatch(fetchFixtures(id));
    dispatch(fetchMyTeam(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, id]);

  const list = fixtures?.fixtures ?? t?.fixtures ?? [];
  const match = matchId
    ? list.find((f) => f._id === matchId)
    : nextSheetDue(list, myTeam?._id);
  const left = useTimeLeft(match?.lineupDueAt ?? new Date().toISOString());

  if (!t || !fixtures || myTeam === undefined)
    return (
      <Screen title="Team sheet">
        <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
      </Screen>
    );

  const mySide: TeamSide | undefined =
    match?.teamOne?._id === myTeam?._id
      ? "teamOne"
      : match?.teamTwo?._id === myTeam?._id
        ? "teamTwo"
        : undefined;
  if (!match || !mySide || !match.teamOne || !match.teamTwo)
    return (
      <Screen title={t.name}>
        <Note top={60}>No team sheet is due for your team right now.</Note>
      </Screen>
    );

  const home = match[mySide]!.name;
  const away = match[mySide === "teamOne" ? "teamTwo" : "teamOne"]!.name;
  const status = match.lineupStatus?.[mySide] ?? "MISSING";
  const kickOffMs = new Date(match.slotStart).getTime();
  const short = `${home.split(" ").pop()} v ${away.split(" ").pop()}`;

  // Sent once each while the sheet isn't in; the first when the schedule
  // was published (or when a knockout team became known).
  const reminders = [
    { label: "When fixtures are published", at: null },
    { label: "24 hours before", at: kickOffMs - 24 * HOUR },
    { label: "2 hours before", at: kickOffMs - 2 * HOUR },
    { label: "45 minutes before", at: kickOffMs - 0.75 * HOUR },
  ].map((r) => ({ ...r, ms: r.at === null ? -1 : r.at - Date.now() }));

  const pick = () =>
    router.push({
      pathname: "/tournaments/[id]/match/[matchId]/lineup",
      params: { id, matchId: match._id },
    });

  return (
    <Screen title={t.name}>
      {push === "1" && (
        <View style={{ marginBottom: px(30) }}>
          <PushCard
            title={`Pick your team for ${short}`}
            text={`Team sheet due ${fClock(match.lineupDueAt)} · ${leftText(left)}`}
          />
        </View>
      )}

      {status === "MISSING" ? (
        <TeamSheetCard
          home={home}
          away={away}
          kickOff={match.slotStart}
          dueAt={match.lineupDueAt}
          onPick={pick}
        />
      ) : (
        <Note top={20}>
          {status === "FINAL"
            ? "Your team sheet is final. No more reminders."
            : `Your team sheet is in. You can change it until ${fClock(match.lineupDueAt)}; no more reminders.`}
        </Note>
      )}

      <Section title="Reminders you'll get" top={44} />
      {reminders.map((r) => {
        const sent = r.ms <= 0;
        const now = r.at !== null && Math.abs(r.ms) < 60000;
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
            ) : status !== "MISSING" ? (
              <T s={22} c={c.sub}>
                not needed
              </T>
            ) : (
              <T s={22} c={c.sub}>
                {fClock(new Date(r.at!).toISOString())}
              </T>
            )}
          </Row>
        );
      })}
      <Note>
        Miss it and your last team sheet is used (for your first match, the
        squad in order).
      </Note>
    </Screen>
  );
}
