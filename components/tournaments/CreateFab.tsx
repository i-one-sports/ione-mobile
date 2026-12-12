import React, { useCallback, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { T, TrophyIcon } from "./ui";

const SIZE = 56;
const SPRING = { damping: 14, stiffness: 170 };

/**
 * A round "+" pinned above the tab bar. Tapping it spins the plus into a
 * cross, dims the screen and springs out a "Create tournament" chip; tapping
 * the chip starts the flow, tapping the cross or the dimmed screen closes it.
 * Render it inside a full-screen View, after the scrolling content.
 */
export default function CreateFab({ onCreate }: { onCreate: () => void }) {
  const c = useTournamentColors();
  const { bottom } = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const p = useSharedValue(0);

  const toggle = (next: boolean) => {
    setOpen(next);
    p.value = withSpring(next ? 1 : 0, SPRING);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  // Leaving the tab while it's open shouldn't leave it open on return.
  useFocusEffect(
    useCallback(
      () => () => {
        setOpen(false);
        p.value = 0;
      },
      [p],
    ),
  );

  const spin = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(p.value, [0, 1], [0, 135])}deg` },
      { scale: interpolate(p.value, [0, 1], [1, 0.92]) },
    ],
  }));
  const scrim = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 1], [0, 1], Extrapolation.CLAMP),
  }));
  const chip = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.6, 1], [0, 1, 1], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(p.value, [0, 1], [24, 0]) },
      { scale: interpolate(p.value, [0, 1], [0.7, 1]) },
    ],
  }));

  // On iOS the tab bar floats over the screen, so lift the button clear of it.
  const gutter = px(48);
  const buttonBottom = Platform.OS === "ios" ? bottom + 76 : 20;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        pointerEvents={open ? "auto" : "none"}
        style={[StyleSheet.absoluteFill, scrim]}
      >
        <Pressable
          accessibilityLabel="Close"
          onPress={() => toggle(false)}
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(0,0,0,0.4)" },
          ]}
        />
      </Animated.View>

      <Animated.View
        pointerEvents={open ? "auto" : "none"}
        style={[
          {
            position: "absolute",
            right: gutter,
            bottom: buttonBottom + SIZE + 14,
          },
          chip,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create tournament"
          onPress={() => {
            toggle(false);
            onCreate();
          }}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: px(18),
            backgroundColor: c.card,
            borderRadius: 99,
            paddingHorizontal: px(36),
            paddingVertical: px(26),
            shadowColor: "#000",
            shadowOpacity: 0.2,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 8,
          }}
        >
          <TrophyIcon color={c.gDeep} />
          <T s={30} w="700">
            Create tournament
          </T>
        </Pressable>
      </Animated.View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? "Close" : "Create a tournament"}
        onPress={() => toggle(!open)}
        style={{
          position: "absolute",
          right: gutter,
          bottom: buttonBottom,
          width: SIZE,
          height: SIZE,
          borderRadius: SIZE / 2,
          backgroundColor: c.g,
          alignItems: "center",
          justifyContent: "center",
          // A soft green glow all the way round the button.
          shadowColor: c.g,
          shadowOpacity: 0.7,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 0 },
          elevation: 10,
        }}
      >
        <Animated.View style={spin}>
          <Feather name="plus" size={30} color="#FFFFFF" />
        </Animated.View>
      </Pressable>
    </View>
  );
}
