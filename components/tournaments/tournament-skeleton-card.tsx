import React, { useEffect, useRef } from "react";
import { Animated, DimensionValue, View } from "react-native";
import { px, useTournamentColors } from "@/constants/tournamentTheme";

interface Props {
  isDark: boolean;
}

/**
 * A grey stand-in for TournamentCard while the list loads, laid out the
 * same way (name and tag, date, pitch, the three facts, the teams bar) and
 * pulsing like SessionSkeletonCard.
 */
export function TournamentSkeletonCard({ isDark }: Props) {
  const c = useTournamentColors();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const opacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 0.9],
  });
  const bone = isDark ? "#242424" : "#E8E8E8";

  const bar = (width: DimensionValue, height: number) => (
    <View
      style={{
        width,
        height: px(height),
        borderRadius: px(height / 2),
        backgroundColor: bone,
      }}
    />
  );
  const line = (width: DimensionValue) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: px(14) }}>
      {bar(px(32), 32)}
      {bar(width, 24)}
    </View>
  );
  const fact = (align: "flex-start" | "flex-end") => (
    <View style={{ flex: 1, alignItems: align, gap: px(10) }}>
      {bar("45%", 18)}
      {bar("70%", 26)}
    </View>
  );

  return (
    <Animated.View
      style={{
        opacity,
        backgroundColor: c.card,
        borderWidth: px(2),
        borderColor: c.rowLine,
        borderRadius: px(28),
        padding: px(32),
        gap: px(18),
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {bar("60%", 34)}
        {bar(px(130), 34)}
      </View>

      <View style={{ gap: px(14) }}>
        {line("55%")}
        {line("40%")}
      </View>

      <View style={{ height: px(2), backgroundColor: c.rowLine }} />

      <View style={{ flexDirection: "row", gap: px(20) }}>
        {fact("flex-start")}
        {fact("flex-start")}
        {fact("flex-end")}
      </View>

      {bar("100%", 10)}
    </Animated.View>
  );
}
