import { allSessions, getMyCurrentSession } from "@/api/sessions";
import { fetchTournaments } from "@/api/tournamentsThunk";
import TournamentCard from "@/components/tournaments/TournamentCard";
import { resetTournamentDraft } from "@/redux/reducers/tournaments";
import CustomDatePicker from "@/components/modals/CustomDatePicker";
import { DateStrip } from "@/components/sessions/DateStrip";
import { SessionCard } from "@/components/sessions/session-card";
import { SessionSkeletonCard } from "@/components/sessions/SessionSkeletonCard";
import { SessionsHeader } from "@/components/sessions/SessionsHeader";
import {
  DateItem,
  Match,
  ScheduleProps,
  SessionTab,
  TAB_ROUTE_MAP,
} from "@/components/sessions/types";
import SafeAreaScreen from "@/components/SafeAreaScreen";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  SegmentedControl,
  SegmentedTab,
} from "@/components/ui/SegmentedControl";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { router, useFocusEffect } from "expo-router";
import CurrentSessionCard from "@/components/sessions/CurrentSessionCard";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRequireSignIn } from "@/components/guest/SignInPrompt";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

const TABS: SegmentedTab<SessionTab>[] = [
  { key: "all", label: "All" },
  { key: "friendlies", label: "Friendly" },
  { key: "tournaments", label: "Tournament" },
  //   { key: "sets", label: "Sets" },
];

