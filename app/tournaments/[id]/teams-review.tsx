import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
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
  Tag,
} from "@/components/tournaments/ui";
import {
  confirmTeams,
  fetchTournament,
  generateFixtures,
} from "@/api/tournamentsThunk";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { fDay, naira, plural, showError } from "@/utils/tournament";

// T09 · Teams ready (organiser): confirm the teams, then draw the fixtures
export default function TeamsReview() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const teams = useAppSelector((s) => s.tournaments.teams[id]) ?? [];
  const draw = useAppSelector((s) => s.tournaments.draftFixtures[id]);
  const { loadingAction } = useAppSelector((s) => s.tournaments);

  useEffect(() => {
    dispatch(fetchTournament(id));
  }, [dispatch, id]);

  if (!t)
    return (
      <Screen title="Teams">
        <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
      </Screen>
    );

  const ready = teams.filter((x) => x.status === "READY");
  const pot = ready.reduce((sum, x) => sum + x.pool.paid, 0);

  // No toast: the server's "teams confirmed" notification says how much
  // reached the wallet.
  const confirm = () =>
    dispatch(confirmTeams(id))
      .unwrap()
      .catch((e) => showError(e, "Couldn't confirm the teams"));
  const makeDraw = () =>
    dispatch(generateFixtures(id))
      .unwrap()
      .catch((e) => showError(e, "Couldn't draw the fixtures"));

  const seeded = draw?.seeds ?? [];

  return (
    <Screen
      title={t.name}
      lines={["Organiser view", `Entries closed · ${fDay(t.startsAt)}`]}
      bookmark
      banner={
        <Banner
          title={t.fundsReleased ? "Teams confirmed" : "Teams are ready"}
          text={
            t.fundsReleased
              ? seeded.length
                ? "Check the draw, then assign a referee to every pitch."
                : "Draw the fixtures next. You can redraw until you publish."
              : `${plural(ready.length, "team", "teams")} ready · ${naira(pot)} in entry fees`
          }
        />
      }
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: px(48),
          marginBottom: px(22),
        }}
      >
        <T s={31} w="600">
          {seeded.length
            ? `${seeded.length} teams · seeded by average rating`
            : `${ready.length} of ${t.teamCount} teams`}
        </T>
        <T s={24} c={c.sub}>
          {seeded.length ? "Avg" : "Paid"}
        </T>
      </View>

      {seeded.length
        ? seeded.map((x) => (
            <Row
              key={x.teamId}
              style={{
                minHeight: px(93),
                marginBottom: px(12),
                paddingHorizontal: px(24),
              }}
            >
              <T s={24} c={c.sub} style={{ width: px(54) }}>
                {x.seed}
              </T>
              <Pent name={x.name} size={54} />
              <T
                s={29}
                numberOfLines={1}
                style={{ flex: 1, marginLeft: px(27) }}
              >
                {x.name}
              </T>
              <T s={28} w="600" style={{ width: px(96), textAlign: "right" }}>
                {x.avgRating.toFixed(1)}
              </T>
            </Row>
          ))
        : ready.map((x) => (
            <Row
              key={x._id}
              style={{
                minHeight: px(93),
                marginBottom: px(12),
                paddingHorizontal: px(24),
              }}
            >
              <Pent name={x.name} size={54} />
              <T
                s={29}
                numberOfLines={1}
                style={{ flex: 1, marginLeft: px(27) }}
              >
                {x.name}
              </T>
              <Tag text={`${x.players} PLAYERS`} />
              <T s={26} w="600" style={{ marginLeft: px(18) }}>
                {naira(x.pool.paid)}
              </T>
            </Row>
          ))}

      {!t.fundsReleased ? (
        <>
          <Note top={4}>
            Confirming moves the entry fees to your wallet. After that,
            cancelling means refunding every team from your wallet.
          </Note>
          <Solid
            title="Confirm teams"
            disabled={loadingAction}
            onPress={confirm}
            style={{ marginTop: px(30) }}
          />
        </>
      ) : !seeded.length ? (
        <Solid
          title="Draw fixtures"
          disabled={loadingAction}
          onPress={makeDraw}
          style={{ marginTop: px(30) }}
        />
      ) : (
        <>
          <Note top={4}>
            {`${plural(draw!.fixtures.length, "match", "matches")} drawn. Nothing is shared until you publish.`}
          </Note>
          <ButtonPair
            top={30}
            left={<Outline title="Draw again" onPress={makeDraw} />}
            right={
              <Solid
                title="Assign referees"
                onPress={() => router.push(`/tournaments/${id}/referees`)}
              />
            }
          />
        </>
      )}
    </Screen>
  );
}
