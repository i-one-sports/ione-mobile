import React from "react";
import { Stack } from "expo-router";
import { useTournamentColors } from "@/constants/tournamentTheme";

// The typed form lives in the tournaments slice (draft), so Back keeps it.
export default function CreateLayout() {
  const { bg } = useTournamentColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: bg },
      }}
    />
  );
}
