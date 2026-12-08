import {
  getLocation,
  updatePitchCity,
  updateTournamentPricing,
} from "@/api/ownerDashboardThunk";
import { ThemedText } from "@/components/ThemedText";
import Loader from "@/components/loader";
import { TOURNAMENT_CITIES } from "@/components/typings/tournament";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { formatKoboAsNaira } from "@/utils/currency";
import { showError } from "@/utils/tournament";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useColorScheme } from "nativewind";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Toast } from "toastify-react-native";

// Owner: the pitch's city (tournaments are listed by city, so a pitch needs
// one before organisers can book it) and its tournament hire price per hour
// (display only; organisers pay the owner directly).
export default function AdminTournamentSettingsScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { location, loadingLocation } = useAppSelector(
    (state) => state.ownerDashboard,
  );

  const [city, setCity] = useState("");
  // Whole naira, digits only.
  const [price, setPrice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!location?._id) dispatch(getLocation());
  }, [dispatch, location?._id]);

  useEffect(() => {
    setCity(location?.city ?? "");
    setPrice(
      location?.tournamentHirePerHour
        ? String(Math.round(location.tournamentHirePerHour / 100))
        : "",
    );
  }, [location?.city, location?.tournamentHirePerHour]);

  const screenBg = isDark ? "#000" : "#FAFAFA";
  const cardBg = isDark ? "#111" : "#F9FAFB";
  const cardBorder = isDark ? "#222" : "#F0F0F0";
  const inputBorder = isDark ? "#3A3A3C" : "#E2E5E4";
  const kobo = (parseInt(price, 10) || 0) * 100;

  const handleSave = async () => {
    if (!location?._id) return;
    if (!city) {
      Toast.show({ type: "error", text1: "Error", text2: "Pick a city" });
      return;
    }
    setSaving(true);
    try {
      if (city !== location.city)
        await dispatch(
          updatePitchCity({ locationId: location._id, city }),
        ).unwrap();
      if ((location.tournamentHirePerHour ?? 0) !== kobo)
        await dispatch(
          updateTournamentPricing({
            locationId: location._id,
            tournamentHirePerHour: kobo || null,
          }),
        ).unwrap();
      Toast.show({ type: "success", text1: "Tournament settings saved" });
      router.back();
    } catch (e) {
      showError(e, "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: screenBg }}>
      <Loader visible={saving} />
      <View className="pb-6 pt-16 px-[20px] flex-1">
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 32,
            marginBottom: 32,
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
            Tournament Settings
          </ThemedText>
        </View>

        {loadingLocation && !location ? (
          <View
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
          >
            <ThemedText
              lightColor="#999"
              darkColor="#666"
              style={{ fontSize: 14 }}
            >
              Loading your pitch...
            </ThemedText>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Current settings */}
            <View
              style={{
                backgroundColor: cardBg,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: cardBorder,
                padding: 20,
                marginBottom: 28,
              }}
            >
              <ThemedText
                lightColor="#888"
                darkColor="#666"
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                  marginBottom: 12,
                }}
              >
                {location?.name ?? "Your pitch"}
              </ThemedText>
              <ThemedText style={{ fontSize: 20, fontWeight: "700" }}>
                {location?.city ?? "No city yet"}
              </ThemedText>
              <ThemedText
                lightColor="#999"
                darkColor="#666"
                style={{ fontSize: 14, marginTop: 4 }}
              >
                {location?.tournamentHirePerHour
                  ? `${formatKoboAsNaira(location.tournamentHirePerHour)} / hour for tournaments`
                  : "No tournament price: agreed with each organiser"}
              </ThemedText>
            </View>

            {/* City */}
            <ThemedText
              style={{ fontSize: 14, fontWeight: "600", marginBottom: 10 }}
            >
              City
            </ThemedText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {TOURNAMENT_CITIES.map((x) => {
                const on = x === city;
                return (
                  <TouchableOpacity
                    key={x}
                    onPress={() => setCity(x)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: 10,
                      borderWidth: 1.5,
                      borderColor: on ? "#00FF94" : inputBorder,
                      backgroundColor: on
                        ? isDark
                          ? "#0D3B26"
                          : "#D4FFF0"
                        : "transparent",
                    }}
                  >
                    <ThemedText
                      style={{ fontSize: 14, fontWeight: on ? "600" : "400" }}
                    >
                      {x}
                    </ThemedText>
                  </TouchableOpacity>
                );
              })}
            </View>
            <ThemedText
              lightColor="#999"
              darkColor="#666"
              style={{ fontSize: 12, marginTop: 8, marginBottom: 24 }}
            >
              Tournaments are listed by city. Organisers can only book your
              pitch once it has one.
            </ThemedText>

            {/* Price */}
            <ThemedText
              style={{ fontSize: 14, fontWeight: "600", marginBottom: 10 }}
            >
              Tournament hire price
            </ThemedText>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                height: 56,
                borderWidth: 1.5,
                borderColor: inputBorder,
                borderRadius: 12,
                paddingHorizontal: 16,
              }}
            >
              <ThemedText style={{ fontSize: 16 }}>₦</ThemedText>
              <TextInput
                style={{
                  flex: 1,
                  fontSize: 16,
                  paddingHorizontal: 2,
                  color: isDark ? "#fff" : "#000",
                }}
                onChangeText={(text) => setPrice(text.replace(/[^0-9]/g, ""))}
                value={price ? Number(price).toLocaleString() : ""}
                placeholder="Leave empty to agree per tournament"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
              />
              <ThemedText style={{ fontSize: 16 }}>/ hour</ThemedText>
            </View>
            <ThemedText
              lightColor="#999"
              darkColor="#666"
              style={{ fontSize: 12, marginTop: 8 }}
            >
              {
                "Shown to organisers when they pick pitches. They pay you directly; i-One doesn't collect it."
              }
            </ThemedText>
          </ScrollView>
        )}

        {/* Save button */}
        <View className="mt-auto mb-[42px]" style={{ paddingTop: 16 }}>
          <TouchableOpacity
            onPress={handleSave}
            disabled={saving || !location}
            style={{
              backgroundColor: saving ? "#00FF9499" : "#00FF94",
              paddingVertical: 16,
              borderRadius: 10,
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontFamily: "Poppins_500Medium",
                fontSize: 15,
                color: "#fff",
              }}
            >
              {saving ? "Saving..." : "Save"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
