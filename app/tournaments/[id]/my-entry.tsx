import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Toast } from "toastify-react-native";
import {
  ButtonPair,
  goBack,
  KV,
  Line,
  Note,
  Outline,
  Pent,
  Screen,
  Section,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import {
  fetchEntryQuote,
  fetchMyTeam,
  fetchTournament,
  payEntry,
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
import { shareOnWhatsApp, shareText, tournamentLink } from "@/utils/team";

// TM08 · Team entered: the squad, its status, the entry-fee pool, and the
// tournament link to bring more teams. The design has no payment; paid
// tournaments keep the pool and Pay buttons here.
export default function MyEntry() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const entry = useAppSelector((s) => s.tournaments.myTeam[id]);
  const { loadingAction } = useAppSelector((s) => s.tournaments);
  const me = useAppSelector((s) => s.auth.user?._id);
  const [quote, setQuote] = useState<EntryQuote | null>(null);

  useEffect(() => {
    if (!t) dispatch(fetchTournament(id));
    dispatch(fetchMyTeam(id));
  }, [dispatch, id, t]);

  // Teammates paying, or the captain changing the squad, show up here.
  useTournamentStream(id, !!entry, (event) => {
    if (event === "pool.updated" || event === "registration.updated")
      dispatch(fetchMyTeam(id));
  });

  // No amount: the quote and payment cover everything still left.
  const entryId = entry?._id;
  const left = entry?.left ?? 0;
  useEffect(() => {
    if (!entryId || left <= 0) {
      setQuote(null);
      return;
    }
    dispatch(fetchEntryQuote({ id, entryId }))
      .unwrap()
      .then(setQuote)
      .catch(() => setQuote(null));
  }, [dispatch, id, entryId, left]);

  if (entry === undefined || !t)
    return (
      <Screen title="Your Team">
        <ActivityIndicator color={c.g} style={{ marginTop: px(80) }} />
      </Screen>
    );
  if (entry === null)
    return (
      <Screen title={t.name}>
        <Note top={40}>{"You're not in a squad for this tournament."}</Note>
        <Outline title="Back" onPress={goBack} style={{ marginTop: px(30) }} />
      </Screen>
    );

  const open = t.status === "OPEN";
  const ready = entry.status === "READY";
  const short = Math.max(0, entry.minPlayers - entry.players);
  const shareMessage = `Enter your team in ${t.name} on i-One.\n${tournamentLink(id)}`;

  const pay = async (method: TournamentPaymentMethod) => {
    try {
      const result = await dispatch(
        payEntry({ id, entryId: entry._id, method }),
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

  const leave = () =>
    me &&
    Alert.alert(
      "Leave the squad?",
      "What you paid stays in the team's pool. You stay on the team.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: () =>
            dispatch(removeTeamPlayer({ id, entryId: entry._id, userId: me }))
              .unwrap()
              .then(() => {
                dispatch(fetchMyTeam(id));
                dispatch(fetchTournament(id));
                goBack();
              })
              .catch((e) => showError(e, "Couldn't leave")),
        },
      ],
    );

  const withdraw = () =>
    Alert.alert(
      `Withdraw ${entry.name}?`,
      "The spot frees up. Everyone who paid gets the entry back (commission and card fees are kept). The team itself stays.",
      [
        { text: "Keep it in", style: "cancel" },
        {
          text: "Withdraw",
          style: "destructive",
          onPress: () =>
            dispatch(withdrawTeam({ id, entryId: entry._id }))
              .unwrap()
              .then(() => {
                dispatch(fetchTournament(id));
                goBack();
              })
              .catch((e) => showError(e, "Couldn't withdraw")),
        },
      ],
    );

  return (
    <Screen title={t.name}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: px(24),
          borderWidth: px(3),
          borderColor: ready ? c.g : c.amber,
          backgroundColor: ready ? c.mint : c.amberBg,
          borderRadius: px(24),
          padding: px(26),
          marginTop: px(10),
        }}
      >
        <Pent name={entry.name} size={80} />
        <View style={{ flex: 1, gap: px(4) }}>
          <T s={30} w="600">
            {`${entry.name} ${ready ? "are in" : "are entered"}`}
          </T>
          <T s={23} c={c.sub}>
            {`Squad of ${entry.players} · ${ready ? "Ready" : "Forming"} · ${t.teamsRegistered} of ${t.teamCount} teams`}
          </T>
        </View>
        <Tag text={ready ? "READY" : "FORMING"} />
      </View>
      {!ready && (
        <Note>
          {[
            short > 0 &&
              `Needs ${short} more ${short === 1 ? "player" : "players"} (at least ${entry.minPlayers}).`,
            entry.left > 0 && `${naira(entry.left)} of the entry still to pay.`,
            "Teams that aren't ready when entries close are dropped and refunded.",
          ]
            .filter(Boolean)
            .join(" ")}
        </Note>
      )}

      <Section title="Your squad for this tournament" top={36} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: px(14) }}>
        {entry.squad.map((p) => (
          <View
            key={p._id}
            style={{
              backgroundColor: c.chip,
              borderRadius: 99,
              paddingHorizontal: px(22),
              paddingVertical: px(10),
            }}
          >
            <T s={24}>
              {[
                personName(p).split(" ")[0],
                p.position,
                p.isCaptain ? "C" : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              {t.entry.amount > 0 && p.paid > 0 ? " ✓" : ""}
            </T>
          </View>
        ))}
      </View>
      {t.entry.amount > 0 && <Note top={12}>✓ has paid toward the entry.</Note>}

      {open && entry.isCaptain && (
        <ButtonPair
          top={30}
          left={
            <Outline
              title="Edit squad"
              onPress={() =>
                router.push({
                  pathname: "/tournaments/[id]/enter",
                  params: { id, teamId: entry.teamId ?? "", edit: "1" },
                })
              }
            />
          }
          right={<Outline title="Withdraw" color={c.red} onPress={withdraw} />}
        />
      )}
      {/* LU07: the squad can grow any time during the tournament. */}
      {entry.isCaptain &&
        ["OPEN", "TEAMS_LOCKED", "SCHEDULED", "LIVE"].includes(t.status) && (
          <Outline
            title="Squad · add players"
            onPress={() =>
              router.push({
                pathname: "/tournaments/[id]/squad",
                params: { id },
              })
            }
            style={{ marginTop: px(open ? 20 : 30) }}
          />
        )}
      {open && !entry.isCaptain && (
        <T
          s={27}
          w="600"
          c={c.red}
          accessibilityRole="button"
          onPress={leave}
          style={{ textAlign: "center", marginTop: px(30) }}
        >
          Leave squad
        </T>
      )}

      {entry.pool.target > 0 &&
        (entry.left > 0 ? (
          <>
            <Section title={`Pay the entry · ${naira(entry.left)} left`} />
            <T s={25} c={c.sub}>
              {`${naira(entry.pool.paid)} of ${naira(entry.pool.target)} paid. Anyone in the squad can pay any part.`}
            </T>
            {entry.inProgress > 0 && (
              <Note top={16}>
                {naira(entry.inProgress)} is being paid by card right now. It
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
            {open && (
              <ButtonPair
                top={30}
                left={
                  <Outline
                    title="Pay by card"
                    onPress={() => pay("PROVIDER")}
                  />
                }
                right={
                  <Solid
                    title="Pay from wallet"
                    disabled={loadingAction}
                    onPress={() => pay("WALLET")}
                  />
                }
              />
            )}
          </>
        ) : (
          <Note top={30}>The entry is fully paid.</Note>
        ))}

      {open && (
        <>
          <Section title="Bring more teams" />
          <View
            style={{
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
                Share the tournament
              </T>
              <T s={27} w="600" numberOfLines={1}>
                {tournamentLink(id).replace("https://", "")}
              </T>
            </View>
            <View style={{ flexDirection: "row", gap: px(18) }}>
              <Solid
                title="Share on WhatsApp"
                onPress={() => shareOnWhatsApp(shareMessage)}
                style={{ flex: 1 }}
              />
              <Outline
                title="More"
                onPress={() => shareText(shareMessage)}
                style={{ paddingHorizontal: px(36) }}
              />
            </View>
          </View>
        </>
      )}
      <Note top={24}>
        Fixtures show on the tournament page once the organiser publishes them.
      </Note>
    </Screen>
  );
}
