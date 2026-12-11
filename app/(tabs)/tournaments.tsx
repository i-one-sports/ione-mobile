import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Outline, T } from "@/components/tournaments/ui";
import TournamentCard from "@/components/tournaments/TournamentCard";
import { ThemedText } from "@/components/ThemedText";
import { TournamentFormat } from "@/components/typings/tournament";
import {
  fetchMyTournamentRefereeing,
  fetchMyTournaments,
  fetchTournaments,
} from "@/api/tournamentsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { resetTournamentDraft } from "@/redux/reducers/tournaments";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { formatLabel } from "@/utils/tournament";

// "MINE": tournaments I organise, drafts and ones waiting for pitch owners
// included (the public list only has open, running and finished ones).
type Filter = TournamentFormat | "MINE" | null;
const FILTERS: Filter[] = [null, "KNOCKOUT", "LEAGUE", "GROUPS_KNOCKOUT"];

// T01 · Tournaments
export default function Tournaments() {
  const c = useTournamentColors();
  const { top, bottom } = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAppSelector((s) => s.auth);
  const {
    list: publicList,
    loadingList,
    errorList,
    listPagination,
    mine,
    loadingMine,
    errorMine,
    myRefereeing,
  } = useAppSelector((s) => s.tournaments);
  const me = useAppSelector((s) => s.auth.user?._id);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>(null);
  const showMine = filter === "MINE";
  const format = showMine ? null : filter;
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    (page = 1) =>
      showMine
        ? dispatch(fetchMyTournaments())
        : dispatch(
            fetchTournaments({
              ...(format && { format }),
              ...(q.trim() && { q: q.trim() }),
              page,
            }),
          ),
    [dispatch, format, q, showMine],
  );

  // Search as they type, after a short pause (Mine is searched here).
  const searchKey = showMine ? "" : q;
  useEffect(() => {
    const timer = setTimeout(() => load(), searchKey ? 350 : 0);
    return () => clearTimeout(timer);
  }, [load, searchKey]);

  // Referee invites waiting for an answer, and pitches I referee.
  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) dispatch(fetchMyTournamentRefereeing());
    }, [dispatch, isAuthenticated]),
  );
  const invites = myRefereeing.filter(
    (r) =>
      r.status === "INVITED" &&
      r.mode === "OWN_PHONE" &&
      (typeof r.user === "string" ? r.user : r.user?._id) === me,
  ).length;
  const refereeing = myRefereeing.filter((r) => r.status === "ACCEPTED").length;

  const needle = q.trim().toLowerCase();
  const list = showMine
    ? mine.filter(
        (t) =>
          !needle ||
          [t.name, ...t.pitches.map((p) => p.name)].some((x) =>
            x.toLowerCase().includes(needle),
          ),
      )
    : publicList;
  const loading = showMine ? loadingMine : loadingList;
  const error = showMine ? errorMine : errorList;

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };
  const more =
    !showMine &&
    !!listPagination &&
    listPagination.page * listPagination.limit < listPagination.total;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={c.g}
          colors={[c.g]}
        />
      }
      onScroll={({ nativeEvent: e }) => {
        const nearEnd =
          e.layoutMeasurement.height + e.contentOffset.y >
          e.contentSize.height - 400;
        if (nearEnd && more && !loadingList)
          load((listPagination?.page ?? 1) + 1);
      }}
      scrollEventThrottle={200}
      contentContainerStyle={{
        paddingTop: top + px(10),
        paddingHorizontal: px(48),
        paddingBottom: bottom + px(160),
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <ThemedText
          // Development only: hold the title for the team sheet screens.
          onLongPress={
            __DEV__
              ? () => router.push("/tournaments/lineup-preview")
              : undefined
          }
          style={{ fontSize: 22, fontWeight: "800", letterSpacing: -0.5 }}
        >
          Tournaments
        </ThemedText>
        <View style={{ flexDirection: "row", gap: px(14) }}>
          {isAuthenticated && (
            <TouchableOpacity
              onPress={() => router.push("/teams")}
              accessibilityRole="button"
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(14),
                borderWidth: px(3),
                borderColor: c.gDeep,
                borderRadius: 99,
                paddingHorizontal: px(24),
                paddingVertical: px(6),
              }}
            >
              <Feather name="users" size={px(28)} color={c.gDeep} />
              <T s={26} w="600" c={c.gDeep}>
                My teams
              </T>
            </TouchableOpacity>
          )}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: px(14),
              backgroundColor: c.mintTag,
              borderRadius: 99,
              paddingHorizontal: px(24),
              paddingVertical: px(8),
            }}
          >
            <Feather name="map-pin" size={px(28)} color={c.gDeep} />
            <T s={26} w="600" c={c.gDeep}>
              Lagos
            </T>
          </View>
        </View>
      </View>

      {isAuthenticated && (invites > 0 || refereeing > 0) && (
        <TouchableOpacity
          onPress={() => router.push("/tournaments/refereeing")}
          accessibilityRole="button"
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: px(20),
            marginTop: px(30),
            backgroundColor: invites ? c.amberBg : c.banner,
            borderLeftWidth: px(9),
            borderLeftColor: invites ? c.amber : c.bannerLine,
            borderRadius: px(16),
            paddingHorizontal: px(28),
            paddingVertical: px(22),
          }}
        >
          <Feather name="flag" size={px(34)} color={c.ink} />
          <T s={27} w="600" style={{ flex: 1 }}>
            {invites
              ? `${invites} referee ${invites === 1 ? "invite" : "invites"} to answer`
              : `You're refereeing ${refereeing} ${refereeing === 1 ? "pitch" : "pitches"}`}
          </T>
          <Feather name="chevron-right" size={px(36)} color={c.ink} />
        </TouchableOpacity>
      )}

      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search tournaments or pitches"
        placeholderTextColor={c.sub + "A0"}
        style={{
          height: px(102),
          marginTop: px(36),
          borderWidth: px(3),
          borderColor: c.line,
          borderRadius: px(20),
          paddingHorizontal: px(30),
          color: c.ink,
          fontSize: px(29),
        }}
      />

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: px(18),
          marginVertical: px(28),
        }}
      >
        {[...FILTERS, ...(isAuthenticated ? (["MINE"] as const) : [])].map(
          (f) => {
            const on = f === filter;
            return (
              <TouchableOpacity
                key={f ?? "all"}
                onPress={() => setFilter(f)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={{
                  backgroundColor: on ? c.g : c.chip,
                  borderRadius: px(12),
                  paddingHorizontal: px(21),
                  paddingVertical: px(9),
                }}
              >
                <T s={27} w="600" c={on ? c.onG : c.ink}>
                  {f === "MINE" ? "Mine" : f ? formatLabel[f] : "All"}
                </T>
              </TouchableOpacity>
            );
          },
        )}
      </View>

      <View style={{ gap: px(27) }}>
        {list.map((t) => (
          <TournamentCard
            key={t._id}
            tournament={t}
            showStatus={showMine}
            onPress={() => router.push(`/tournaments/${t._id}`)}
          />
        ))}
        {loading && !refreshing && (
          <ActivityIndicator color={c.g} style={{ marginVertical: px(40) }} />
        )}
        {!list.length && !loading && (
          <View style={{ alignItems: "center", paddingVertical: px(90) }}>
            <T s={32} w="600">
              {error
                ? "Couldn't load tournaments"
                : showMine
                  ? "You haven't created one yet"
                  : "No tournaments found"}
            </T>
            <T
              s={26}
              c={error ? c.gDeep : c.sub}
              onPress={error ? () => load() : undefined}
            >
              {error
                ? "Tap to try again"
                : isAuthenticated
                  ? "Try another search, or create one."
                  : "Try another search."}
            </T>
          </View>
        )}
      </View>

      {isAuthenticated && (
        <Outline
          title="Create New Tournament"
          onPress={() => {
            // Fresh defaults (a week from today) for every new tournament.
            dispatch(resetTournamentDraft());
            router.push("/tournaments/create/basics");
          }}
          icon={<Feather name="plus" size={px(40)} color={c.gDeep} />}
          style={{ marginTop: px(36) }}
        />
      )}
    </ScrollView>
  );
}
