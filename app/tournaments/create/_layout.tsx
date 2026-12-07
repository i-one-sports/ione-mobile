import React from "react";
import { Stack } from "expo-router";
import { CreateDraftProvider } from "@/components/tournaments/CreateDraft";
import { useTournamentColors } from "@/constants/tournamentTheme";

export default function CreateLayout() {
  const { bg } = useTournamentColors();
  return (
    <CreateDraftProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: bg },
        }}
      />
    </CreateDraftProvider>
  );
}