export default function SessionsScreen({
  initialTab = "all",
  title = "Sessions",
}: ScheduleProps = {}) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const [activeTab, setActiveTab] = useState<SessionTab>(initialTab);
  const [dates, setDates] = useState<DateItem[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isCalendarVisible, setCalendarVisible] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);

  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((s) => s.auth);
  // Guests browse around Home's location (or Lagos). /sessions/my-current
  // needs an account, so it's only loaded when signed in.
  const isGuest = !isAuthenticated;
  const guest = useAppSelector((s) => s.guest);
  const requireSignIn = useRequireSignIn();
  const loadSessions = useCallback(() => {
    if (isGuest) {
      return Promise.all([
        dispatch(allSessions({ lat: guest.lat, lng: guest.lng })),
      ]);
    }
    if (!user?.location?.coordinates) return Promise.resolve([]);
    const [lat, lng] = user.location.coordinates;
    return Promise.all([dispatch(allSessions({ lat, lng }))]);
  }, [dispatch, isGuest, guest.lat, guest.lng, user]);
  const { all, loadingAll, errorAll, myCurrentSession } = useAppSelector(
    (s) => s.sessions,
  );
  // The Tournament tab lists real tournaments (/tournaments), not sessions.
  const {
    list: tournaments,
    loadingList: loadingTournaments,
    errorList: errorTournaments,
  } = useAppSelector((s) => s.tournaments);

  // Coming back from a session (joined, left, deleted, paid): refresh the
  // pinned "current session" card.
  useFocusEffect(
    useCallback(() => {
      if (!isGuest) dispatch(getMyCurrentSession());
    }, [dispatch, isGuest]),
  );

  const screenBg = isDark ? "#000" : "#FAFAFA";
  const mutedText = isDark ? "#555" : "#999";
  const primaryText = isDark ? "#FFF" : "#111";

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const loadTournaments = useCallback(
    () => dispatch(fetchTournaments()),
    [dispatch],
  );
  // On open too, so the tab's count is right before it's tapped.
  useEffect(() => {
    loadTournaments();
  }, [loadTournaments]);

  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    setDates(
      Array.from({ length: 30 }, (_, i) => {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        return {
          id: d.getTime(),
          dateNumber: `${d.getDate()}`,
          dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
          isToday: i === 0,
        };
      }),
    );
  }, []);

  const formattedMatches: Match[] = useMemo(() => {
    if (!all || all.length === 0) return [];
    return all.map((session: any) => {
      // Guests get no people in responses (no captain or member list).
      const captainName = session.captain
        ? session.captain.nickname ||
          session.captain.firstName ||
          session.captain.username ||
          "Unknown"
        : null;
      const hasJoined =
        session.members?.some(
          (m: any) => m._id === user?._id || m.userId === user?._id,
        ) ?? false;
      const startTime = session.startTime
        ? new Date(session.startTime).toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })
        : "TBD";
      const minute =
        session.inProgress && session.startTime
          ? `${Math.max(0, Math.floor((Date.now() - new Date(session.startTime).getTime()) / 60000))}'`
          : "0'";
      return {
        sessionId: session._id,
        locationId: session.location?._id,
        captainName,
        locationName: session.location?.name || "Unknown Location",
        matchType: session.matchType || "friendly",
        time: startTime,
        minute,
        playerCount: session.members?.length ?? session.memberCount ?? 0,
        maxPlayers: session.maxNumber || 0,
        paymentRequired: Boolean(session.paymentRequired),
        paymentStatus: session.paymentStatus,
        paymentAmount: session.paymentAmount || 0,
        paymentMode: session.paymentMode,
        paymentTarget: session.paymentTarget || 0,
        allPaymentsCompleted: Boolean(session.allPaymentsCompleted),
        inProgress: Boolean(session.inProgress),
        finished: Boolean(session.finished),
        cancelled:
          session.status === "CANCELLED" || session.status === "REFUNDED",
        isFull: Boolean(session.isFull),
        joined: hasJoined,
        sessionData: session,
      };
    });
  }, [all, user]);

  // Cancelled sessions stay in /sessions/all (the server never marks them
  // finished). Keep one only for its members, until its start time.
  const visibleMatches = useMemo(() => {
    const now = Date.now();
    return formattedMatches.filter((m) => {
      if (!m.cancelled) return true;
      const start = m.sessionData?.startTime
        ? new Date(m.sessionData.startTime).getTime()
        : null;
      return m.joined && (start === null || start > now);
    });
  }, [formattedMatches]);

  const sameDay = (iso: string, day: Date) => {
    const d = new Date(iso);
    return (
      d.getFullYear() === day.getFullYear() &&
      d.getMonth() === day.getMonth() &&
      d.getDate() === day.getDate()
    );
  };
  const filteredTournaments = useMemo(
    () =>
      selectedDate
        ? tournaments.filter((t) =>
            (t.days ?? []).some((d) => sameDay(d.startsAt, selectedDate)),
          )
        : tournaments,
    [tournaments, selectedDate],
  );

  const filteredMatches = useMemo(() => {
    let list = visibleMatches;
    if (activeTab === "friendlies")
      list = list.filter((m) => m.matchType.toLowerCase() === "friendly");
    else if (activeTab === "tournaments")
      list = list.filter((m) => m.matchType.toLowerCase() === "tournament");
    // else if (activeTab === "sets")
    //   list = list.filter((m) => m.matchType.toLowerCase() === "set");
    if (selectedDate) {
      list = list.filter((m) => {
        if (!m.sessionData?.startTime) return true;
        const d = new Date(m.sessionData.startTime);
        return (
          d.getFullYear() === selectedDate.getFullYear() &&
          d.getMonth() === selectedDate.getMonth() &&
          d.getDate() === selectedDate.getDate()
        );
      });
    }
    return list;
  }, [visibleMatches, activeTab, selectedDate]);

  const matchTypeForTab: Record<SessionTab, string> = {
    all: "",
    friendlies: "friendly",
    tournaments: "tournament",
    // sets: "set",
  };

  const tabs = useMemo(
    () =>
      TABS.map((t) => ({
        ...t,
        count:
          t.key === "tournaments"
            ? tournaments.length
            : t.key === "all"
              ? visibleMatches.length
              : visibleMatches.filter(
                  (m) => m.matchType.toLowerCase() === matchTypeForTab[t.key],
                ).length,
      })),
    [visibleMatches, tournaments.length],
  );

  const handleDatePress = (item: DateItem) => {
    const d = new Date(item.id);
    setSelectedDate((prev) => (prev?.getTime() === item.id ? null : d));
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      loadSessions(),
      loadTournaments(),
      isGuest ? null : dispatch(getMyCurrentSession()),
    ]);
    setRefreshing(false);
  }, [loadSessions, loadTournaments, isGuest, dispatch]);

  const onTournaments = activeTab === "tournaments";
  const createTournament = () => {
    if (!requireSignIn("create a tournament")) return;
    // Fresh defaults (a week from today), as on the Tournaments tab.
    dispatch(resetTournamentDraft());
    router.push("/tournaments/create/basics");
  };

  const handleNewGame = () => {
    if (onTournaments) return createTournament();
    if (!requireSignIn("start a game")) return;
    const route = TAB_ROUTE_MAP[activeTab];
    router.push(
      route
        ? {
            pathname: `/${route}` as any,
            params: { locationId: formattedMatches[0]?.locationId },
          }
        : "/",
    );
  };

  const showSkeletons =
    refreshing ||
    (onTournaments ? loadingTournaments && !tournaments.length : loadingAll);
  const listError = onTournaments ? errorTournaments : errorAll;
  const dayText = selectedDate?.toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const kind =
    activeTab === "tournaments"
      ? "tournaments"
      : activeTab === "friendlies"
        ? "friendlies"
        : "sessions";

  return (
    <SafeAreaScreen style={{ backgroundColor: screenBg }}>
      <SessionsHeader
        title={title}
        isDark={isDark}
        onCalendarPress={() => setCalendarVisible(true)}
        onNewGame={handleNewGame}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#00FF94"
            colors={["#00FF94"]}
          />
        }
      >
        <CustomDatePicker
          date={calendarDate}
          isVisible={isCalendarVisible}
          onClose={() => setCalendarVisible(false)}
          onChange={(d) => {
            setCalendarDate(d);
            setSelectedDate(d);
          }}
        />

        {!isGuest && myCurrentSession && (
          <CurrentSessionCard
            session={myCurrentSession}
            isDark={isDark}
            onPress={() =>
              router.push({
                pathname: "/joinsession",
                params: { sessionId: myCurrentSession._id },
              })
            }
          />
        )}

        <View style={{ marginBottom: 20 }}>
          <DateStrip
            dates={dates}
            selectedDate={selectedDate}
            onDatePress={handleDatePress}
            isDark={isDark}
          />
        </View>

        <View style={{ marginHorizontal: 24, marginBottom: 16 }}>
          <SegmentedControl
            tabs={tabs}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            isDark={isDark}
          />
        </View>

        {selectedDate && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 24,
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 12, color: mutedText }}>
              {"Showing · "}
              <Text style={{ fontWeight: "700", color: primaryText }}>
                {selectedDate.toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </Text>
            </Text>
            <TouchableOpacity onPress={() => setSelectedDate(null)}>
              <Text
                style={{ fontSize: 12, color: "#00CC77", fontWeight: "600" }}
              >
                Clear
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ paddingHorizontal: 20 }}>
          {showSkeletons ? (
            [1, 2, 3].map((n) => (
              <SessionSkeletonCard key={n} isDark={isDark} />
            ))
          ) : listError ? (
            <View style={{ alignItems: "center", paddingVertical: 60 }}>
              <Ionicons name="wifi-outline" size={40} color={mutedText} />
              <Text
                style={{
                  color: mutedText,
                  marginTop: 12,
                  fontSize: 14,
                  textAlign: "center",
                }}
              >
                {listError}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  onTournaments ? loadTournaments() : loadSessions()
                }
                style={{
                  marginTop: 16,
                  backgroundColor: "#00FF94",
                  borderRadius: 10,
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                }}
              >
                <Text style={{ fontWeight: "700", fontSize: 13 }}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : onTournaments ? (
            filteredTournaments.length === 0 ? (
              <EmptyState
                icon="trophy-outline"
                title="No tournaments found"
                message={
                  selectedDate
                    ? `No tournaments on ${dayText}. Try another day or clear the filter.`
                    : "No tournaments are open right now. Create one!"
                }
                ctaLabel="Create a tournament"
                ctaIcon="add"
                onCta={createTournament}
                isDark={isDark}
              />
            ) : (
              filteredTournaments.map((t) => (
                <TournamentCard
                  key={t._id}
                  tournament={t}
                  onPress={() => router.push(`/tournaments/${t._id}`)}
                />
              ))
            )
          ) : filteredMatches.length === 0 ? (
            <EmptyState
              icon="football-outline"
              title={`No ${kind} found`}
              message={
                selectedDate
                  ? `No ${kind} on ${dayText}. Try another day or clear the filter.`
                  : `No ${kind} open right now. Start one!`
              }
              ctaLabel="Start a Game"
              ctaIcon="add"
              onCta={handleNewGame}
              isDark={isDark}
            />
          ) : (
            filteredMatches.map((match, idx) => (
              <SessionCard
                key={match.sessionId || idx}
                match={match}
                sessionData={match.sessionData}
              />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaScreen>
  );
}
