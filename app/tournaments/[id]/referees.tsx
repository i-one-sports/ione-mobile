import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, TouchableOpacity, View } from "react-native";
import dayjs from "dayjs";
import { router, useLocalSearchParams } from "expo-router";
import { Toast } from "toastify-react-native";
import {
  Avatar,
  Banner,
  Field,
  Note,
  Pill,
  Radio,
  Row,
  Screen,
  Sheet,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import {
  addDeviceTournamentReferee,
  fetchFixtures,
  fetchTournament,
  fetchTournamentMatch,
  fetchTournamentReferees,
  publishSchedule,
  removeTournamentReferee,
  swapTournamentMatchReferee,
} from "@/api/tournamentsThunk";
import { Fixture, TournamentReferee } from "@/components/typings/tournament";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  fWindowLong,
  personName,
  plural,
  showError,
  sideName,
} from "@/utils/tournament";

const NG_PHONE = /^(\+?234|0)?[789][01]\d{8}$/;

// T11 · Assign referees (organiser), then publish the schedule
export default function Referees() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const referees = useAppSelector((s) => s.tournaments.referees[id]) ?? [];
  const draw = useAppSelector((s) => s.tournaments.draftFixtures[id]);
  const published = useAppSelector((s) => s.tournaments.fixtures[id]);
  const matches = useAppSelector((s) => s.tournaments.matches);
  const { loadingAction } = useAppSelector((s) => s.tournaments);
  const [editing, setEditing] = useState<string | null>(null);
  // After publishing: the match whose referee is being changed.
  const [swapping, setSwapping] = useState<Fixture | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (!t) dispatch(fetchTournament(id));
    dispatch(fetchTournamentReferees(id));
  }, [dispatch, id, t]);

  const isPublished = !!t?.fixturesPublished;
  useEffect(() => {
    if (isPublished) dispatch(fetchFixtures(id));
  }, [dispatch, id, isPublished]);

  if (!t)
    return (
      <Screen title="Assign Referees">
        <ActivityIndicator color={c.g} style={{ marginTop: px(120) }} />
      </Screen>
    );

  const fixtures = draw?.fixtures ?? published?.fixtures ?? t.fixtures ?? [];
  const pitches = t.pitches.filter((p) => p.status === "APPROVED");
  const slots = pitches.map((p) => {
    const games = fixtures
      .filter((f) => f.pitch.bookingId === p.bookingId)
      .sort((a, b) => a.slotStart.localeCompare(b.slotStart));
    return {
      pitch: p,
      games,
      matches: games.length,
      from: games[0]?.slotStart,
      to: games[games.length - 1]?.slotEnd,
      refs: referees.filter(
        (r) => r.bookingId === p.bookingId && r.status !== "DECLINED",
      ),
    };
  });
  const missing = slots.filter(
    (s) => s.matches > 0 && !s.refs.some((r) => r.status === "ACCEPTED"),
  );
  const phoneOk = NG_PHONE.test(phone.replace(/[\s-]/g, ""));

  const close = () => {
    setEditing(null);
    setName("");
    setPhone("");
  };
  const invite = () =>
    editing &&
    dispatch(
      addDeviceTournamentReferee({
        id,
        bookingId: editing,
        guestName: name,
        guestPhone: phone.replace(/[\s-]/g, ""),
      }),
    )
      .unwrap()
      .then(close)
      .catch((e) => showError(e, "Couldn't add the referee"));
  const remove = (r: TournamentReferee) =>
    Alert.alert(`Remove ${refName(r)}?`, undefined, [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () =>
          dispatch(removeTournamentReferee({ id, refereeId: r._id }))
            .unwrap()
            .catch((e) => showError(e, "Couldn't remove the referee")),
      },
    ]);
  const openSwap = (f: Fixture) => {
    setSwapping(f);
    dispatch(fetchTournamentMatch(f._id));
  };
  const swapTo = (refereeId: string | null) =>
    swapping &&
    dispatch(swapTournamentMatchReferee({ matchId: swapping._id, refereeId }))
      .unwrap()
      .then(() => {
        dispatch(fetchTournamentMatch(swapping._id));
        dispatch(fetchFixtures(id));
        setSwapping(null);
      })
      .catch((e) => showError(e, "Couldn't change the referee"));
  const current = swapping ? matches[swapping._id] : undefined;
  const swapChoices = swapping
    ? referees.filter(
        (r) =>
          r.bookingId === swapping.pitch.bookingId && r.status === "ACCEPTED",
      )
    : [];

  const publish = () =>
    dispatch(publishSchedule(id))
      .unwrap()
      .then(() => {
        Toast.show({
          type: "success",
          text1: "Schedule published",
          text2: "Players are told when their first match is.",
        });
        router.dismissTo({
          pathname: "/tournaments/[id]",
          params: { id, tab: "Fixtures" },
        });
      })
      .catch((e) => showError(e, "Couldn't publish the schedule"));

  const card = (r: TournamentReferee) => (
    <Row key={r._id} style={{ minHeight: px(140) }}>
      <Avatar name={refName(r)} size={84} />
      <View style={{ flex: 1, marginLeft: px(27) }}>
        <T s={30} w="600">
          {refName(r)}
        </T>
        <T s={24} c={c.sub} numberOfLines={1}>
          {r.mode === "CAPTAIN_DEVICE"
            ? `Guest · on ${personName(r.deviceOwner)}'s phone`
            : "i-One referee"}
        </T>
      </View>
      {r.status === "ACCEPTED" ? (
        <Pill tick text="Accepted" />
      ) : (
        <Tag text={r.status} />
      )}
      {!isPublished && (
        <T
          s={26}
          c={c.red}
          accessibilityRole="button"
          onPress={() => remove(r)}
          style={{ marginLeft: px(20) }}
        >
          Remove
        </T>
      )}
    </Row>
  );

  return (
    <Screen title={isPublished ? "Referees" : "Assign Referees"}>
      <View style={{ marginTop: px(34) }}>
        <Banner
          text={
            isPublished
              ? "Tap a match to change its referee. A new referee must be on that match's pitch."
              : "Every pitch with matches needs a referee before you publish. One referee can cover all matches on a pitch."
          }
        />
      </View>
      {slots.map((s, i) => (
        <View key={s.pitch.bookingId} style={{ marginTop: px(44) }}>
          <T s={31} w="600">
            Pitch {i + 1} · {s.pitch.name}
          </T>
          <T
            s={25}
            c={c.sub}
            style={{ marginTop: px(8), marginBottom: px(20) }}
          >
            {s.matches
              ? `${plural(s.matches, "match", "matches")} · ${fWindowLong(s.from, s.to)}`
              : "No matches here in this draw"}
          </T>
          {s.refs.map(card)}
          {t.status !== "COMPLETED" && t.status !== "CANCELLED" && (
            <T
              s={27}
              w="600"
              c={c.gDeep}
              accessibilityRole="button"
              onPress={() => setEditing(s.pitch.bookingId)}
            >
              {s.refs.length ? "Add another referee" : "Add referee"}
            </T>
          )}
          {isPublished &&
            s.games.map((f) => (
              <TouchableOpacity
                key={f._id}
                onPress={() => openSwap(f)}
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: px(20),
                  paddingVertical: px(20),
                  borderBottomWidth: px(3),
                  borderBottomColor: c.line,
                }}
              >
                <T s={27} w="600" style={{ width: px(100) }}>
                  {dayjs(f.slotStart).format("h:mm")}
                </T>
                <View style={{ flex: 1 }}>
                  <T s={24} c={c.sub} numberOfLines={1}>
                    {f.label}
                  </T>
                  <T s={27} numberOfLines={1}>
                    {sideName(f, "teamOne", fixtures)} v{" "}
                    {sideName(f, "teamTwo", fixtures)}
                  </T>
                </View>
                {f.hasReferee ? (
                  <Pill tick text="Ref" />
                ) : (
                  <Tag text="NO REF" />
                )}
              </TouchableOpacity>
            ))}
        </View>
      ))}

      {!isPublished && (
        <>
          {!!missing.length && (
            <Note top={30}>
              {`Still needs a referee: ${missing.map((s) => s.pitch.name).join(", ")}.`}
            </Note>
          )}
          <Solid
            title="Publish schedule"
            disabled={loadingAction || !!missing.length || !fixtures.length}
            onPress={publish}
            style={{ marginTop: px(36) }}
          />
        </>
      )}

      <Sheet
        visible={!!swapping}
        title={swapping ? `Referee · ${swapping.label}` : "Referee"}
        onClose={() => setSwapping(null)}
      >
        <T s={25} c={c.sub}>
          {current
            ? current.referee
              ? `Now: ${current.referee.guestName ?? personName(current.referee.user)}`
              : "No referee on this match yet."
            : "Checking who referees it…"}
        </T>
        <View style={{ marginVertical: px(20) }}>
          {swapChoices.map((r) => (
            <TouchableOpacity
              key={r._id}
              disabled={loadingAction}
              onPress={() => swapTo(r._id)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(20),
                paddingVertical: px(16),
              }}
            >
              <Radio on={current?.referee?._id === r._id} size={44} />
              <T s={28} style={{ flex: 1 }}>
                {refName(r)}
              </T>
            </TouchableOpacity>
          ))}
          {!swapChoices.length && (
            <T s={26} c={c.sub}>
              {
                "Nobody has accepted on this pitch yet. Add a referee to it first."
              }
            </T>
          )}
        </View>
        {!!current?.referee && (
          <T
            s={27}
            w="600"
            c={c.red}
            accessibilityRole="button"
            onPress={() => swapTo(null)}
            style={{ textAlign: "center" }}
          >
            Take the referee off this match
          </T>
        )}
      </Sheet>

      <Sheet visible={!!editing} title="Add a referee" onClose={close}>
        <T s={25} c={c.sub}>
          {
            "At match time, hand this person your phone to record the scores. They don't need an i-One account. Their number is only kept until 30 days after the tournament."
          }
        </T>
        <View style={{ gap: px(24), marginTop: px(20) }}>
          <Field
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Musa Bello"
          />
          <Field
            label="Phone number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="0803 412 7788"
          />
          <Solid
            title="Add referee"
            disabled={!name.trim() || !phoneOk || loadingAction}
            onPress={invite}
          />
        </View>
      </Sheet>
    </Screen>
  );
}

const refName = (r: TournamentReferee) => r.guestName ?? personName(r.user);
