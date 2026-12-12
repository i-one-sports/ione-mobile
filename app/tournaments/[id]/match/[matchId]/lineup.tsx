import React, { useEffect, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Toast } from "toastify-react-native";
import {
  ButtonPair,
  goBack,
  Note,
  Outline,
  Row,
  Screen,
  Solid,
  T,
} from "@/components/tournaments/ui";
import {
  fClock,
  MatchStrip,
  PitchView,
  PlayerLine,
  SheetPlayer,
  shortLabel,
  toSheetPlayer,
  useTimeLeft,
} from "@/components/tournaments/Lineup";
import {
  fetchMyLineup,
  fetchTournamentMatch,
  submitLineup,
} from "@/api/tournamentsThunk";
import { RejectValue } from "@/components/typings/api";
import { Lineup as Sheet, TeamSide } from "@/components/typings/tournament";
import useTournamentStream from "@/hooks/useTournamentStream";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { plural, showError } from "@/utils/tournament";

const other = (side: TeamSide): TeamSide =>
  side === "teamOne" ? "teamTwo" : "teamOne";

const sourceNote = (sheet: Sheet) =>
  sheet.source === "AUTO_LAST"
    ? "Filled in from your last team sheet: you didn't send one in time."
    : sheet.source === "AUTO_SQUAD"
      ? "Filled in from your squad order: you didn't send one in time."
      : null;

