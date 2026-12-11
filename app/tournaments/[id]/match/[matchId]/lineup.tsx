import React, { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import dayjs from "dayjs";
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
} from "@/components/tournaments/Lineup";
import { lineupSample as S, SheetPlayer } from "@/constants/lineupSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { plural } from "@/utils/tournament";

// LU02 · Pick the team sheet: exactly playersPerSide starters on the
// pitch, and any of the rest on the bench (subs are optional).
// LU03 · Team sheet in: both teams are told; editable until the deadline.
// Sample data: the server has no team sheets yet.
export default function Lineup() {
  const c = useTournamentColors();
  const { match, home, away, playersPerSide: n } = S;
  const [starters, setStarters] = useState(home.draft.starters);
  const [subs, setSubs] = useState(home.draft.subs);
  const [selected, setSelected] = useState<string | null>("chidi");
  const [submitted, setSubmitted] = useState(false);

  const byId = (pid: string) =>
    home.squad.find((p) => p._id === pid) as SheetPlayer;
  const onPitch = starters.map(byId);
  const others = home.squad.filter((p) => !starters.includes(p._id));
  const bench = subs.map(byId);
  const notPicked = others.filter((p) => !subs.includes(p._id));
  const room = starters.length < n;
  const due = fClock(match.lineupDueAt);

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
  const submit = () => {
    if (room) {
      const more = n - starters.length;
      Toast.show({
        type: "info",
        text1: `Pick ${plural(more, "more starter", "more starters")}`,
        text2: `${n} start; the bench is optional.`,
      });
      return;
    }
    setSubmitted(true);
    setSelected(null);
  };

  const strip = (
    <MatchStrip
      home={home.name}
      away={away.name}
      line={`${match.short} · ${dayjs(match.kickOff).format("ddd D MMM")} · ${fClock(match.kickOff)} · ${match.pitch}`}
    />
  );

  if (submitted)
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
              Team sheet in
            </T>
            <Feather name="check" size={px(30)} color={c.gDeep} />
          </View>
          <T s={24} c={c.sub}>
            {`Both teams have been notified. You can still change it until ${due}.`}
          </T>
        </View>
        <View style={{ marginTop: px(26) }}>
          <PitchView starters={onPitch} playersPerSide={n} />
        </View>
        <T s={28} w="600" style={{ marginTop: px(32), marginBottom: px(16) }}>
          {`Bench · ${bench.length}`}
        </T>
        {bench.length === 0 && <Note top={0}>{"No subs. That's fine."}</Note>}
        {bench.map((p) => (
          <Row key={p._id} style={{ minHeight: px(100), marginBottom: px(12) }}>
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
        <ButtonPair
          top={34}
          left={<Outline title="Edit" onPress={() => setSubmitted(false)} />}
          right={<Solid title="Done" onPress={goBack} />}
        />
      </Screen>
    );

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
        title="Submit team sheet"
        onPress={submit}
        style={{ marginTop: px(30) }}
      />
      <Note>{`Change it as often as you like until ${due}`}</Note>
    </Screen>
  );
}
