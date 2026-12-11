import React, { useCallback, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  Field,
  Label,
  Note,
  Outline,
  Pent,
  Screen,
  Solid,
  T,
} from "@/components/tournaments/ui";
import { fetchMyTeams } from "@/api/teamsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { playingNow, teamRole } from "@/utils/team";

// TM01 · My teams: teams you captain or play for; create one; open an invite
export default function MyTeams() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { mine, loadingMine, errorMine } = useAppSelector((s) => s.teams);
  const [code, setCode] = useState("");

  // Back from a team page (left, archived, renamed): show the latest.
  useFocusEffect(
    useCallback(() => {
      dispatch(fetchMyTeams());
    }, [dispatch]),
  );

  const openInvite = () => {
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) return;
    setCode("");
    router.push({ pathname: "/teams/join/[code]", params: { code: clean } });
  };

  return (
    <Screen title="My Teams">
      {!mine ? (
        loadingMine ? (
          <ActivityIndicator color={c.g} style={{ marginVertical: px(60) }} />
        ) : (
          <T s={26} c={c.sub} style={{ marginVertical: px(30) }}>
            {errorMine ?? ""}
          </T>
        )
      ) : (
        mine.map((t) => {
          const now = playingNow(t);
          return (
            <TouchableOpacity
              key={t._id}
              onPress={() =>
                router.push({
                  pathname: "/teams/[teamId]",
                  params: { teamId: t._id },
                })
              }
              accessibilityRole="button"
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(26),
                borderWidth: px(3),
                borderColor: c.line,
                borderRadius: px(24),
                padding: px(28),
                marginBottom: px(20),
              }}
            >
              <Pent name={t.name} color={t.colour} size={80} />
              <View style={{ flex: 1, gap: px(4) }}>
                <T s={29} w="600">
                  {t.name}
                </T>
                <T s={23} c={c.sub}>
                  {teamRole(t)}
                </T>
                {!!now && (
                  <T s={23} c={c.gDeep}>
                    {now}
                  </T>
                )}
              </View>
              <Feather name="arrow-right" size={px(36)} color={c.ink} />
            </TouchableOpacity>
          );
        })
      )}

      <Outline
        title="+ Create a team"
        onPress={() => router.push("/teams/create")}
        style={{ marginTop: px(10) }}
      />
      <Note top={16}>
        {mine?.length
          ? "Make your team once. Use it for every tournament."
          : "You're not in a team yet. Make one once and use it for every tournament, or join your friends' with their invite."}
      </Note>

      <T s={29} w="600" style={{ marginTop: px(50) }}>
        Have an invite?
      </T>
      <View style={{ marginTop: px(10) }}>
        <Label>Team code</Label>
        <View style={{ flexDirection: "row", gap: px(20) }}>
          <View style={{ flex: 1 }}>
            <Field
              value={code}
              onChangeText={(v) => setCode(v.toUpperCase())}
              placeholder="e.g. LION7K"
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={openInvite}
              maxLength={12}
            />
          </View>
          <Solid
            title="Open"
            disabled={code.trim().length < 4}
            onPress={openInvite}
            // Same height and corners as the code box beside it.
            style={{
              height: px(98),
              minHeight: 0,
              paddingVertical: 0,
              paddingHorizontal: px(40),
              borderRadius: px(20),
            }}
          />
        </View>
      </View>
    </Screen>
  );
}
