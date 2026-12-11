import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  Avatar,
  ButtonPair,
  Field,
  Note,
  Outline,
  Pent,
  Pill,
  Sheet,
  Solid,
  T,
} from "@/components/tournaments/ui";
import {
  askCaptain,
  declineEntryRequest,
  fetchEntryRequests,
  fetchMyTeams,
} from "@/api/teamsThunk";
import { EntryRequest, Team } from "@/components/typings/team";
import { TournamentView } from "@/redux/reducers/tournaments";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  fDates,
  formatLabel,
  personName,
  plural,
  showError,
} from "@/utils/tournament";

const captainOf = (team: Team) => team.players.find((p) => p.isCaptain);
const firstName = (team: Team) =>
  personName(captainOf(team)).split(" ")[0] || "your captain";
const enteredIn = (team: Team, id: string) =>
  team.tournaments.some((e) => e.tournamentId === id);

/**
 * TM06 / TM06b / TM06c · Entering an open tournament, for a signed-in user
 * who isn't in a squad here yet:
 * - captain of a team not entered → "Enter with my team" (TM07)
 * - player of a team not entered → "Ask {captain} to enter {team}"
 * - no team → "Create a team", then enter it
 * Captains with a request from their players see it here (the push for it
 * opens this page with ?request=).
 */
