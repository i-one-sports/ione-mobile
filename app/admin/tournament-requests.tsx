import { fetchOwnerTournamentBookings } from "@/api/tournamentsThunk";
import { ThemedText } from "@/components/ThemedText";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { fDay, fWindowLong, naira } from "@/utils/tournament";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useColorScheme } from "nativewind";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";

const STATUS: Record<string, { label: string; light: string; dark: string }> = {
  // Also while a suggestion waits for the organiser.
  PENDING: { label: "Waiting", light: "#FFF7E6", dark: "#2A2210" },
  APPROVED: { label: "Approved", light: "#D4FFF0", dark: "#0D3B26" },
  DECLINED: { label: "Declined", light: "#F0F0F0", dark: "#222" },
};

// Owner: tournament booking requests for my pitch. Tap one to answer each
// day: approve, decline or suggest other hours (TL03).
export default function AdminTournamentRequestsScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { ownerBookings, loadingOwnerBookings, errorOwnerBookings } =
    useAppSelector((s) => s.tournaments);

  // Refetch when coming back from a decision.
  useFocusEffect(
    useCallback(() => {
      dispatch(fetchOwnerTournamentBookings());
    }, [dispatch]),
  );

  const screenBg = isDark ? "#000" : "#FAFAFA";
  const cardBg = isDark ? "#111" : "#F9FAFB";
  const cardBorder = isDark ? "#222" : "#F0F0F0";

  // Waiting for an answer first, then the soonest.
  const sorted = [...ownerBookings].sort(
    (a, b) =>
      Number(b.status === "PENDING") - Number(a.status === "PENDING") ||
      (a.tournament.days[0]?.startsAt ?? "").localeCompare(
        b.tournament.days[0]?.startsAt ?? "",
      ),
  );

  return (
    <View style={{ flex: 1, backgroundColor: screenBg }}>
      <View className="pt-16 px-[20px] flex-1">
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 32,
            marginBottom: 24,
          }}
        >
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons
              name="arrow-back"
              size={22}
              color={isDark ? "#fff" : "#111"}
            />
          </TouchableOpacity>
          <ThemedText style={{ fontSize: 17, fontWeight: "700" }}>
            Tournament Requests
          </ThemedText>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingBottom: 40 }}
          refreshControl={
            <RefreshControl
              refreshing={loadingOwnerBookings && ownerBookings.length > 0}
              onRefresh={() => dispatch(fetchOwnerTournamentBookings())}
              tintColor="#00FF94"
              colors={["#00FF94"]}
            />
          }
        >
          {loadingOwnerBookings && !ownerBookings.length ? (
            <ActivityIndicator color="#00FF94" style={{ marginTop: 60 }} />
          ) : !sorted.length ? (
            <View style={{ alignItems: "center", paddingVertical: 60 }}>
              <Ionicons
                name="trophy-outline"
                size={40}
                color={isDark ? "#666" : "#999"}
              />
              <ThemedText
                lightColor="#999"
                darkColor="#666"
                style={{ fontSize: 14, marginTop: 12, textAlign: "center" }}
              >
                {errorOwnerBookings ??
                  "No tournament requests yet. They show up here when an organiser picks your pitch."}
              </ThemedText>
            </View>
          ) : (
            sorted.map((b) => {
              // The days asked at this pitch, not the whole tournament's.
              const days = b.days?.length ? b.days : b.tournament.days;
              const day = days[0];
              const waiting = (b.days ?? []).filter(
                (d) => d.status === "PENDING",
              ).length;
              const status = STATUS[b.status] ?? STATUS.DECLINED;
              return (
                <TouchableOpacity
                  key={b.bookingId}
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push(`/owner/tournament-booking/${b.bookingId}`)
                  }
                  style={{
                    backgroundColor: cardBg,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: cardBorder,
                    padding: 16,
                    gap: 4,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                    }}
                  >
                    <ThemedText
                      numberOfLines={1}
                      style={{ flex: 1, fontSize: 16, fontWeight: "700" }}
                    >
                      {b.tournament.name}
                    </ThemedText>
                    <View
                      style={{
                        backgroundColor: isDark ? status.dark : status.light,
                        borderRadius: 8,
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                      }}
                    >
                      <ThemedText style={{ fontSize: 11, fontWeight: "600" }}>
                        {status.label}
                      </ThemedText>
                    </View>
                  </View>
                  <ThemedText
                    lightColor="#999"
                    darkColor="#666"
                    style={{ fontSize: 13 }}
                  >
                    {day
                      ? `${fDay(day.startsAt)} · ${fWindowLong(day.startsAt, day.endsAt)}`
                      : "Date TBC"}
                    {days.length > 1 ? ` (+${days.length - 1} more days)` : ""}
                    {waiting && waiting < days.length
                      ? ` · ${waiting} to answer`
                      : ""}
                  </ThemedText>
                  <ThemedText
                    lightColor="#999"
                    darkColor="#666"
                    style={{ fontSize: 13 }}
                  >
                    {b.pitch.name}
                    {b.hireTotal != null ? ` · ${naira(b.hireTotal)} hire` : ""}
                  </ThemedText>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </View>
    </View>
  );
}
