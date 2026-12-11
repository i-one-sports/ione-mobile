import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import {
  Note,
  Outline,
  Screen,
  Solid,
  T,
  Tag,
  TrophyIcon,
} from "@/components/tournaments/ui";
import { fetchTournament } from "@/api/tournamentsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { fDates, formatLabel } from "@/utils/tournament";
import { shareOnWhatsApp, shareText, tournamentLink } from "@/utils/team";

// TM05 · Tournament created: share the link. No teams are made here: each
// captain opens the link and enters their own. Shown after "Send for
// approval", and from the organiser's "Share" on the tournament page.
export default function ShareTournament() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);

  useEffect(() => {
    if (!t) dispatch(fetchTournament(id));
  }, [dispatch, id, t]);

  if (!t)
    return (
      <Screen title="">
        <ActivityIndicator color={c.g} style={{ marginTop: px(80) }} />
      </Screen>
    );

  const open = t.status === "OPEN";
  const link = tournamentLink(id);
  const message = `Enter your team in ${t.name} on i-One. ${fDates(t)}, ${t.teamCount} teams.\n${link}`;
  const goToTournament = () =>
    router.canGoBack()
      ? router.back()
      : router.replace({ pathname: "/tournaments/[id]", params: { id } });

  return (
    <Screen title="" onBack={goToTournament}>
      <View style={{ alignItems: "center", marginTop: px(20) }}>
        <View
          style={{
            width: px(130),
            height: px(130),
            borderRadius: px(65),
            backgroundColor: c.g,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <TrophyIcon size={64} color="#000" />
        </View>
        <T s={38} w="700" style={{ marginTop: px(30), textAlign: "center" }}>
          {open ? `${t.name} is open` : `${t.name} is ready`}
        </T>
        <T
          s={25}
          c={c.sub}
          style={{ marginTop: px(10), textAlign: "center", lineHeight: px(38) }}
        >
          Share the link. Captains open it and enter with their team.
        </T>
      </View>

      <View
        style={{
          marginTop: px(40),
          borderWidth: px(3),
          borderColor: c.line,
          borderRadius: px(20),
          overflow: "hidden",
        }}
      >
        <LinearGradient
          colors={["#1f9d55", "#0b5d31"]}
          style={{
            height: px(180),
            justifyContent: "flex-end",
            padding: px(20),
          }}
        >
          <View style={{ alignSelf: "flex-start" }}>
            <Tag
              dark
              text={`${formatLabel[t.format].toUpperCase()} · ${t.teamCount} TEAMS`}
            />
          </View>
        </LinearGradient>
        <View style={{ padding: px(22), gap: px(4) }}>
          <T s={28} w="600">
            {t.name}
          </T>
          <T s={23} c={c.sub}>
            {`${fDates(t)} · ${t.pitches.map((p) => p.name).join(" + ")} · ${t.teamsRegistered}/${t.teamCount} teams`}
          </T>
        </View>
      </View>

      <View
        style={{
          marginTop: px(26),
          borderWidth: px(3),
          borderStyle: "dashed",
          borderColor: c.g,
          backgroundColor: c.mint,
          borderRadius: px(20),
          padding: px(26),
          gap: px(16),
        }}
      >
        <View>
          <T s={22} c={c.sub}>
            Tournament link
          </T>
          <T s={27} w="600" numberOfLines={1}>
            {link.replace("https://", "")}
          </T>
        </View>
        <View style={{ flexDirection: "row", gap: px(18) }}>
          <Solid
            title="Share on WhatsApp"
            onPress={() => shareOnWhatsApp(message)}
            style={{ flex: 1 }}
          />
          <Outline
            title="More"
            onPress={() => shareText(message)}
            style={{ paddingHorizontal: px(36) }}
          />
        </View>
      </View>
      <Note top={18}>
        {open
          ? "No teams are made here. Each captain brings their own."
          : "Captains can enter once the pitches are approved. We'll tell you when entries open. No teams are made here: each captain brings their own."}
      </Note>

      <Outline
        title="Go to tournament"
        onPress={goToTournament}
        style={{ marginTop: px(34) }}
      />
    </Screen>
  );
}
