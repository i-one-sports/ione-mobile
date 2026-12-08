import { PlayfairDisplay_700Bold } from "@expo-google-fonts/playfair-display/700Bold";
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
} from "@expo-google-fonts/poppins";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import React from "react";
import { useColorScheme } from "react-native";

function AdminAppNavigator() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: isDark ? "#000" : "#F3FFFA" },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="changepassword"
        options={{ title: "Change Password", headerShown: false }}
      />
      <Stack.Screen
        name="joinsession"
        options={{
          title: "Join Session",
          headerShown: false,
          contentStyle: { backgroundColor: "#FFFFFF" },
        }}
      />
      <Stack.Screen
        name="recentdetails"
        options={{
          title: "Recent Details",
          headerShown: false,
          contentStyle: { backgroundColor: "#FFFFFF" },
        }}
      />

      <Stack.Screen
        name="pricingoption"
        options={{
          title: "Pricing Option",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="tournament-settings"
        options={{ title: "Tournament Settings", headerShown: false }}
      />
      <Stack.Screen
        name="tournament-requests"
        options={{ title: "Tournament Requests", headerShown: false }}
      />

      <Stack.Screen
        name="pitchcondition"
        options={{
          title: "Pitch Condition",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="open-hours"
        options={{
          title: "Open Hours",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="transactionhistory"
        options={{
          title: "Transaction History",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="team-status"
        options={{
          title: "Team Status",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="notification"
        options={{
          title: "Notifications",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="wallets"
        options={{
          title: "Wallets",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="bank-account"
        options={{
          title: "Bank Account",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="ledger"
        options={{
          title: "Ledger",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="wallet-transactions"
        options={{
          title: "Wallet Transactions",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="onboarding"
        options={{
          title: "Verify Account",
          headerShown: false,
        }}
      />
    </Stack>
  );
}

export default function AdminLayout() {
  const [loaded] = useFonts({
    PlayfairDisplay_700Bold,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    SpaceMono: require("../../assets/fonts/SpaceMono-Regular.ttf"),
  });

  if (!loaded) {
    return null;
  }
  return <AdminAppNavigator />;
}
