import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  TournamentSnapshot,
  TournamentStatus,
} from "@/components/typings/tournament";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  fDates,
  feeLabel,
  formatLabel,
  fHours,
  pitchesShort,
  prizeText,
  statusLabel,
} from "@/utils/tournament";
import { T, Tag, TagTone } from "./ui";

// Soft badge colour for each status: green while it's moving forward, amber
// while it's waiting on someone, red for live and cancelled, grey otherwise.
const STATUS_TONE: Record<TournamentStatus, TagTone> = {
  DRAFT: "neutral",
  PENDING_PITCH_APPROVAL: "amber",
  OPEN: "mint",
  AWAITING_DECISION: "amber",
  TEAMS_LOCKED: "mint",
  SCHEDULED: "mint",
  LIVE: "red",
  COMPLETED: "neutral",
  CANCELLED: "red",
};

/** One small fact in the card's footer: a quiet label over a clear value. */
function Fact({
  label,
  value,
  color,
  align = "left",
}: {
  label: string;
  value: string;
  color?: string;
  align?: "left" | "right";
}) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        flex: 1,
        alignItems: align === "right" ? "flex-end" : "flex-start",
      }}
    >
      <T s={21} w="600" c={c.sub} style={{ letterSpacing: px(1) }}>
        {label}
      </T>
      <T
        s={29}
        w="700"
        c={color}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {value}
      </T>
    </View>
  );
}

/**
 * A tournament in the list. Reads top to bottom as the questions people ask:
 * what is it, when, where, what does it cost, what do I win, is there room.
 */
export default function TournamentCard({
  tournament: t,
  showStatus,
  onPress,
}: {
  tournament: TournamentSnapshot;
  /** Organiser's list: the status (Draft, Waiting for pitch owners…) instead of the format. */
  showStatus?: boolean;
  onPress: () => void;
}) {
  const c = useTournamentColors();
  const full = t.teamsRegistered >= t.teamCount;
  const filled = Math.min(1, t.teamsRegistered / Math.max(1, t.teamCount));
  const row = {
    flexDirection: "row",
    alignItems: "center",
    gap: px(14),
  } as const;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${t.name}, ${fDates(t)}, ${pitchesShort(t.pitches)}`}
      style={{
        backgroundColor: c.card,
        borderWidth: px(2),
        borderColor: c.rowLine,
        borderRadius: px(28),
        padding: px(32),
        gap: px(18),
        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "flex-start", gap: px(16) }}
      >
        <T s={36} w="700" numberOfLines={2} style={{ flex: 1 }}>
          {t.name}
        </T>
        {showStatus ? (
          <Tag
            text={statusLabel[t.status].toUpperCase()}
            tone={STATUS_TONE[t.status]}
            dot={t.status === "LIVE"}
          />
        ) : (
          <Tag text={formatLabel[t.format].toUpperCase()} />
        )}
      </View>

      <View style={{ gap: px(10) }}>
        <View style={row}>
          <Feather name="calendar" size={px(32)} color={c.gDeep} />
          <T s={27} numberOfLines={1} style={{ flex: 1 }}>
            {fDates(t)} · {fHours(t, true)}
          </T>
        </View>
        <View style={row}>
          <Feather name="map-pin" size={px(32)} color={c.gDeep} />
          <T s={27} numberOfLines={1} style={{ flex: 1 }}>
            {pitchesShort(t.pitches)}
          </T>
        </View>
      </View>

      <View style={{ height: px(2), backgroundColor: c.rowLine }} />

      <View style={{ flexDirection: "row", gap: px(20) }}>
        <Fact label="ENTRY" value={feeLabel(t.entry)} />
        <Fact label="PRIZE" value={prizeText(t.prize)} />
        <Fact
          label="TEAMS"
          value={full ? "Full" : `${t.teamsRegistered} of ${t.teamCount}`}
          color={full ? c.gDeep : undefined}
          align="right"
        />
      </View>

      <View
        style={{
          height: px(10),
          borderRadius: px(5),
          backgroundColor: c.mintTag,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            height: "100%",
            borderRadius: px(5),
            backgroundColor: c.g,
            width: `${filled * 100}%`,
          }}
        />
      </View>
    </TouchableOpacity>
  );
}