export default function EnterPanel({
  t,
  requestId,
}: {
  t: TournamentView;
  requestId?: string;
}) {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const id = t._id;
  const { mine, requests, asked, loadingAction } = useAppSelector(
    (s) => s.teams,
  );

  // Back from creating a team or entering: show the latest.
  useFocusEffect(
    useCallback(() => {
      dispatch(fetchMyTeams());
    }, [dispatch]),
  );

  const captainTeams = (mine ?? []).filter(
    (x) => x.isCaptain && !enteredIn(x, id),
  );
  const playerTeams = (mine ?? []).filter(
    (x) => !x.isCaptain && !enteredIn(x, id),
  );
  // My team is in, but the captain didn't pick me.
  const inWithoutMe = (mine ?? []).find(
    (x) => !x.isCaptain && enteredIn(x, id),
  );

  const captainKey = captainTeams.map((x) => x._id).join(",");
  useEffect(() => {
    captainKey
      .split(",")
      .filter(Boolean)
      .forEach((teamId) => dispatch(fetchEntryRequests(teamId)));
  }, [dispatch, captainKey]);
  const here = captainTeams.flatMap((x) =>
    (requests[x._id] ?? []).filter(
      (r) => r.tournamentId === id && r.status === "OPEN",
    ),
  );

  const [sheet, setSheet] = useState<EntryRequest | null>(null);
  // Opened from the request's push: show it straight away, once.
  const [autoOpened, setAutoOpened] = useState(false);
  useEffect(() => {
    if (autoOpened || !requestId) return;
    const r = here.find((x) => x._id === requestId);
    if (r) {
      setSheet(r);
      setAutoOpened(true);
    }
  }, [autoOpened, requestId, here]);

  const [askFor, setAskFor] = useState("");
  const [note, setNote] = useState("");

  if (!mine)
    return <ActivityIndicator color={c.g} style={{ marginTop: px(34) }} />;

  const full = t.spotsLeft === 0;
  const enter = (teamId?: string) =>
    router.push({
      pathname: "/tournaments/[id]/enter",
      params: { id, ...(teamId ? { teamId } : {}) },
    });
  const createOne = () =>
    router.push({ pathname: "/teams/create", params: { tournamentId: id } });

  const decline = (r: EntryRequest) =>
    dispatch(declineEntryRequest({ tournamentId: id, requestId: r._id }))
      .unwrap()
      .then(() => setSheet(null))
      .catch((e) => showError(e, "Couldn't answer the request"));

  const CreateLink = ({ lead }: { lead: string }) => (
    <T s={24} c={c.sub} style={{ textAlign: "center", marginTop: px(20) }}>
      {lead}{" "}
      <T
        s={24}
        w="600"
        c={c.gDeep}
        accessibilityRole="button"
        onPress={createOne}
      >
        Create one
      </T>
    </T>
  );

  // ── Captain ──
  if (captainTeams.length)
    return (
      <View style={{ marginTop: px(34) }}>
        {here.map((r) => (
          <TouchableOpacity
            key={r._id}
            onPress={() => setSheet(r)}
            accessibilityRole="button"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: px(20),
              borderWidth: px(3),
              borderColor: c.amber,
              backgroundColor: c.amberBg,
              borderRadius: px(20),
              padding: px(24),
              marginBottom: px(24),
            }}
          >
            <Feather name="bell" size={px(34)} color={c.ink} />
            <T s={26} w="600" style={{ flex: 1 }}>
              {`${plural(r.askedBy.length, `${r.teamName} player`, `${r.teamName} players`)} asked you to enter`}
            </T>
            <Feather name="chevron-right" size={px(36)} color={c.ink} />
          </TouchableOpacity>
        ))}
        <Solid
          title={full ? "No spots left" : "Enter with my team"}
          disabled={full}
          onPress={() =>
            enter(captainTeams.length === 1 ? captainTeams[0]._id : undefined)
          }
        />
        <CreateLink lead="Another team?" />

        <Sheet
          visible={!!sheet}
          title={`Enter ${t.name}?`}
          onClose={() => setSheet(null)}
        >
          {sheet && (
            <>
              <T s={22} w="700" c={c.gDeep} style={{ letterSpacing: px(1) }}>
                REQUEST FROM YOUR TEAM
              </T>
              <T s={25} c={c.sub} style={{ marginTop: px(6) }}>
                {`${plural(sheet.askedBy.length, `${sheet.teamName} player`, `${sheet.teamName} players`)} asked`}
              </T>
              <View style={{ marginTop: px(20), gap: px(12) }}>
                {sheet.askedBy.map((p, i) => (
                  <View
                    key={p._id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: px(20),
                      backgroundColor: c.row,
                      borderRadius: px(16),
                      padding: px(18),
                    }}
                  >
                    <Avatar name={personName(p)} size={60} />
                    <View style={{ flex: 1 }}>
                      <T s={27} w="600">
                        {personName(p)}
                      </T>
                      {i === 0 && !!sheet.note && (
                        <T s={23} c={c.sub}>{`"${sheet.note}"`}</T>
                      )}
                    </View>
                  </View>
                ))}
              </View>
              <T
                s={23}
                c={c.sub}
                style={{
                  marginTop: px(20),
                  backgroundColor: c.row,
                  borderRadius: px(12),
                  padding: px(16),
                }}
              >
                {`${fDates(t)} · ${formatLabel[t.format]} · ${t.spotsLeft} of ${t.teamCount} spots left`}
              </T>
              <ButtonPair
                top={30}
                left={
                  <Outline
                    title="Not this time"
                    onPress={() => decline(sheet)}
                  />
                }
                right={
                  <Solid
                    title="Enter team"
                    disabled={full || loadingAction}
                    onPress={() => {
                      const teamId = sheet.teamId;
                      setSheet(null);
                      enter(teamId);
                    }}
                  />
                }
              />
            </>
          )}
        </Sheet>
      </View>
    );

  // ── Player: ask the captain ──
  if (playerTeams.length) {
    const team = playerTeams.find((x) => x._id === askFor) ?? playerTeams[0];
    const captain = firstName(team);
    const sent = asked[`${id}:${team._id}`];
    const ask = () =>
      dispatch(askCaptain({ tournamentId: id, teamId: team._id, note }))
        .unwrap()
        .catch((e) => showError(e, `Couldn't ask ${captain}`));
    return (
      <View style={{ marginTop: px(34) }}>
        <View
          style={{
            borderWidth: px(3),
            borderColor: c.amber,
            backgroundColor: c.amberBg,
            borderRadius: px(20),
            padding: px(24),
            gap: px(6),
          }}
        >
          <T s={27} w="600">
            Only team captains can enter
          </T>
          <T s={24} c={c.sub}>
            {`You play for ${team.name}. ${captain} is your captain, so they decide if the team enters.`}
          </T>
        </View>

        <T s={29} w="600" style={{ marginTop: px(30), marginBottom: px(14) }}>
          {playerTeams.length > 1 ? "Which team?" : "Your team"}
        </T>
        {playerTeams.map((x) => {
          const on = x._id === team._id;
          return (
            <TouchableOpacity
              key={x._id}
              disabled={playerTeams.length === 1}
              onPress={() => setAskFor(x._id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(20),
                backgroundColor: on ? c.mint : c.row,
                borderRadius: px(16),
                padding: px(20),
                marginBottom: px(12),
              }}
            >
              <Pent name={x.name} color={x.colour} size={56} />
              <View style={{ flex: 1 }}>
                <T s={27} w="600">
                  {x.name}
                </T>
                <T s={23} c={c.sub}>
                  {`Captain: ${personName(captainOf(x))}`}
                </T>
              </View>
            </TouchableOpacity>
          );
        })}

        {sent ? (
          <View style={{ marginTop: px(20), alignItems: "flex-start" }}>
            <Pill tick text={`Asked ${captain}`} />
            <Note>{`We'll tell you when ${captain} decides.`}</Note>
          </View>
        ) : (
          <>
            <View style={{ marginTop: px(20) }}>
              <Field
                label="Message to your captain (optional)"
                value={note}
                onChangeText={setNote}
                placeholder="e.g. Let's do this one"
                maxLength={200}
              />
            </View>
            <Solid
              title={`Ask ${captain} to enter ${team.name}`}
              disabled={loadingAction || full}
              onPress={ask}
              style={{ marginTop: px(24) }}
            />
          </>
        )}
        <CreateLink lead="Want your own team?" />
      </View>
    );
  }

  // ── My team is in without me ──
  if (inWithoutMe)
    return (
      <View style={{ marginTop: px(34) }}>
        <Note>
          {`${inWithoutMe.name} is in, but you're not in the squad. Ask ${firstName(inWithoutMe)} to add you before entries close.`}
        </Note>
        <CreateLink lead="Want your own team?" />
      </View>
    );

  // ── No team ──
  return (
    <View style={{ marginTop: px(34) }}>
      <Solid
        title={full ? "No spots left" : "Create a team to enter"}
        disabled={full}
        onPress={createOne}
      />
      <Note top={16}>
        Only team captains can enter. Make your team once and use it for every
        tournament. Got a team invite link? Open it to join that team first.
      </Note>
    </View>
  );
}
