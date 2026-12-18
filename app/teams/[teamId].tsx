import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  Avatar,
  goBack,
  Note,
  OptionSheet,
  Outline,
  Row,
  Screen,
  Section,
  Sheet,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import {
  archiveTeam,
  fetchTeam,
  handOverCaptaincy,
  removeTeamMember,
  resetTeamInvite,
} from "@/api/teamsThunk";
import { removeTeamPlayer, updateEntrySquad } from "@/api/tournamentsThunk";
import { RejectValue } from "@/components/typings/api";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { personName, showError, statusLabel } from "@/utils/tournament";
import {
  positionName,
  shareOnWhatsApp,
  shareText,
  teamInviteLink,
  teamInviteMessage,
} from "@/utils/team";

// iOS drops an Alert (or a second sheet) opened while a sheet slides away.
const afterSheet = (run: () => void) => setTimeout(run, 400);

// TM03 · Team page: players, invite link, what it's playing in now.
// Captain's tools (not in the design) sit in the ⋯ menu.
export default function TeamPage() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { teamId } = useLocalSearchParams<{ teamId: string }>();
  const team = useAppSelector((s) => s.teams.byId[teamId]);
  const { loadingTeam, errorTeam, loadingAction } = useAppSelector(
    (s) => s.teams,
  );
  const me = useAppSelector((s) => s.auth.user?._id);
  const [menu, setMenu] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    dispatch(fetchTeam(teamId));
  }, [dispatch, teamId]);

  if (!team)
    return (
      <Screen title="Team">
        {loadingTeam ? (
          <ActivityIndicator color={c.g} style={{ marginTop: px(80) }} />
        ) : (
          <Note top={40}>{errorTeam ?? "This team isn't available."}</Note>
        )}
      </Screen>
    );

  const captain = team.isCaptain;
  const others = team.players.filter((p) => !p.isCaptain);

  // Leaving the team keeps them in squads already entered. Offer to take
  // them out there too: the captain edits the squad, a player leaves it.
  const offerSquads = (
    userId: string,
    who: string,
    squads: { tournamentId: string; name: string; entryId: string }[],
  ) => {
    const self = userId === me;
    const names = squads.map((s) => s.name).join(", ");
    Alert.alert(
      self
        ? `You're still in the ${names} squad`
        : `Still in the ${names} squad`,
      self
        ? "Leave the squad too? You won't play for the team in that tournament."
        : `Remove ${who} there too? They won't play for the team in that tournament.`,
      [
        { text: self ? "Stay in it" : "Keep them", style: "cancel" },
        {
          text: self ? "Leave squad" : "Remove from squad",
          style: "destructive",
          onPress: () =>
            Promise.all(
              squads.map((s) =>
                (self
                  ? dispatch(
                      removeTeamPlayer({
                        id: s.tournamentId,
                        entryId: s.entryId,
                        userId,
                      }),
                    ).unwrap()
                  : dispatch(
                      updateEntrySquad({
                        id: s.tournamentId,
                        entryId: s.entryId,
                        add: [],
                        remove: [userId],
                      }),
                    ).unwrap()
                ).catch((e) =>
                  showError(e, `Couldn't change the ${s.name} squad`),
                ),
              ),
            ),
        },
      ],
    );
  };

  const remove = (userId: string, who: string) =>
    Alert.alert(
      userId === me ? `Leave ${team.name}?` : `Remove ${who}?`,
      userId === me
        ? "You can join again later with the team's invite link."
        : "Squads already entered in a tournament keep them until you remove them there.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: userId === me ? "Leave" : "Remove",
          style: "destructive",
          onPress: () =>
            dispatch(removeTeamMember({ teamId, userId }))
              .unwrap()
              .then((r) => {
                if (r.stillInSquads?.length)
                  offerSquads(userId, who, r.stillInSquads);
                if (userId === me) goBack();
              })
              .catch((e) => showError(e, "Couldn't remove the player")),
        },
      ],
    );

  const handOver = (userId: string) => {
    const who = personName(team.players.find((p) => p._id === userId));
    Alert.alert(
      `Make ${who} captain?`,
      "They'll run the team and its tournament entries, and join those squads if they aren't in them. You stay a player.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Make captain",
          onPress: () =>
            dispatch(handOverCaptaincy({ teamId, userId }))
              .unwrap()
              .catch((e: RejectValue) => {
                // The new captain joins each running tournament squad, so
                // nothing changes if a squad can't take them.
                const code = e?.details?.code;
                if (code === "CAPTAIN_IN_OTHER_ENTRY")
                  return Alert.alert(
                    `${who} can't be captain yet`,
                    `${(e.msg ?? "").replace("The new captain", `${who}`)}. A captain has to be in the team's squad, and a player can only be in one team per tournament.`,
                  );
                if (code === "SQUAD_FULL")
                  return Alert.alert(
                    `${who} can't be captain yet`,
                    `${e.msg ?? "A tournament squad is full"}, so ${who} can't join it as captain.`,
                  );
                showError(e, "Couldn't hand over");
              }),
        },
      ],
    );
  };

  const resetLink = () =>
    Alert.alert(
      "Reset the invite link?",
      "The old link and code stop working. Share the new one with anyone still to join.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: () =>
            dispatch(resetTeamInvite(teamId))
              .unwrap()
              .catch((e) => showError(e, "Couldn't reset the link")),
        },
      ],
    );

  const archive = () =>
    Alert.alert(
      `Archive ${team.name}?`,
      "The team and its invite link go away for everyone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Archive",
          style: "destructive",
          onPress: () =>
            dispatch(archiveTeam(teamId))
              .unwrap()
              .then(goBack)
              .catch((e) =>
                showError(
                  e,
                  e?.status === 409
                    ? "Withdraw it from its tournaments first"
                    : "Couldn't archive the team",
                ),
              ),
        },
      ],
    );

  const menuItems = [
    {
      label: "Edit team",
      run: () => router.push({ pathname: "/teams/create", params: { teamId } }),
    },
    ...(others.length
      ? [{ label: "Hand over captaincy", run: () => setPicking(true) }]
      : []),
    { label: "Reset invite link", run: resetLink },
    { label: "Archive team", run: archive, red: true },
  ];

  return (
    <Screen
      title={team.name}
      right={
        captain ? (
          <TouchableOpacity
            onPress={() => setMenu(true)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Team settings"
          >
            <Ionicons name="ellipsis-horizontal" size={22} color={c.ink} />
          </TouchableOpacity>
        ) : undefined
      }
    >
      {/* No tournament or trophy history from the server yet: the tiles
          show what it sends. */}
      <View style={{ flexDirection: "row", gap: px(16), marginTop: px(10) }}>
        {[
          [String(team.playerCount), "Players"],
          [String(team.tournaments.length), "Playing now"],
          [team.city, "City"],
        ].map(([value, label]) => (
          <View
            key={label}
            style={{
              flex: 1,
              backgroundColor: c.block,
              borderRadius: px(16),
              padding: px(22),
            }}
          >
            <T
              s={value.length > 4 ? 30 : 40}
              w="700"
              c={c.g}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {value}
            </T>
            <T s={22} c="#999">
              {label}
            </T>
          </View>
        ))}
      </View>

      {!!team.inviteCode && (
        <View
          style={{
            marginTop: px(30),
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
              Invite link · code {team.inviteCode}
            </T>
            <T s={27} w="600" numberOfLines={1}>
              {teamInviteLink(team.inviteCode).replace("https://", "")}
            </T>
          </View>
          <View style={{ flexDirection: "row", gap: px(18) }}>
            <Solid
              title="Share on WhatsApp"
              onPress={() =>
                shareOnWhatsApp(teamInviteMessage(team, team.inviteCode!))
              }
              style={{ flex: 1 }}
            />
            <Outline
              title="More"
              onPress={() =>
                shareText(teamInviteMessage(team, team.inviteCode!))
              }
              style={{ paddingHorizontal: px(36) }}
            />
          </View>
        </View>
      )}

      {!!team.tournaments.length && (
        <>
          <Section title="Playing now" top={40} />
          {team.tournaments.map((x) => (
            <TouchableOpacity
              key={x.entryId}
              onPress={() =>
                router.push({
                  pathname: "/tournaments/[id]",
                  params: { id: x.tournamentId },
                })
              }
              accessibilityRole="button"
            >
              <Row>
                <T s={28} w="600" style={{ flex: 1 }}>
                  {x.name}
                </T>
                <Tag text={x.entryStatus === "READY" ? "READY" : "FORMING"} />
                <T s={24} c={c.sub} style={{ marginLeft: px(16) }}>
                  {statusLabel[x.status]}
                </T>
              </Row>
            </TouchableOpacity>
          ))}
        </>
      )}

      <Section title={`Players · ${team.playerCount}`} top={40} />
      {team.players.map((p) => (
        <Row key={p._id}>
          <Avatar name={personName(p)} />
          <View style={{ flex: 1, marginLeft: px(26) }}>
            <T s={28} w="600">
              {personName(p)}
              {p._id === me ? " (you)" : ""}
            </T>
            <T s={23} c={c.sub}>
              {positionName(p.position)}
            </T>
          </View>
          {p.isCaptain ? (
            <Tag text="CAPTAIN" dark />
          ) : (
            captain && (
              <T
                s={25}
                c={c.red}
                accessibilityRole="button"
                onPress={() => remove(p._id, personName(p))}
              >
                Remove
              </T>
            )
          )}
        </Row>
      ))}
      {team.playerCount >= team.maxPlayers && (
        <Note>{`The team is full (${team.maxPlayers} players).`}</Note>
      )}

      {!captain && !!me && (
        <T
          s={27}
          w="600"
          c={c.red}
          accessibilityRole="button"
          onPress={() => remove(me, "")}
          style={{ textAlign: "center", marginTop: px(40) }}
        >
          Leave team
        </T>
      )}

      <Sheet visible={menu} title={team.name} onClose={() => setMenu(false)}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.label}
            disabled={loadingAction}
            onPress={() => {
              setMenu(false);
              afterSheet(item.run);
            }}
            accessibilityRole="button"
            style={{
              paddingVertical: px(28),
              borderBottomWidth: px(2),
              borderBottomColor: c.line,
            }}
          >
            <T s={30} c={item.red ? c.red : c.ink}>
              {item.label}
            </T>
          </TouchableOpacity>
        ))}
      </Sheet>
      <OptionSheet
        visible={picking}
        title="Who's the new captain?"
        options={others.map((p) => ({
          label: personName(p),
          value: p._id,
        }))}
        onPick={(userId) => afterSheet(() => handOver(userId))}
        onClose={() => setPicking(false)}
      />
    </Screen>
  );
}
