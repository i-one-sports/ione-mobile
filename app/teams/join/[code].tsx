import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  ButtonPair,
  goBack,
  Note,
  Outline,
  Pent,
  Screen,
  Solid,
  T,
} from "@/components/tournaments/ui";
import { useRequireSignIn } from "@/components/guest/SignInPrompt";
import { fetchTeamInvite, joinTeamWithCode } from "@/api/teamsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { personName, showError } from "@/utils/tournament";

// TM04 · Join a team. Opened by the invite link
// https://link.i-one-sports.com/teams/join/:code, or the code box on TM01.
// Guests see the preview; joining asks them to sign in and brings them back.
export default function JoinTeam() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const requireSignIn = useRequireSignIn();
  const params = useLocalSearchParams<{ code: string }>();
  const code = (params.code ?? "").trim().toUpperCase();
  const invite = useAppSelector((s) => s.teams.invites[code]);
  const { loadingInvite, errorInvite, loadingAction } = useAppSelector(
    (s) => s.teams,
  );
  const signedIn = useAppSelector((s) => s.auth.isAuthenticated);

  // Again after signing in: then it also says who invited you and whether
  // you're already in.
  useEffect(() => {
    if (code) dispatch(fetchTeamInvite(code));
  }, [dispatch, code, signedIn]);

  const openTeam = (teamId: string) =>
    router.replace({ pathname: "/teams/[teamId]", params: { teamId } });

  const join = () =>
    requireSignIn("join this team") &&
    dispatch(joinTeamWithCode(code))
      .unwrap()
      .then((team) => openTeam(team._id))
      .catch((e) => showError(e, "Couldn't join the team"));

  if (!invite)
    return (
      <Screen title="Team Invite" background={c.mint}>
        {loadingInvite ? (
          <ActivityIndicator color={c.g} style={{ marginTop: px(80) }} />
        ) : (
          <>
            <Note top={40}>{errorInvite ?? ""}</Note>
            <Outline
              title="Back"
              onPress={goBack}
              style={{ marginTop: px(40) }}
            />
          </>
        )}
      </Screen>
    );

  return (
    <Screen title="Team Invite" background={c.mint}>
      <View style={{ alignItems: "center", marginTop: px(40), gap: px(14) }}>
        <Pent name={invite.name} color={invite.colour} size={140} />
        <T s={40} w="700" style={{ marginTop: px(16), textAlign: "center" }}>
          {invite.name}
        </T>
        {!!invite.captain && (
          <T s={26} c={c.sub}>
            {`Captain ${personName({ _id: "", ...invite.captain })} invited you`}
          </T>
        )}
      </View>

      <View style={{ flexDirection: "row", gap: px(16), marginTop: px(40) }}>
        {[
          [String(invite.playerCount), "players"],
          [invite.city, "city"],
        ].map(([value, label]) => (
          <View
            key={label}
            style={{
              flex: 1,
              alignItems: "center",
              backgroundColor: c.card,
              borderWidth: px(3),
              borderColor: c.line,
              borderRadius: px(16),
              paddingVertical: px(22),
            }}
          >
            <T s={34} w="700" numberOfLines={1} adjustsFontSizeToFit>
              {value}
            </T>
            <T s={22} c={c.sub}>
              {label}
            </T>
          </View>
        ))}
      </View>

      {invite.alreadyIn ? (
        <>
          <Note top={36}>{"You're already on this team."}</Note>
          <Solid
            title="Open team"
            onPress={() => openTeam(invite._id)}
            style={{ marginTop: px(30) }}
          />
        </>
      ) : invite.full ? (
        <>
          <Note top={36}>
            {"This team is full. Ask the captain to make room for you."}
          </Note>
          <Outline
            title="Back"
            onPress={goBack}
            style={{ marginTop: px(30) }}
          />
        </>
      ) : (
        <>
          <Note top={36}>
            Joining puts you on the team. Your captain picks the squad for each
            tournament.
          </Note>
          <ButtonPair
            top={30}
            left={<Outline title="Not now" onPress={goBack} />}
            right={
              <Solid
                title="Join team"
                disabled={loadingAction}
                onPress={join}
              />
            }
          />
        </>
      )}
    </Screen>
  );
}
