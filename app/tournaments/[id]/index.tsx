import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Toast } from "toastify-react-native";
import FixtureList, { Bracket } from "@/components/tournaments/Fixtures";
import Standings from "@/components/tournaments/Standings";
import EnterPanel from "@/components/tournaments/EnterPanel";
import { TeamSheetCard } from "@/components/tournaments/Lineup";
import { useRequireSignIn } from "@/components/guest/SignInPrompt";
import {
  Banner,
  ButtonPair,
  Note,
  Outline,
  Pent,
  Row,
  Screen,
  Solid,
  T,
  Tabs,
  TrophyIcon,
} from "@/components/tournaments/ui";
import {
  closeEntries,
  fetchBracket,
  fetchFixtures,
  fetchMyTeam,
  fetchStandings,
  fetchTournament,
  fetchTournamentStats,
  submitTournament,
} from "@/api/tournamentsThunk";
import {
  Fixture,
  TeamSummary,
  TournamentFormat,
  TournamentStatus,
} from "@/components/typings/tournament";
import useTournamentStream from "@/hooks/useTournamentStream";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  fCountdown,
  fDay,
  feeLabel,
  formatLabel,
  fDates,
  fHours,
  naira,
  nextSheetDue,
  personName,
  placeName,
  plural,
  prizeText,
  showError,
  statusLabel,
  EDITABLE_STATUSES,
} from "@/utils/tournament";

type Tab = "Teams" | "Fixtures" | "Table" | "Bracket" | "Stats" | "Rewards";

const BEFORE_PLAY: TournamentStatus[] = [
  "DRAFT",
  "PENDING_PITCH_APPROVAL",
  "OPEN",
  "AWAITING_DECISION",
  "TEAMS_LOCKED",
];

const tabsOf = (
  format: TournamentFormat,
  status: TournamentStatus,
  signedIn: boolean,
): Tab[] => {
  if (BEFORE_PLAY.includes(status)) return ["Teams", "Fixtures", "Rewards"];
  // Stats names players, so it's for signed-in users only.
  const stats: Tab[] = signedIn ? ["Stats"] : [];
  if (format === "GROUPS_KNOCKOUT")
    return ["Fixtures", "Table", "Bracket", ...stats, "Rewards"];
  if (format === "LEAGUE")
    return ["Teams", "Fixtures", "Table", ...stats, "Rewards"];
  return ["Teams", "Fixtures", "Bracket", ...stats, "Rewards"];
};

