import React, { useEffect, useState } from "react";
import { Alert, Share, TouchableOpacity, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Toast } from "toastify-react-native";
import {
  Avatar,
  ButtonPair,
  Field,
  goBack,
  KV,
  Line,
  Note,
  Outline,
  Pill,
  Row,
  Screen,
  Section,
  Segmented,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import {
  fetchEntryQuote,
  fetchMyTeam,
  fetchTournament,
  joinTeam,
  payEntry,
  registerTeam,
  removeTeamPlayer,
  withdrawTeam,
} from "@/api/tournamentsThunk";
import {
  EntryQuote,
  TournamentPaymentMethod,
} from "@/components/typings/tournament";
import useTournamentStream from "@/hooks/useTournamentStream";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { naira, personName, showError } from "@/utils/tournament";

type Mode = "new" | "join";

// T07 · Register a team (or join one with its code), then pay the entry
export default function RegisterTeam() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const params = useLocalSearchParams<{ id: string; mode?: Mode }>();
  const id = params.id;
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const myTeam = useAppSelector((s) => s.tournaments.myTeam[id]);
  const { loadingAction } = useAppSelector((s) => s.tournaments);
  const me = useAppSelector((s) => s.auth.user?._id);

  const [mode, setMode] = useState<Mode>(params.mode ?? "new");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [all, setAll] = useState(false);
  const [quote, setQuote] = useState<EntryQuote | null>(null);

  useEffect(() => {
    if (!t) dispatch(fetchTournament(id));
    dispatch(fetchMyTeam(id));
  }, [dispatch, id, t]);

  // Teammates paying or joining show up here as they happen.
  useTournamentStream(id, !!myTeam, (event) => {
    if (event === "pool.updated" || event === "registration.updated")
      dispatch(fetchMyTeam(id));
  });

  // No amount: the quote and payment cover everything still left.
  const teamId = myTeam?._id;
  const left = myTeam?.left ?? 0;
  useEffect(() => {
    if (!teamId || left <= 0) {
      setQuote(null);
      return;
    }
    dispatch(fetchEntryQuote({ id, teamId }))
      .unwrap()
      .then(setQuote)
      .catch(() => setQuote(null));
  }, [dispatch, id, teamId, left]);

  const register = () =>
    dispatch(registerTeam({ id, name: name.trim() }))
      .unwrap()
      .then(() => dispatch(fetchTournament(id)))
      .catch((e) => showError(e, "Couldn't register the team"));
  const join = () =>
    dispatch(joinTeam({ id, code }))
      .unwrap()
      .catch((e) => showError(e, "Couldn't join the team"));

  const pay = async (method: TournamentPaymentMethod) => {
    if (!myTeam) return;
    try {
      const result = await dispatch(
        payEntry({ id, teamId: myTeam._id, method }),
      ).unwrap();
      if (result.status === "PENDING") {
        await WebBrowser.openBrowserAsync(result.checkoutUrl);
        Toast.show({
          type: "info",
          text1: "Checking your payment",
          text2: "It shows here once Paystack confirms it.",
        });
      } else {
        Toast.show({ type: "success", text1: "Paid from your wallet" });
      }
      dispatch(fetchMyTeam(id));
    } catch (e) {
      showError(e, "Payment didn't go through");
    }
  };

  // Captain removes a teammate, or a teammate leaves. What they paid stays
  // in the team's pot.
  const removePlayer = (userId: string, name: string) =>
    myTeam &&
    Alert.alert(
      userId === me ? `Leave ${myTeam.name}?` : `Remove ${name}?`,
      "What they paid stays in the team's pot.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: userId === me ? "Leave" : "Remove",
          style: "destructive",
          onPress: () =>
            dispatch(removeTeamPlayer({ id, teamId: myTeam._id, userId }))
              .unwrap()
              .then(() => {
                if (userId !== me) return;
                dispatch(fetchMyTeam(id));
                dispatch(fetchTournament(id));
                goBack();
              })
              .catch((e) => showError(e, "Couldn't remove the player")),
        },
      ],
    );

  const withdraw = () =>
    myTeam &&
    Alert.alert(
      `Withdraw ${myTeam.name}?`,
      "Everyone who paid is refunded, minus commission and card fees.",
      [
        { text: "Keep the team", style: "cancel" },
        {
          text: "Withdraw",
          style: "destructive",
          onPress: () =>
            dispatch(withdrawTeam({ id, teamId: myTeam._id }))
              .unwrap()
              .then(() => {
                dispatch(fetchTournament(id));
                goBack();
              })
              .catch((e) => showError(e, "Couldn't withdraw")),
        },
      ],
    );

  // ── Not in a team yet: register one or join with a code ──
  if (!myTeam)
    return (
      <Screen title={mode === "new" ? "Register Team" : "Join a Team"}>
        <View style={{ marginTop: px(30) }}>
          <Segmented
            options={[
              { label: "New team", value: "new" },
              { label: "Join with code", value: "join" },
            ]}
            value={mode}
            onChange={setMode}
          />
        </View>
        <View style={{ marginTop: px(30) }}>
          {mode === "new" ? (
            <Field
              label="Team name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Lekki Lions"
              maxLength={40}
            />
          ) : (
            <Field
              label="Team code"
              value={code}
              onChangeText={(v) => setCode(v.toUpperCase())}
              placeholder="From your captain"
              autoCapitalize="characters"
            />
          )}
        </View>
        <Note top={20}>
          {mode === "new"
            ? `You'll be captain. Share the team code so teammates can join and chip in${t ? ` — the team needs ${t.squadSize > 1 ? `up to ${t.squadSize} players` : "players"}` : ""}.`
            : "Ask your captain for the code on their team screen."}
        </Note>
        <ButtonPair
          top={30}
          left={<Outline title="Cancel" onPress={goBack} />}
          right={
            mode === "new" ? (
              <Solid
                title="Register team"
                disabled={!name.trim() || loadingAction}
                onPress={register}
              />
            ) : (
              <Solid
                title="Join team"
                disabled={code.trim().length < 4 || loadingAction}
                onPress={join}
              />
            )
          }
        />
      </Screen>
    );

  // ── My team: code, squad, the shared entry pool ──
  const shown = all ? myTeam.squad : myTeam.squad.slice(0, 4);
  const more = myTeam.squad.length - shown.length;
  const has = (p: string) => myTeam.squad.some((x) => x.position === p);

  return (
    <Screen
      title={myTeam.name}
      lines={[t?.name ?? "", myTeam.isCaptain ? "You're captain" : "Teammate"]}
    >
      <TouchableOpacity
        onPress={() =>
          Share.share({
            message: `Join ${myTeam.name} in ${t?.name ?? "the tournament"} on i-One. Team code: ${myTeam.code}`,
          }).catch(() => {})
        }
        accessibilityRole="button"
        style={{
          backgroundColor: c.block,
          borderRadius: px(30),
          padding: px(36),
          marginTop: px(36),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View>
          <T s={24} c="#999">
            Team code · tap to share
          </T>
          <T s={50} w="700" c={c.g} style={{ letterSpacing: px(6) }}>
            {myTeam.code}
          </T>
        </View>
        <Tag text={myTeam.status === "READY" ? "READY" : "FORMING"} />
      </TouchableOpacity>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: px(18),
          marginTop: px(22),
        }}
      >
        <Pill
          tick={myTeam.players >= myTeam.minPlayers}
          text={`Squad ${myTeam.players}/${myTeam.maxPlayers}`}
        />
        <Pill tick={has("GK") && has("DF")} text="Has GK & DF" />
        <Pill
          tick={myTeam.left === 0}
          text={`${naira(myTeam.pool.paid)} of ${naira(myTeam.pool.target)} paid`}
        />
      </View>

      <Section title="Squad" top={40} />
      {shown.map((p) => (
        <Row key={p._id}>
          <Avatar name={personName(p)} />
          <View style={{ flex: 1, marginLeft: px(28) }}>
            <T s={29}>{personName(p)}</T>
            <T s={23} c={c.sub}>
              {p.position ?? "Player"}
              {p.isCaptain ? " · Captain" : ""}
            </T>
          </View>
          {p.paid > 0 ? (
            <Pill text={`Paid ${naira(p.paid)}`} />
          ) : (
            <Tag text="NOT PAID" />
          )}
          {myTeam.isCaptain && !p.isCaptain && t?.status === "OPEN" && (
            <T
              s={25}
              c={c.red}
              accessibilityRole="button"
              onPress={() => removePlayer(p._id, personName(p))}
              style={{ marginLeft: px(18) }}
            >
              Remove
            </T>
          )}
        </Row>
      ))}
      {more > 0 && (
        <T
          s={25}
          c={c.sub}
          onPress={() => setAll(true)}
          style={{ textAlign: "center" }}
        >
          + {more} more players
        </T>
      )}

      {myTeam.left > 0 ? (
        <>
          <Section title={`Pay the rest · ${naira(myTeam.left)}`} />
          {myTeam.inProgress > 0 && (
            <Note top={16}>
              {naira(myTeam.inProgress)} is being paid by card right now. It
              comes off once it goes through (or frees up after 15 minutes).
            </Note>
          )}
          {quote && (
            <View
              style={{
                backgroundColor: c.row,
                borderRadius: px(30),
                paddingHorizontal: px(33),
                paddingVertical: px(20),
                marginTop: px(24),
              }}
            >
              <KV label="Entry left to pay" value={naira(quote.left)} />
              {quote.wallet && (
                <KV label="Wallet total" value={naira(quote.wallet.total)} />
              )}
              {quote.card && (
                <>
                  <Line m={8} />
                  <KV
                    label="Card total (incl. card fee)"
                    value={naira(quote.card.total)}
                  />
                </>
              )}
            </View>
          )}
          <ButtonPair
            top={30}
            left={
              <Outline title="Pay by card" onPress={() => pay("PROVIDER")} />
            }
            right={
              <Solid
                title="Pay from wallet"
                disabled={loadingAction}
                onPress={() => pay("WALLET")}
              />
            }
          />
        </>
      ) : (
        <Note top={30}>
          {"The entry is fully paid. You're in once entries close."}
        </Note>
      )}

      {myTeam.isCaptain && t?.status === "OPEN" && (
        <T
          s={27}
          w="600"
          c={c.red}
          accessibilityRole="button"
          onPress={withdraw}
          style={{ textAlign: "center", marginTop: px(40) }}
        >
          Withdraw team
        </T>
      )}
      {!myTeam.isCaptain && t?.status === "OPEN" && me && (
        <T
          s={27}
          w="600"
          c={c.red}
          accessibilityRole="button"
          onPress={() => removePlayer(me, "")}
          style={{ textAlign: "center", marginTop: px(40) }}
        >
          Leave team
        </T>
      )}
    </Screen>
  );
}
