import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  Avatar,
  Note,
  Outline,
  Pent,
  Screen,
  Section,
  Solid,
  T,
} from "@/components/tournaments/ui";
import {
  enterTournament,
  fetchMyTeam,
  fetchTournament,
  updateEntrySquad,
} from "@/api/tournamentsThunk";
import { fetchMyTeams, fetchTeam } from "@/api/teamsThunk";
import { TeamPlayer } from "@/components/typings/team";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { personName, showError } from "@/utils/tournament";

// TM07 · Pick team and squad. The captain enters a team they captain with
// players ticked from it. With ?edit=1 it changes the entered squad instead
// (TM08's "Edit squad"), until entries close.
export default function EnterTournament() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const params = useLocalSearchParams<{
    id: string;
    teamId?: string;
    edit?: string;
  }>();
  const id = params.id;
  const editing = params.edit === "1";
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const entry = useAppSelector((s) => s.tournaments.myTeam[id]);
  const mine = useAppSelector((s) => s.teams.mine);
  const byId = useAppSelector((s) => s.teams.byId);
  const { loadingAction } = useAppSelector((s) => s.tournaments);
  const me = useAppSelector((s) => s.auth.user?._id);

  useEffect(() => {
    if (!t) dispatch(fetchTournament(id));
    dispatch(fetchMyTeams());
    if (editing) dispatch(fetchMyTeam(id));
  }, [dispatch, id, t, editing]);

  // Teams I captain that aren't in this tournament yet.
  const choices = useMemo(
    () =>
      (mine ?? []).filter(
        (x) =>
          x.isCaptain &&
          (editing || !x.tournaments.some((e) => e.tournamentId === id)),
      ),
    [mine, editing, id],
  );
  const [teamId, setTeamId] = useState(params.teamId || "");
  const chosen = teamId || choices[0]?._id || "";
  const team = chosen ? byId[chosen] : undefined;

  useEffect(() => {
    if (chosen) dispatch(fetchTeam(chosen));
  }, [dispatch, chosen]);

  // Editing: anyone already in the squad, even if they've left the team.
  const players: TeamPlayer[] = useMemo(() => {
    const list = team?.players ?? [];
    if (!editing || !entry) return list;
    const extra = entry.squad.filter((s) => !list.some((p) => p._id === s._id));
    return [...list, ...extra];
  }, [team, editing, entry]);

  const [picked, setPicked] = useState<string[] | null>(null);
  // First pick: the current squad when editing; otherwise the captain plus
  // teammates up to the squad size.
  useEffect(() => {
    if (picked || !t || !team) return;
    if (editing) {
      if (entry) setPicked(entry.squad.map((p) => p._id));
      return;
    }
    const captainFirst = [...team.players].sort(
      (a, b) => Number(b.isCaptain) - Number(a.isCaptain),
    );
    setPicked(captainFirst.slice(0, t.squadSize).map((p) => p._id));
  }, [picked, t, team, editing, entry]);

  // Changing team starts the ticks again.
  const pickTeam = (x: string) => {
    setTeamId(x);
    setPicked(null);
  };

  if (!t || !mine)
    return (
      <Screen title="Enter Tournament">
        <ActivityIndicator color={c.g} style={{ marginTop: px(80) }} />
      </Screen>
    );

  if (!choices.length)
    return (
      <Screen title="Enter Tournament" lines={[t.name]}>
        <Note top={40}>
          {
            "Only a team's captain can enter it. Create a team and you'll be its captain."
          }
        </Note>
        <Solid
          title="Create a team"
          onPress={() =>
            router.replace({
              pathname: "/teams/create",
              params: { tournamentId: id },
            })
          }
          style={{ marginTop: px(30) }}
        />
      </Screen>
    );

  const ticked = picked ?? [];
  const isCaptain = (pid: string) =>
    players.find((p) => p._id === pid)?.isCaptain ?? pid === me;
  const toggle = (pid: string) => {
    if (isCaptain(pid)) return; // the captain is always in
    setPicked(
      ticked.includes(pid) ? ticked.filter((x) => x !== pid) : [...ticked, pid],
    );
  };
  const tooMany = ticked.length > t.squadSize;
  const short = ticked.length < t.playersPerSide;
  const name = team?.name ?? "your team";

  const submit = () => {
    if (editing && entry) {
      const before = entry.squad.map((p) => p._id);
      const add = ticked.filter((x) => !before.includes(x));
      const remove = before.filter((x) => !ticked.includes(x));
      if (!add.length && !remove.length) return router.back();
      return dispatch(updateEntrySquad({ id, entryId: entry._id, add, remove }))
        .unwrap()
        .then(() => router.back())
        .catch((e) => showError(e, "Couldn't change the squad"));
    }
    return dispatch(enterTournament({ id, teamId: chosen, playerIds: ticked }))
      .unwrap()
      .then(() => {
        dispatch(fetchTournament(id));
        dispatch(fetchMyTeams());
        router.replace({
          pathname: "/tournaments/[id]/my-entry",
          params: { id },
        });
      })
      .catch((e) => showError(e, `Couldn't enter ${name}`));
  };

  return (
    <Screen
      title={editing ? "Edit Squad" : "Enter Tournament"}
      lines={[t.name]}
    >
      {!editing && (
        <>
          <Section title="Your team" top={10} />
          {choices.map((x) => {
            const on = x._id === chosen;
            return (
              <TouchableOpacity
                key={x._id}
                onPress={() => pickTeam(x._id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: px(22),
                  borderWidth: px(3),
                  borderColor: on ? c.g : c.line,
                  backgroundColor: on ? c.mint : "transparent",
                  borderRadius: px(20),
                  padding: px(24),
                  marginBottom: px(16),
                }}
              >
                <Pent name={x.name} color={x.colour} size={66} />
                <View style={{ flex: 1 }}>
                  <T s={28} w="600">
                    {x.name}
                  </T>
                  <T s={23} c={c.sub}>
                    {`${x.playerCount} players · you're captain`}
                  </T>
                </View>
                {on && <Feather name="check" size={px(38)} color={c.gDeep} />}
              </TouchableOpacity>
            );
          })}
        </>
      )}

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginTop: px(36),
          marginBottom: px(16),
        }}
      >
        <T s={31} w="600">
          Pick your squad
        </T>
        <T s={25} w="600" c={tooMany ? c.red : short ? c.amber : c.gDeep}>
          {`${ticked.length} of ${t.playersPerSide}–${t.squadSize}`}
        </T>
      </View>

      {!team || !picked ? (
        <ActivityIndicator color={c.g} style={{ marginVertical: px(40) }} />
      ) : (
        players.map((p) => {
          const on = ticked.includes(p._id);
          return (
            <TouchableOpacity
              key={p._id}
              onPress={() => toggle(p._id)}
              disabled={p.isCaptain}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on, disabled: p.isCaptain }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(20),
                paddingVertical: px(14),
                borderBottomWidth: px(2),
                borderBottomColor: c.line,
              }}
            >
              <View
                style={{
                  width: px(44),
                  height: px(44),
                  borderRadius: px(8),
                  borderWidth: px(3),
                  borderColor: on ? c.g : c.sub,
                  backgroundColor: on ? c.g : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: p.isCaptain ? 0.6 : 1,
                }}
              >
                {on && <Feather name="check" size={px(30)} color="#000" />}
              </View>
              <Avatar name={personName(p)} size={56} />
              <T s={27} style={{ flex: 1 }} numberOfLines={1}>
                {personName(p)}
                {p.isCaptain ? " · captain" : ""}
              </T>
              <T s={23} c={c.sub}>
                {p.position ?? ""}
              </T>
            </TouchableOpacity>
          );
        })
      )}

      <Note top={20}>
        {tooMany
          ? `At most ${t.squadSize} players. Untick ${ticked.length - t.squadSize}.`
          : short
            ? `You can enter now and add players later. The team needs at least ${t.playersPerSide} (and the entry paid) to be ready when entries close.`
            : "You can add or swap players until entries close. A player can only be in one team per tournament."}
      </Note>
      {players.length < t.playersPerSide && !!team?.inviteCode && (
        <Outline
          title="Invite more players to the team"
          onPress={() =>
            router.push({
              pathname: "/teams/[teamId]",
              params: { teamId: team._id },
            })
          }
          style={{ marginTop: px(20) }}
        />
      )}

      <Solid
        title={editing ? "Save squad" : `Enter ${name}`}
        disabled={!picked || tooMany || !ticked.length || loadingAction}
        onPress={submit}
        style={{ marginTop: px(30) }}
      />
    </Screen>
  );
}