// T06 · Tournament details, with T12 (Fixtures) and T13 (Table) as tabs
export default function TournamentDetails() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  // request: opened from a TOURNAMENT_ENTRY_REQUEST push (captain).
  const params = useLocalSearchParams<{
    id: string;
    tab?: Tab;
    request?: string;
  }>();
  const id = params.id;
  const { isAuthenticated } = useAppSelector((s) => s.auth);
  // Brings a guest from a shared link back here after signing in.
  const requireSignIn = useRequireSignIn();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const teams = useAppSelector((s) => s.tournaments.teams[id]);
  const myTeam = useAppSelector((s) => s.tournaments.myTeam[id]);
  const fixtures = useAppSelector((s) => s.tournaments.fixtures[id]);
  const bracket = useAppSelector((s) => s.tournaments.bracket[id]);
  const standings = useAppSelector((s) => s.tournaments.standings[id]);
  const stats = useAppSelector((s) => s.tournaments.stats[id]);
  const { errorDetail, loadingAction } = useAppSelector((s) => s.tournaments);

  const [tab, setTab] = useState<Tab | undefined>(params.tab);

  useEffect(() => {
    dispatch(fetchTournament(id));
    if (isAuthenticated) dispatch(fetchMyTeam(id));
  }, [dispatch, id, isAuthenticated]);

  const published = !!t?.fixturesPublished;
  const format = t?.format;
  useEffect(() => {
    if (!published || !format) return;
    dispatch(fetchFixtures(id));
    if (format !== "LEAGUE") dispatch(fetchBracket(id));
    if (format !== "KNOCKOUT") dispatch(fetchStandings(id));
    if (isAuthenticated) dispatch(fetchTournamentStats(id));
  }, [dispatch, id, published, format, isAuthenticated]);

  useTournamentStream(id, true, (event) => {
    if (event === "pool.updated" || event === "registration.updated") {
      if (isAuthenticated) dispatch(fetchMyTeam(id));
    }
    if (event === "bracket.updated" || event === "match.updated") {
      if (format && format !== "LEAGUE") dispatch(fetchBracket(id));
    }
    if (
      event === "match.updated" ||
      event === "schedule.shifted" ||
      event === "schedule.postponed" ||
      event === "lineup.updated" ||
      event === "lineups.locked"
    )
      dispatch(fetchFixtures(id));
    if (event === "standings.updated" && format !== "KNOCKOUT")
      dispatch(fetchStandings(id));
    if (event === "match.updated" && isAuthenticated)
      dispatch(fetchTournamentStats(id));
    if (event === "schedule.shifted")
      Toast.show({
        type: "info",
        text1: "The schedule moved",
        text2: "Check your next match time.",
      });
    if (event === "schedule.postponed")
      Toast.show({
        type: "info",
        text1: "Matches were postponed",
        text2: "Check Fixtures for the new day and time.",
      });
  });

  if (!t)
    return (
      <Screen title="Tournament">
        <View style={{ alignItems: "center", paddingVertical: px(120) }}>
          {errorDetail ? (
            <T s={28} c={c.gDeep} onPress={() => dispatch(fetchTournament(id))}>
              {errorDetail} · Try again
            </T>
          ) : (
            <ActivityIndicator color={c.g} />
          )}
        </View>
      </Screen>
    );

  const tabs = tabsOf(t.format, t.status, isAuthenticated);
  const current = tab && tabs.includes(tab) ? tab : tabs[0];
  const open = t.status === "OPEN";
  const organiser = !!t.isOrganiser;
  const list = fixtures?.fixtures ?? t.fixtures ?? [];
  // Organiser, once the schedule is out: move unplayed matches to another day.
  const canPostpone =
    organiser &&
    (t.status === "SCHEDULED" || t.status === "LIVE") &&
    list.some((f) => f.status === "SCHEDULED");
  const tables = standings ?? t.standings ?? [];

  const lines = open
    ? [t.pitches.map((p) => p.name).join(" + "), `${fDates(t)} · ${fHours(t)}`]
    : [
        `${t.format === "GROUPS_KNOCKOUT" ? "Groups + Knockout" : formatLabel[t.format]} · ${plural(t.pitches.length, "pitch", "pitches")}`,
        `${fDates(t)} · ${statusLabel[t.status]}`,
      ];

  const declined = t.pitches
    .filter((p) => p.status === "DECLINED")
    .map((p) => p.name);
  const left = new Date(t.entry.closesAt).getTime() - Date.now();
  const facts = [
    ["Format", `${formatLabel[t.format]} · ${t.teamCount} teams`],
    ["Teams", `${t.playersPerSide}-a-side · squad of ${t.squadSize}`],
    ["Entry", feeLabel(t.entry, " per ")],
    ["Prize money", prizeText(t.prize)],
  ];

  const banner = open ? (
    <Banner
      title={`Entries open · closes ${left > 0 ? `in ${fCountdown(left)}` : fDay(t.entry.closesAt)}`}
      text={`${t.teamsRegistered} of ${t.teamCount} teams · ${plural(t.spotsLeft, "spot", "spots")} left`}
    />
  ) : t.status === "CANCELLED" ? (
    <Banner
      amber
      title="Cancelled"
      text={t.cancelledReason ?? "Everyone who paid is refunded."}
    />
  ) : t.status === "PENDING_PITCH_APPROVAL" ? (
    <Banner
      amber
      title={
        organiser && t.approval?.suggestedDays
          ? `Owners suggested new hours for ${plural(t.approval.suggestedDays, "day", "days")}`
          : organiser &&
              t.approval &&
              !t.approval.pendingDays &&
              !t.approval.fits
            ? "Not enough pitch time"
            : "Waiting for pitch owners"
      }
      text={
        organiser &&
        t.approval &&
        !t.approval.pendingDays &&
        !t.approval.suggestedDays &&
        !t.approval.fits
          ? "Ask another pitch or day, or move back to draft."
          : "Entries open once the owners have answered and every match fits."
      }
    />
  ) : t.status === "DRAFT" && declined.length ? (
    <Banner
      amber
      title={`${declined.join(", ")} declined`}
      text={
        organiser
          ? "Pick another pitch and send it for approval again."
          : "The organiser is picking another pitch."
      }
    />
  ) : null;

  // LU01: the captain's next match whose team sheet isn't in yet.
  const sheetDue = myTeam?.isCaptain
    ? nextSheetDue(list, myTeam._id)
    : undefined;

  const openMatch = (f: Fixture) =>
    router.push({
      pathname: "/tournaments/[id]/match/[matchId]",
      params: { id, matchId: f._id },
    });

  const send = () =>
    dispatch(submitTournament(id))
      .unwrap()
      .catch((e) => showError(e, "Couldn't send for approval"));
  const close = () =>
    dispatch(closeEntries(id))
      .unwrap()
      .then(() => dispatch(fetchTournament(id)))
      .catch((e) => showError(e, "Couldn't close entries"));

  // Organiser's next step for this status.
  const organiserAction = (() => {
    if (!organiser) return null;
    switch (t.status) {
      case "DRAFT":
        return declined.length
          ? {
              title: "Change pitches",
              onPress: () => router.push(`/tournaments/${id}/pitches`),
            }
          : { title: "Send for approval", onPress: send };
      case "PENDING_PITCH_APPROVAL":
        return {
          title: t.approval?.suggestedDays
            ? "Answer new hours"
            : "Pitch approvals",
          onPress: () => router.push(`/tournaments/${id}/approvals`),
        };
      case "OPEN":
        return t.spotsLeft === 0
          ? { title: "Close entries now", onPress: close }
          : null;
      case "AWAITING_DECISION":
        return {
          title: "Decide what's next",
          onPress: () => router.push(`/tournaments/${id}/deadline`),
        };
      case "TEAMS_LOCKED":
        return {
          title: t.fundsReleased ? "Draw fixtures" : "Review teams",
          onPress: () => router.push(`/tournaments/${id}/teams-review`),
        };
      default:
        return null;
    }
  })();

  return (
    <Screen title={t.name} lines={lines} bookmark banner={banner}>
      {open && (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "space-between",
            rowGap: px(21),
            marginTop: px(38),
          }}
        >
          {facts.map(([label, value]) => (
            <View
              key={label}
              style={{
                width: "48.7%",
                backgroundColor: c.row,
                borderRadius: px(26),
                paddingHorizontal: px(26),
                paddingVertical: px(20),
                gap: px(4),
              }}
            >
              <T s={24} c={c.sub}>
                {label}
              </T>
              <T s={29} w="600" numberOfLines={1} adjustsFontSizeToFit>
                {value}
              </T>
            </View>
          ))}
        </View>
      )}

      <Tabs tabs={tabs} value={current} onChange={setTab} />

      {current === "Teams" && (
        <Teams
          teams={teams ?? []}
          open={open}
          teamCount={t.teamCount}
          myTeamId={myTeam?._id}
        />
      )}
      {current === "Fixtures" &&
        (list.length ? (
          <>
            <FixtureList
              fixtures={list}
              onPress={openMatch}
              note={`${t.matchLengthMin}-min matches · ${t.changeoverMin}-min changeover${t.format === "LEAGUE" ? "" : " · knockout draws go to penalties"}`}
            />
            {canPostpone && (
              <Outline
                title="Postpone matches"
                onPress={() => router.push(`/tournaments/${id}/postpone`)}
                style={{ marginTop: px(28) }}
              />
            )}
          </>
        ) : (
          <Empty text="Fixtures come out once entries close and teams are confirmed." />
        ))}
      {current === "Table" &&
        (tables.length ? (
          <Standings
            groups={tables}
            qualify={t.groups?.advancePerGroup ?? 0}
            note={`Win 3 · Draw 1 · Loss 0. Level on points → goal difference → goals scored → head-to-head.${t.groups ? ` Top ${t.groups.advancePerGroup} in each group go through.` : ""}`}
          />
        ) : (
          <Empty text="The table fills in once matches are played." />
        ))}
      {current === "Bracket" &&
        (bracket?.rounds.length ? (
          <Bracket
            fixtures={bracket.rounds.flatMap((r) => r.matches)}
            onPress={openMatch}
          />
        ) : (
          <Empty text="The bracket comes out with the fixtures." />
        ))}
      {current === "Stats" &&
        (stats?.length ? (
          <View style={{ marginTop: px(20) }}>
            <View
              style={{
                flexDirection: "row",
                paddingVertical: px(14),
                borderBottomWidth: px(3),
                borderBottomColor: c.line,
              }}
            >
              <T s={23} c={c.sub} style={{ flex: 1 }}>
                Player
              </T>
              {["P", "G", "A"].map((h) => (
                <T
                  key={h}
                  s={23}
                  c={c.sub}
                  style={{ width: px(70), textAlign: "center" }}
                >
                  {h}
                </T>
              ))}
            </View>
            {stats.map((p) => (
              <View
                key={p.user._id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: px(20),
                  borderBottomWidth: px(3),
                  borderBottomColor: c.line,
                }}
              >
                <T s={27} w="600" style={{ width: px(50) }}>
                  {p.position}
                </T>
                <T s={28} numberOfLines={1} style={{ flex: 1 }}>
                  {personName(p.user)}
                </T>
                {[p.matches, p.goals, p.assists].map((n, i) => (
                  <T
                    key={i}
                    s={28}
                    w={i === 1 ? "700" : "400"}
                    style={{ width: px(70), textAlign: "center" }}
                  >
                    {n}
                  </T>
                ))}
              </View>
            ))}
            <Note top={18}>
              {
                "P played · G goals · A assists. Most goals wins the Golden Boot; level on goals → assists → fewer matches. Disputed results don't count until settled."
              }
            </Note>
          </View>
        ) : (
          <Empty text="Goals and assists show here once results come in." />
        ))}
      {current === "Rewards" && (
        <View style={{ marginTop: px(30) }}>
          {t.prize.places.map((p) => (
            <Row key={p.place} style={{ minHeight: px(87) }}>
              <TrophyIcon size={42} color={p.place === 1 ? c.gDeep : c.sub} />
              <T s={30} style={{ flex: 1, marginLeft: px(28) }}>
                {placeName(p.place)}
              </T>
              <T s={29} w="600">
                {naira(p.amount)}
              </T>
            </Row>
          ))}
          {!t.prize.places.length && (
            <Row style={{ minHeight: px(87) }}>
              <TrophyIcon size={42} color={c.gDeep} />
              <T s={30} style={{ flex: 1, marginLeft: px(28) }}>
                {t.prize.description ?? "Trophy"}
              </T>
            </Row>
          )}
          {t.status === "COMPLETED" && isAuthenticated && (
            <ButtonPair
              top={24}
              left={
                <Outline
                  title="Champions"
                  onPress={() => router.push(`/tournaments/${id}/champions`)}
                />
              }
              right={
                <Solid
                  title="See awards"
                  onPress={() => router.push(`/tournaments/${id}/awards`)}
                />
              }
            />
          )}
        </View>
      )}

      {organiserAction && (
        <Solid
          title={organiserAction.title}
          disabled={loadingAction}
          onPress={organiserAction.onPress}
          style={{ marginTop: px(34) }}
        />
      )}
      {organiser && (
        <View
          style={{
            flexDirection: "row",
            justifyContent: "center",
            gap: px(60),
            marginTop: px(34),
          }}
        >
          {EDITABLE_STATUSES.includes(t.status) && (
            <T
              s={27}
              w="600"
              c={c.gDeep}
              accessibilityRole="button"
              onPress={() => router.push(`/tournaments/${id}/edit`)}
            >
              Edit or cancel
            </T>
          )}
          {(t.status === "PENDING_PITCH_APPROVAL" || open) && (
            <T
              s={27}
              w="600"
              c={c.gDeep}
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: "/tournaments/[id]/share",
                  params: { id },
                })
              }
            >
              Share
            </T>
          )}
          {(t.status === "SCHEDULED" || t.status === "LIVE") && (
            <T
              s={27}
              w="600"
              c={c.gDeep}
              accessibilityRole="button"
              onPress={() => router.push(`/tournaments/${id}/referees`)}
            >
              Referees
            </T>
          )}
        </View>
      )}

      {open && !isAuthenticated && (
        <Solid
          title="Sign in to enter"
          onPress={() => requireSignIn("enter this tournament")}
          style={{ marginTop: px(34) }}
        />
      )}
      {open && isAuthenticated && myTeam === null && (
        <EnterPanel t={t} requestId={params.request} />
      )}
      {!!sheetDue?.teamOne && !!sheetDue.teamTwo && (
        <View style={{ marginTop: px(34) }}>
          <TeamSheetCard
            home={sheetDue.teamOne.name}
            away={sheetDue.teamTwo.name}
            kickOff={sheetDue.slotStart}
            dueAt={sheetDue.lineupDueAt}
            onPick={() =>
              router.push({
                pathname: "/tournaments/[id]/match/[matchId]/lineup",
                params: { id, matchId: sheetDue._id },
              })
            }
            onReminders={() =>
              router.push({
                pathname: "/tournaments/[id]/team-sheet-due",
                params: { id, matchId: sheetDue._id },
              })
            }
          />
        </View>
      )}
      {!!myTeam && (
        <Solid
          title={
            myTeam.left > 0
              ? `${myTeam.name} · ${naira(myTeam.left)} to pay`
              : `${myTeam.name} · your squad`
          }
          onPress={() =>
            router.push({
              pathname: "/tournaments/[id]/my-entry",
              params: { id },
            })
          }
          style={{ marginTop: px(34) }}
        />
      )}
    </Screen>
  );
}

