import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { TournamentSnapshot } from "@/components/typings/tournament";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  fDay,
  feeLabel,
  formatLabel,
  fWindow,
  pitchesShort,
  prizeText,
  statusLabel,
} from "@/utils/tournament";
import { T, Tag, TrophyIcon } from "./ui";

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
  const spread = {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  } as const;
  const meta = {
    flexDirection: "row",
    alignItems: "center",
    gap: px(10),
    flexShrink: 1,
  } as const;
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      style={{
        backgroundColor: c.row,
        borderBottomWidth: px(3),
        borderBottomColor: c.rowLine,
        paddingHorizontal: px(30),
        paddingTop: px(30),
        paddingBottom: px(34),
        gap: px(10),
      }}
    >
      <View style={[spread, { gap: px(16) }]}>
        <T s={34} w="600" numberOfLines={1} style={{ flex: 1 }}>
          {t.name}
        </T>
        {showStatus ? (
          <Tag
            text={statusLabel[t.status].toUpperCase()}
            dark={t.status !== "OPEN"}
          />
        ) : (
          <Tag
            text={formatLabel[t.format].toUpperCase()}
            dark={t.format === "KNOCKOUT"}
          />
        )}
      </View>
      <View style={{ flexDirection: "row", gap: px(32) }}>
        <View style={[meta, { flexShrink: 0 }]}>
          <Feather name="calendar" size={px(32)} color={c.sub} />
          <T s={26} c={c.sub}>
            {fDay(t.startsAt)} · {fWindow(t.startsAt, t.endsAt)}
          </T>
        </View>
        <View style={meta}>
          <Feather name="map-pin" size={px(32)} color={c.sub} />
          <T s={26} c={c.sub} numberOfLines={1} style={{ flexShrink: 1 }}>
            {pitchesShort(t.pitches)}
          </T>
        </View>
      </View>
      <View style={spread}>
        <T s={29}>{feeLabel(t.entry)}</T>
        <View style={meta}>
          <TrophyIcon color={c.gDeep} />
          <T s={28} w="600">
            {prizeText(t.prize)}
          </T>
        </View>
      </View>
      <View style={[spread, { gap: px(22), marginTop: px(8) }]}>
        <View
          style={{
            flex: 1,
            height: px(12),
            borderRadius: px(6),
            backgroundColor: c.mintTag,
          }}
        >
          <View
            style={{
              height: "100%",
              borderRadius: px(6),
              backgroundColor: c.g,
              width: `${Math.min(1, t.teamsRegistered / t.teamCount) * 100}%`,
            }}
          />
        </View>
        <T s={25} c={c.sub}>
          {t.teamsRegistered}/{t.teamCount} teams
        </T>
      </View>
    </TouchableOpacity>
  );
}
