import React, { useEffect, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Toast } from "toastify-react-native";
import {
  Note,
  Outline,
  Row,
  Screen,
  Section,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import { PlayerLine, toSheetPlayer } from "@/components/tournaments/Lineup";
import {
  fetchMyTeam,
  fetchTournament,
  updateEntrySquad,
} from "@/api/tournamentsThunk";
import { fetchTeam } from "@/api/teamsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { shareOnWhatsApp, shareText, teamInviteLink } from "@/utils/team";
import { personName, plural, showError } from "@/utils/tournament";

/** A squad holds at most 30 (409 TEAM_FULL past that). */
const MAX_SQUAD = 30;

// LU07 · Grow the squad: the captain adds the team's players to this
// tournament's squad any time until the last match. Someone new joins the
// team first (its invite link); the captain then adds them here, and is
// pushed "Seun joined Lekki Lions — add them to your squad?" when they do.
export default function Squad() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const entry = useAppSelector((s) => s.tournaments.myTeam[id]);
  const team = useAppSelector((s) =>
    entry?.teamId ? s.teams.byId[entry.teamId] : undefined,
  );
  const [adding, setAdding] = useState<string | null>(null);

  useEffect(() => {
    if (!t) dispatch(fetchTournament(id));
    dispatch(fetchMyTeam(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, id]);
  useEffect(() => {
    if (entry?.teamId) dispatch(fetchTeam(entry.teamId));
  }, [dispatch, entry?.teamId]);

  if (!t || entry === undefined || (entry?.teamId && !team))
    return (
      <Screen title="Squad">
        <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
      </Screen>
    );
  if (!entry || !entry.isCaptain)
    return (
      <Screen title="Squad">
        <Note top={60}>{"Only your team's captain can add players."}</Note>
      </Screen>
    );

  const n = t.playersPerSide;
  const inSquad = new Set(entry.squad.map((p) => p._id));
  const notIn = (team?.players ?? []).filter((p) => !inSquad.has(p._id));
  const full = entry.squad.length >= MAX_SQUAD;
  const finished = t.status === "COMPLETED" || t.status === "CANCELLED";

  const add = async (playerId: string, name: string) => {
    setAdding(playerId);
    try {
      await dispatch(
        updateEntrySquad({
          id,
          entryId: entry._id,
          add: [playerId],
          remove: [],
        }),
      ).unwrap();
      Toast.show({
        type: "success",
        text1: `${name} added`,
        text2: "They can be picked from the next team sheet.",
      });
    } catch (e) {
      showError(e, `Couldn't add ${name}`);
    } finally {
      setAdding(null);
    }
  };

  const invite = team?.inviteCode
    ? `Join ${entry.name} on i-One. Once you're in, I'll add you to our squad for ${t.name}.\n${teamInviteLink(team.inviteCode)}`
    : null;

  return (
    <Screen title="Squad" lines={[`${entry.name} · ${t.name}`]}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderWidth: px(3),
          borderColor: c.bannerLine,
          backgroundColor: c.banner,
          borderRadius: px(24),
          padding: px(26),
        }}
      >
        <View style={{ flex: 1 }}>
          <T s={32} w="700">
            {plural(entry.squad.length, "player", "players")}
          </T>
          <T s={23} c={c.sub}>
            {`${n} on the pitch · up to ${MAX_SQUAD} in the squad`}
          </T>
        </View>
        <Tag text={entry.status} />
      </View>

      <Section title="On your team, not in this squad" top={40} />
      {notIn.length === 0 && (
        <Note top={0}>Everyone on your team is in this squad.</Note>
      )}
      {notIn.map((p) => {
        const name = personName(p);
        return (
          <Row key={p._id} style={{ minHeight: px(100), marginBottom: px(12) }}>
            <PlayerLine player={toSheetPlayer(p)} />
            {adding === p._id ? (
              <ActivityIndicator color={c.gDeep} />
            ) : (
              <TouchableOpacity
                disabled={full || finished || !!adding}
                onPress={() => add(p._id, name)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Add ${name}`}
              >
                <T s={24} w="700" c={full || finished ? c.sub : c.gDeep}>
                  + Add
                </T>
              </TouchableOpacity>
            )}
          </Row>
        );
      })}
      {full && (
        <Note
          top={4}
        >{`The squad is full: ${MAX_SQUAD} players at most.`}</Note>
      )}

      {!!invite && !finished && (
        <>
          <Section title="Someone new?" top={30} />
          <View
            style={{
              borderWidth: px(3),
              borderStyle: "dashed",
              borderColor: c.g,
              backgroundColor: c.mint,
              borderRadius: px(20),
              padding: px(26),
              gap: px(6),
            }}
          >
            <T s={26} w="600">
              {`Invite them to ${entry.name}`}
            </T>
            <T s={22} c={c.sub}>
              {
                "When they join, we'll ask you to add them to this squad. Then tap + Add here."
              }
            </T>
            <View
              style={{ flexDirection: "row", gap: px(18), marginTop: px(16) }}
            >
              <Solid
                title="Share on WhatsApp"
                onPress={() => shareOnWhatsApp(invite)}
                style={{ flex: 1 }}
              />
              <Outline
                title="Copy link"
                onPress={() => shareText(invite)}
                style={{ paddingHorizontal: px(30) }}
              />
            </View>
          </View>
        </>
      )}
      <Note top={20}>
        {`No subs? That's fine, play with ${n}. Players you add can be picked from the next team sheet.`}
      </Note>
    </Screen>
  );
}