const Empty = ({ text }: { text: string }) => {
  const { sub } = useTournamentColors();
  return (
    <T s={26} c={sub} style={{ textAlign: "center", paddingVertical: px(80) }}>
      {text}
    </T>
  );
};

function Teams({
  teams,
  open,
  teamCount,
  myTeamId,
}: {
  teams: TeamSummary[];
  open: boolean;
  teamCount: number;
  myTeamId?: string;
}) {
  const c = useTournamentColors();
  const [all, setAll] = useState(false);
  const active = teams.filter(
    (x) => x.status === "FORMING" || x.status === "READY",
  );
  const shown = open && !all ? active.slice(0, 3) : active;
  const more = active.length - shown.length;
  const slots = Math.max(0, teamCount - active.length);
  if (!active.length)
    return <Empty text="No teams yet. Be the first to enter." />;
  return (
    <View>
      {shown.map((team) => (
        <Row key={team._id}>
          <Pent name={team.name} />
          <View style={{ marginLeft: px(30), flex: 1 }}>
            <T s={30} w="600" numberOfLines={1}>
              {team.name}
              {team._id === myTeamId ? " · you" : ""}
            </T>
            <T s={24} c={c.sub}>
              {team.status === "READY" ? "Ready" : "Forming"} · {team.players}/
              {team.maxPlayers} players
              {team.pool.target
                ? ` · ${naira(team.pool.paid)} of ${naira(team.pool.target)} paid`
                : ""}
            </T>
          </View>
        </Row>
      ))}
      {more > 0 && (
        <T
          s={25}
          c={c.sub}
          onPress={() => setAll(true)}
          style={{ textAlign: "center" }}
        >
          + {plural(more, "more team", "more teams")} · {slots} open{" "}
          {slots === 1 ? "slot" : "slots"}
        </T>
      )}
    </View>
  );
}
