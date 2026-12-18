import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { T } from "@/components/tournaments/ui";
import TournamentCard from "@/components/tournaments/TournamentCard";
import CreateFab from "@/components/tournaments/CreateFab";
import { TournamentSkeletonCard } from "@/components/tournaments/tournament-skeleton-card";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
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

// "MINE": tournaments I organise, drafts and ones waiting for pitch owners
// included (the public list only has open, running and finished ones).
type Filter = TournamentFormat | "MINE" | null;
// One line of tabs (short labels so five fit across a phone).
const FILTER_TABS: { key: NonNullable<Filter> | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "KNOCKOUT", label: "Knockout" },
  { key: "LEAGUE", label: "League" },
  { key: "GROUPS_KNOCKOUT", label: "Groups" },
];

// T01 · Tournaments
export default function Tournaments() {
  const c = useTournamentColors();
  const isDark = useColorScheme() === "dark";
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
  // Scrolling to the end loads the next page under the cards (a spinner);
  // anything else loads a fresh list (grey cards in place of the old ones).
  const [loadingMore, setLoadingMore] = useState(false);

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
  // A new filter, search or first open: the old cards would be wrong.
  const freshLoad = loading && !refreshing && !loadingMore;

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };
  const more =
    !showMine &&
    !!listPagination &&
    listPagination.page * listPagination.limit < listPagination.total;

  const createTournament = () => {
    // Fresh defaults (a week from today) for every new tournament.
    dispatch(resetTournamentDraft());
    router.push("/tournaments/create/basics");
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* Title, search and filters stay put; only the cards scroll. */}
      <View
        style={{
          paddingTop: top + px(10),
          paddingHorizontal: px(48),
          backgroundColor: c.bg,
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

        <View style={{ marginVertical: px(28) }}>
          <SegmentedControl
            tabs={[
              ...FILTER_TABS,
              ...(isAuthenticated
                ? [{ key: "MINE" as const, label: "Mine" }]
                : []),
            ]}
            activeTab={filter ?? "ALL"}
            onTabChange={(key) => setFilter(key === "ALL" ? null : key)}
            isDark={false}
          />
        </View>
      </View>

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
          if (nearEnd && more && !loadingList) {
            setLoadingMore(true);
            load((listPagination?.page ?? 1) + 1).finally(() =>
              setLoadingMore(false),
            );
          }
        }}
        scrollEventThrottle={200}
        contentContainerStyle={{
          paddingTop: px(4),
          paddingHorizontal: px(48),
          paddingBottom: bottom + px(380),
        }}
      >
        {isAuthenticated && (invites > 0 || refereeing > 0) && (
          <TouchableOpacity
            onPress={() => router.push("/tournaments/refereeing")}
            accessibilityRole="button"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: px(20),
              marginBottom: px(28),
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

        <View style={{ gap: px(27) }}>
          {!freshLoad &&
            list.map((t) => (
              <TournamentCard
                key={t._id}
                tournament={t}
                showStatus={showMine}
                onPress={() => router.push(`/tournaments/${t._id}`)}
              />
            ))}
          {freshLoad &&
            [1, 2, 3].map((n) => (
              <TournamentSkeletonCard key={n} isDark={isDark} />
            ))}
          {loading && loadingMore && (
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
      </ScrollView>

      {isAuthenticated && <CreateFab onCreate={createTournament} />}
    </View>
  );
}