// LU02 · Pick the team sheet: exactly playersPerSide starters on the
// pitch, and any of the rest on the bench (subs are optional).
// LU03 · Team sheet in: both teams are told; editable until the deadline
// (dueAt, 30 minutes before kick-off), read-only after it.
export default function Lineup() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id, matchId } = useLocalSearchParams<{
    id: string;
    matchId: string;
  }>();
  const data = useAppSelector((s) => s.tournaments.myLineup[matchId]);
  const fixture = useAppSelector((s) => s.tournaments.matches[matchId]);
  const { loadingMyLineup, errorMyLineup, loadingAction } = useAppSelector(
    (s) => s.tournaments,
  );

  const [starters, setStarters] = useState<string[]>([]);
  const [subs, setSubs] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  // Which load the draft was last filled from.
  const [filledFrom, setFilledFrom] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchMyLineup({ id, matchId }));
    if (!fixture) dispatch(fetchTournamentMatch(matchId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, id, matchId]);

  // Sheets lock at the deadline, or when the referee kicks off early.
  useTournamentStream(id, true, (event) => {
    if (event === "lineups.locked" || event === "schedule.shifted")
      dispatch(fetchMyLineup({ id, matchId }));
  });

  // Fill the draft from the server's sheet: on load, and after a submit.
  // No sheet yet: start empty and open the picker.
  const sheetKey = data
    ? `${data.matchId}:${data.lineup?.submittedAt ?? "none"}:${data.status}`
    : null;
  useEffect(() => {
    if (!data || sheetKey === filledFrom) return;
    setStarters(data.lineup?.starters.map((p) => p._id) ?? []);
    setSubs(data.lineup?.subs.map((p) => p._id) ?? []);
    setEditing(!data.lineup);
    setSelected(null);
    setFilledFrom(sheetKey);
  }, [data, sheetKey, filledFrom]);

  const left = useTimeLeft(data?.dueAt ?? new Date().toISOString());

  if (!data)
    return (
      <Screen title="Team Sheet">
        {loadingMyLineup || !errorMyLineup ? (
          <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
        ) : (
          <Note top={60}>{errorMyLineup}</Note>
        )}
      </Screen>
    );

  const n = data.playersPerSide;
  const locked = data.status === "FINAL" || !!data.lineup?.locked || left <= 0;
  const people = new Map<string, SheetPlayer>();
  [
    ...data.squad,
    ...(data.lineup?.starters ?? []),
    ...(data.lineup?.subs ?? []),
  ].forEach((p) => people.set(p._id, toSheetPlayer(p)));
  const byId = (pid: string) =>
    people.get(pid) ?? { _id: pid, name: "Player", position: "" };

  const squad = data.squad.map(toSheetPlayer);
  const onPitch = starters.map(byId);
  const others = squad.filter((p) => !starters.includes(p._id));
  const bench = subs.map(byId);
  const notPicked = others.filter((p) => !subs.includes(p._id));
  const room = starters.length < n;
  const due = fClock(data.dueAt);

  const start = (pid: string) => {
    if (!room) return;
    setStarters((x) => [...x, pid]);
    setSubs((x) => x.filter((s) => s !== pid));
    setSelected(null);
  };
  const toggleBench = (pid: string) =>
    setSubs((x) =>
      x.includes(pid) ? x.filter((s) => s !== pid) : [...x, pid],
    );
  const takeOff = (p: SheetPlayer | null) => {
    if (!p) {
      if (selected) start(selected);
      return;
    }
    setStarters((x) => x.filter((s) => s !== p._id));
    setSelected(p._id);
  };
  const submit = async () => {
    if (room) {
      const more = n - starters.length;
      Toast.show({
        type: "info",
        text1: `Pick ${plural(more, "more starter", "more starters")}`,
        text2: `${n} start; the bench is optional.`,
      });
      return;
    }
    try {
      await dispatch(submitLineup({ id, matchId, starters, subs })).unwrap();
      // The answer refills the draft and closes the picker.
    } catch (e) {
      showError(e, "Couldn't send your team sheet");
      // Locked in the meantime: show what the server has.
      if ((e as RejectValue)?.details?.code === "LINEUP_LOCKED")
        dispatch(fetchMyLineup({ id, matchId }));
    }
  };

  const mine = fixture?.[data.side]?.name ?? "Your team";
  const theirs = fixture?.[other(data.side)]?.name ?? "Opponent";
  const strip = (
    <MatchStrip
      home={mine}
      away={theirs}
      line={[
        shortLabel(data.label),
        dayjs(data.slotStart).format("ddd D MMM"),
        fClock(data.slotStart),
        fixture?.pitch.name,
      ]
        .filter(Boolean)
        .join(" · ")}
    />
  );

  if (!editing || locked) {
    const auto = data.lineup && sourceNote(data.lineup);
    return (
      <Screen title="Team Sheet">
        {strip}
        <View
          style={{
            borderWidth: px(3),
            borderColor: c.bannerLine,
            backgroundColor: c.banner,
            borderRadius: px(24),
            padding: px(26),
            marginTop: px(26),
            gap: px(6),
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <T s={28} w="600">
              {locked ? "Final team sheet" : "Team sheet in"}
            </T>
            <Feather
              name={locked ? "lock" : "check"}
              size={px(30)}
              color={c.gDeep}
            />
          </View>
          <T s={24} c={c.sub}>
            {locked
              ? "It's locked now. If someone doesn't turn up, the referee can swap them for a sub."
              : `Both teams have been notified. You can still change it until ${due}.`}
          </T>
          {!!auto && (
            <T s={24} c={c.sub}>
              {auto}
            </T>
          )}
        </View>
        {data.lineup ? (
          <>
            <View style={{ marginTop: px(26) }}>
              <PitchView starters={onPitch} playersPerSide={n} />
            </View>
            <T
              s={28}
              w="600"
              style={{ marginTop: px(32), marginBottom: px(16) }}
            >
              {`Bench · ${bench.length}`}
            </T>
            {bench.length === 0 && (
              <Note top={0}>{"No subs. That's fine."}</Note>
            )}
            {bench.map((p) => (
              <Row
                key={p._id}
                style={{ minHeight: px(100), marginBottom: px(12) }}
              >
                <PlayerLine player={p} full={false} />
                <T s={22} c={c.sub}>
                  {p.position}
                </T>
              </Row>
            ))}
            {notPicked.length > 0 && (
              <Note top={4}>
                {`Not picked: ${notPicked.map((p) => p.name).join(", ")}`}
              </Note>
            )}
          </>
        ) : (
          <Note top={30}>
            {"No team sheet was sent. It's filled in when the sheets lock."}
          </Note>
        )}
        {locked ? (
          <Solid title="Done" onPress={goBack} style={{ marginTop: px(34) }} />
        ) : (
          <ButtonPair
            top={34}
            left={<Outline title="Edit" onPress={() => setEditing(true)} />}
            right={<Solid title="Done" onPress={goBack} />}
          />
        )}
      </Screen>
    );
  }

  return (
    <Screen title="Team Sheet">
      {strip}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginTop: px(30),
          marginBottom: px(16),
        }}
      >
        <T s={28} w="600">{`Starting ${n}`}</T>
        <T s={23} w="600" c={room ? c.amber : c.gDeep}>
          {`${starters.length} of ${n} picked`}
        </T>
      </View>
      <PitchView starters={onPitch} playersPerSide={n} onPressSpot={takeOff} />

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginTop: px(32),
          marginBottom: px(16),
        }}
      >
        <T s={26} w="600">
          Squad · tap to start or bench
        </T>
        <T s={21} c={c.sub}>
          Subs optional
        </T>
      </View>
      {others.map((p) => {
        const sel = selected === p._id;
        const onBench = subs.includes(p._id);
        return (
          <TouchableOpacity
            key={p._id}
            activeOpacity={0.7}
            onPress={() => setSelected(sel ? null : p._id)}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
          >
            <Row style={{ minHeight: px(100), marginBottom: px(12) }}>
              <PlayerLine player={p} bold={sel} />
              {sel && room ? (
                <TouchableOpacity
                  onPress={() => start(p._id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Start ${p.name}`}
                  style={{
                    borderWidth: px(3),
                    borderColor: c.gDeep,
                    borderRadius: px(10),
                    paddingHorizontal: px(16),
                    paddingVertical: px(6),
                  }}
                >
                  <T s={20} w="700" c={c.gDeep}>
                    + START
                  </T>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={() => toggleBench(p._id)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    onBench ? `Take ${p.name} off the bench` : `Bench ${p.name}`
                  }
                  style={{
                    backgroundColor: onBench ? c.mintTag : c.chip,
                    borderRadius: px(10),
                    paddingHorizontal: px(16),
                    paddingVertical: px(6),
                  }}
                >
                  <T s={20} w="700" c={onBench ? c.gDeep : c.sub}>
                    {onBench ? "BENCH" : "NOT PICKED"}
                  </T>
                </TouchableOpacity>
              )}
            </Row>
          </TouchableOpacity>
        );
      })}
      {!room && (
        <Note top={4}>Tap a player on the pitch to take them off.</Note>
      )}

      <Solid
        title={loadingAction ? "Sending…" : "Submit team sheet"}
        onPress={submit}
        disabled={loadingAction}
        style={{ marginTop: px(30) }}
      />
      {!!data.lineup && (
        <Outline
          title="Cancel changes"
          onPress={() => setFilledFrom(null)}
          style={{ marginTop: px(20) }}
        />
      )}
      <Note>{`Change it as often as you like until ${due}`}</Note>
    </Screen>
  );
}
