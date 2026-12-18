import React, { useEffect, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import dayjs from "dayjs";
import { Feather } from "@expo/vector-icons";
import {
  ButtonPair,
  Note,
  Outline,
  Pent,
  Sheet,
  Solid,
  T,
} from "@/components/tournaments/ui";
import { LineupPlayer, SubReason } from "@/components/typings/tournament";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { initials, personName } from "@/utils/tournament";

// Match team sheets and subs (LU01–LU07, match-lineups.md).

/** A player as the sheet screens show them. */
export interface SheetPlayer {
  _id: string;
  name: string;
  /** GK, DF, MF or FW; "" when not set. */
  position: string;
}

export const toSheetPlayer = (p: LineupPlayer): SheetPlayer => ({
  _id: p._id,
  name: personName(p),
  position: p.position ?? "",
});

/** "Quarter-final 1 · 1 v 8" → "Quarter-final 1" */
export const shortLabel = (label = "") => label.split(" · ")[0];

export const firstName = (name: string) => name.split(" ")[0];
export const fClock = (iso: string) => dayjs(iso).format("h:mm A");

/** Milliseconds left until `iso`, ticking every second. */
export function useTimeLeft(iso: string) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return Math.max(0, new Date(iso).getTime() - now);
}

/** 1:58:20, or "3d 18h" when it's a day or more away. */
export const hms = (ms: number) => {
  const s = Math.floor(ms / 1000);
  if (s >= 86400)
    return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${Math.floor(s / 3600)}:${mm}:${ss}`;
};

/** "2 h left", "25 min left" */
export const leftText = (ms: number) => {
  const mins = Math.ceil(ms / 60000);
  return mins >= 60 ? `${Math.floor(mins / 60)} h left` : `${mins} min left`;
};

/** A push notification as the phone shows it. */
export function PushCard({
  title,
  text,
  time = "now",
  grey,
}: {
  title: string;
  text: string;
  time?: string;
  grey?: boolean;
}) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        flexDirection: "row",
        gap: px(22),
        backgroundColor: grey ? "#3A3A3A" : "#1C1C1C",
        borderRadius: px(30),
        padding: px(24),
      }}
    >
      <View
        style={{
          width: px(66),
          height: px(66),
          borderRadius: px(16),
          backgroundColor: c.g,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <T s={30} w="700" c="#000">
          i
        </T>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <T s={24} w="600" c="#fff">
            {grey ? title : "i-One"}
          </T>
          {!grey && (
            <T s={20} c="#999">
              {time}
            </T>
          )}
        </View>
        {!grey && (
          <T s={25} w="600" c="#fff">
            {title}
          </T>
        )}
        <T s={23} c="#bbb">
          {text}
        </T>
      </View>
    </View>
  );
}

/** LU01 · The captain's countdown to the team sheet deadline. */
export function TeamSheetCard({
  home,
  away,
  kickOff,
  dueAt,
  onPick,
  onReminders,
}: {
  home: string;
  away: string;
  kickOff: string;
  dueAt: string;
  onPick: () => void;
  /** Opens LU01's reminders screen. */
  onReminders?: () => void;
}) {
  const c = useTournamentColors();
  const left = useTimeLeft(dueAt);
  return (
    <View
      style={{
        backgroundColor: c.block,
        borderRadius: px(30),
        padding: px(34),
        gap: px(6),
      }}
    >
      <T s={21} w="700" c={c.g} style={{ letterSpacing: px(1.5) }}>
        TEAM SHEET NEEDED
      </T>
      <T s={32} w="700" c="#fff">
        {`${home} v ${away}`}
      </T>
      <T s={23} c="#999">
        {`Kick-off ${fClock(kickOff)} · due ${fClock(dueAt)}`}
      </T>
      <View
        style={{
          flexDirection: "row",
          alignItems: "baseline",
          gap: px(16),
          marginTop: px(26),
        }}
      >
        <T
          s={64}
          w="700"
          c={c.g}
          style={{ fontVariant: ["tabular-nums"], lineHeight: px(80) }}
        >
          {hms(left)}
        </T>
        <T s={23} c="#999">
          {left > 0 ? "left to submit" : "time's up"}
        </T>
      </View>
      <Solid title="Pick team" onPress={onPick} style={{ marginTop: px(24) }} />
      {!!onReminders && (
        <TouchableOpacity
          onPress={onReminders}
          hitSlop={8}
          accessibilityRole="button"
          style={{ alignSelf: "center", marginTop: px(20) }}
        >
          <T s={22} c="#999">
            {"When you'll be reminded"}
          </T>
        </TouchableOpacity>
      )}
    </View>
  );
}

/** Lekki Lions v Ajah Juniors, between the two badges. */
export function MatchStrip({
  home,
  away,
  line,
}: {
  home: string;
  away: string;
  line: string;
}) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: px(16),
        borderWidth: px(3),
        borderColor: c.line,
        borderRadius: px(24),
        paddingHorizontal: px(22),
        paddingVertical: px(18),
      }}
    >
      <Pent name={home} size={58} />
      <View style={{ flex: 1, alignItems: "center" }}>
        <T s={26} w="600" numberOfLines={1}>
          {`${home} v ${away}`}
        </T>
        <T s={21} c={c.sub} numberOfLines={1}>
          {line}
        </T>
      </View>
      <Pent name={away} size={58} />
    </View>
  );
}

// Rows of spots from the goal up, e.g. 5-a-side: keeper, two, one, one.
const FORMATIONS: Record<number, number[]> = {
  4: [1, 2, 1],
  5: [1, 2, 1, 1],
  6: [1, 2, 2, 1],
  7: [1, 2, 3, 1],
  8: [1, 3, 3, 1],
  9: [1, 3, 3, 2],
  10: [1, 4, 3, 2],
  11: [1, 4, 4, 2],
};
const formation = (n: number) => {
  if (FORMATIONS[n]) return FORMATIONS[n];
  const rows = [1];
  for (let left = n - 1; left > 0; left -= 3) rows.push(Math.min(3, left));
  return rows;
};

/** The pitch with a spot per starter; empty spots say Pick. */
export function PitchView({
  starters,
  playersPerSide,
  onPressSpot,
}: {
  /** In spot order from the keeper up; fewer than playersPerSide leaves
   * the top spots empty. */
  starters: SheetPlayer[];
  playersPerSide: number;
  onPressSpot?: (player: SheetPlayer | null) => void;
}) {
  const rows = formation(playersPerSide);
  let next = 0;
  const filled = rows.map((count) =>
    Array.from({ length: count }, () => starters[next++] ?? null),
  );
  const line = "rgba(255,255,255,0.35)";
  return (
    <View
      style={{
        backgroundColor: "#1F8A4C",
        borderRadius: px(24),
        height: px(560),
        overflow: "hidden",
        paddingVertical: px(30),
      }}
    >
      {/* Markings: halfway line, centre circle and the two boxes. */}
      <View
        style={{
          position: "absolute",
          top: "50%",
          left: 0,
          right: 0,
          height: 1,
          backgroundColor: line,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: px(150),
          height: px(150),
          marginLeft: px(-75),
          marginTop: px(-75),
          borderRadius: px(75),
          borderWidth: 1,
          borderColor: line,
        }}
      />
      {(["top", "bottom"] as const).map((edge) => (
        <View
          key={edge}
          style={{
            position: "absolute",
            [edge]: -1,
            left: "30%",
            right: "30%",
            height: px(80),
            borderWidth: 1,
            borderColor: line,
          }}
        />
      ))}
      <View style={{ flex: 1, flexDirection: "column-reverse" }}>
        {filled.map((row, r) => (
          <View
            key={r}
            style={{
              flex: 1,
              flexDirection: "row",
              justifyContent: "space-evenly",
              alignItems: "center",
            }}
          >
            {row.map((player, i) => (
              <Spot
                key={player?._id ?? `empty-${r}-${i}`}
                player={player}
                onPress={onPressSpot && (() => onPressSpot(player))}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

function Spot({
  player,
  onPress,
}: {
  player: SheetPlayer | null;
  onPress?: () => void;
}) {
  const size = px(76);
  return (
    <TouchableOpacity
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        player ? `${player.name}, tap to take off` : "Empty spot"
      }
      style={{ alignItems: "center", width: px(140) }}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: player ? "#fff" : "rgba(255,255,255,0.15)",
          borderWidth: player ? px(4) : 1.5,
          borderColor: player ? "#00FF94" : "rgba(255,255,255,0.8)",
          borderStyle: player ? "solid" : "dashed",
        }}
      >
        {player ? (
          <T s={24} w="700" c="#111">
            {initials(player.name)}
          </T>
        ) : (
          <Feather name="plus" size={px(32)} color="#fff" />
        )}
      </View>
      <T s={21} w="600" c="#fff" numberOfLines={1} style={{ marginTop: 2 }}>
        {player ? firstName(player.name) : "Pick"}
      </T>
    </TouchableOpacity>
  );
}

/** A small black initials circle and "Name · POS". */
export function PlayerLine({
  player,
  bold,
  full = true,
}: {
  player: SheetPlayer;
  bold?: boolean;
  full?: boolean;
}) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: px(20),
      }}
    >
      <View
        style={{
          width: px(54),
          height: px(54),
          borderRadius: px(27),
          backgroundColor: c.block,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <T s={19} w="700" c="#fff">
          {initials(player.name)}
        </T>
      </View>
      <T s={26} w={bold ? "600" : "400"} numberOfLines={1} style={{ flex: 1 }}>
        {full && player.position
          ? `${player.name} · ${player.position}`
          : player.name}
      </T>
    </View>
  );
}

/** LU06 · The referee swaps a player. "sub" (live): rolling subs, whoever
 * goes off can come back on. "swap" (before kick-off, sheets locked): a
 * starter who didn't turn up goes to the bench and a sub starts. */
const REASONS: { value: SubReason; label: string }[] = [
  { value: "INJURY", label: "Injury" },
  { value: "TACTICAL", label: "Tactical" },
];

export function SubstitutionSheet({
  visible,
  team,
  clock,
  onPitch,
  bench,
  onClose,
  onConfirm,
  mode = "sub",
  lastSub,
  onUndo,
}: {
  visible: boolean;
  team: string;
  clock: string;
  onPitch: SheetPlayer[];
  bench: SheetPlayer[];
  onClose: () => void;
  onConfirm: (off: SheetPlayer, on: SheetPlayer, reason?: SubReason) => void;
  mode?: "sub" | "swap";
  /** "Ada on · Ese off": the sub "Undo last sub" takes back. */
  lastSub?: string;
  onUndo?: () => void;
}) {
  const swap = mode === "swap";
  const c = useTournamentColors();
  const [off, setOff] = useState<SheetPlayer | null>(null);
  const [on, setOn] = useState<SheetPlayer | null>(null);
  const [reason, setReason] = useState<SubReason | undefined>();
  const close = () => {
    setOff(null);
    setOn(null);
    setReason(undefined);
    onClose();
  };
  const column = (
    label: string,
    players: SheetPlayer[],
    picked: SheetPlayer | null,
    pick: (p: SheetPlayer) => void,
    accent: string,
    tint: string,
  ) => (
    <View style={{ flex: 1, gap: px(14) }}>
      <T s={21} w="700" c={accent} style={{ letterSpacing: px(1) }}>
        {label}
      </T>
      {players.length === 0 && (
        <T s={24} c={c.sub}>
          No subs on the bench
        </T>
      )}
      {players.map((p) => {
        const sel = picked?._id === p._id;
        return (
          <TouchableOpacity
            key={p._id}
            onPress={() => pick(p)}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
            style={{
              borderWidth: px(3),
              borderColor: sel ? accent : "transparent",
              backgroundColor: sel ? tint : c.row,
              borderRadius: px(12),
              paddingHorizontal: px(20),
              paddingVertical: px(18),
            }}
          >
            <T s={25} w={sel ? "600" : "400"}>
              {firstName(p.name)}
            </T>
          </TouchableOpacity>
        );
      })}
    </View>
  );
  return (
    <Sheet
      visible={visible}
      title={`${swap ? "Didn't turn up" : "Substitution"} · ${team}`}
      onClose={close}
    >
      <T s={23} c={c.sub} style={{ marginTop: px(-10), marginBottom: px(26) }}>
        {swap ? `Before kick-off · ${clock}` : `Live · ${clock} · rolling subs`}
      </T>
      <View style={{ flexDirection: "row", gap: px(26) }}>
        {column(
          swap ? "DIDN'T COME" : "OFF",
          onPitch,
          off,
          setOff,
          c.red,
          c.redBg,
        )}
        {column(
          swap ? "STARTS INSTEAD" : "ON",
          bench,
          on,
          setOn,
          c.gDeep,
          c.mint,
        )}
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: px(16),
          marginTop: px(26),
        }}
      >
        <T s={23} c={c.sub}>
          Why? (optional)
        </T>
        {REASONS.map((x) => {
          const sel = reason === x.value;
          return (
            <TouchableOpacity
              key={x.value}
              onPress={() => setReason(sel ? undefined : x.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: sel }}
              style={{
                borderWidth: px(3),
                borderColor: sel ? c.gDeep : c.line,
                backgroundColor: sel ? c.mint : c.card,
                borderRadius: 99,
                paddingHorizontal: px(26),
                paddingVertical: px(10),
              }}
            >
              <T s={24} w={sel ? "600" : "400"}>
                {x.label}
              </T>
            </TouchableOpacity>
          );
        })}
      </View>
      <Note top={22}>
        {swap
          ? "The team sheet changes: they go to the bench and don't get the match on their record unless they come on."
          : "Players who go off can come back on. Only players who've been on the pitch can be picked as scorers."}
      </Note>
      {!!onUndo && !!lastSub && (
        <TouchableOpacity
          onPress={() => {
            onUndo();
            close();
          }}
          hitSlop={8}
          accessibilityRole="button"
          style={{ alignSelf: "center", marginTop: px(22) }}
        >
          <T s={24} w="600" c={c.red}>
            {`Undo last sub (${lastSub})`}
          </T>
        </TouchableOpacity>
      )}
      <ButtonPair
        top={30}
        left={<Outline title="Cancel" onPress={close} />}
        right={
          <Solid
            title={
              off && on
                ? swap
                  ? `${firstName(on.name)} starts`
                  : `${firstName(on.name)} on · ${firstName(off.name)} off`
                : "Pick both"
            }
            disabled={!off || !on}
            onPress={() => {
              if (!off || !on) return;
              onConfirm(off, on, reason);
              close();
            }}
          />
        }
      />
    </Sheet>
  );
}

export interface SubRow {
  key: string;
  /** "12'"; null while still sending from this phone. */
  minute: string | null;
  team: string;
  kind: "SUB" | "SWAP";
  on: string;
  off: string;
  reason?: SubReason;
  undone: boolean;
}

/** The referee's record of changes: who came on and off, when and why. */
export function SubsList({ rows }: { rows: SubRow[] }) {
  const c = useTournamentColors();
  if (!rows.length) return null;
  return (
    <View style={{ marginTop: px(36) }}>
      <T s={29} w="600" style={{ marginBottom: px(10) }}>
        Subs
      </T>
      {rows.map((r) => (
        <View
          key={r.key}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: px(20),
            paddingVertical: px(18),
            borderBottomWidth: px(2),
            borderBottomColor: c.line,
            opacity: r.undone ? 0.55 : 1,
          }}
        >
          <T s={25} w="600" c={c.sub} style={{ width: px(70) }}>
            {r.kind === "SWAP" ? "KO" : (r.minute ?? "…")}
          </T>
          <View style={{ flex: 1, gap: px(4) }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(10),
              }}
            >
              <Feather name="arrow-up" size={px(26)} color={c.gDeep} />
              <T
                s={27}
                w="600"
                numberOfLines={1}
                style={{
                  flexShrink: 1,
                  textDecorationLine: r.undone ? "line-through" : "none",
                }}
              >
                {r.on}
              </T>
              <Feather name="arrow-down" size={px(26)} color={c.red} />
              <T
                s={27}
                numberOfLines={1}
                style={{
                  flexShrink: 1,
                  textDecorationLine: r.undone ? "line-through" : "none",
                }}
              >
                {r.off}
              </T>
            </View>
            <T s={22} c={c.sub} numberOfLines={1}>
              {[
                r.team,
                r.kind === "SWAP" && "didn't turn up",
                r.reason === "INJURY" && "injury",
                r.reason === "TACTICAL" && "tactical",
                r.undone && "undone",
                r.minute === null && r.kind === "SUB" && "sending…",
              ]
                .filter(Boolean)
                .join(" · ")}
            </T>
          </View>
        </View>
      ))}
    </View>
  );
}
