import React, { useEffect } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import dayjs from "dayjs";
import {
  Banner,
  Note,
  Outline,
  Screen,
  Section,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import {
  answerSuggestions,
  fetchTournament,
  withdrawTournament,
} from "@/api/tournamentsThunk";
import {
  PitchDayStatus,
  TournamentPitchDay,
} from "@/components/typings/tournament";
import useTournamentStream from "@/hooks/useTournamentStream";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  fMinutes,
  minutesOf,
  naira,
  plural,
  showError,
} from "@/utils/tournament";

const fClock = (from: string, to: string) =>
  `${fMinutes(minutesOf(from))} – ${fMinutes(minutesOf(to))}`;
const fDate = (date: string) => dayjs(date).format("ddd D MMM");

const LABEL: Record<PitchDayStatus, string> = {
  PENDING: "WAITING",
  APPROVED: "APPROVED",
  DECLINED: "DECLINED",
  SUGGESTED: "NEW HOURS",
  // Only after a postpone, so not seen while waiting for approval.
  RELEASED: "RELEASED",
};

// Organiser, while PENDING_PITCH_APPROVAL: each pitch's days as the owners
// answered them. Accept or turn down suggested hours, ask another pitch for
// days nobody holds, or withdraw to draft. Entries open by themselves once
// nothing is waiting and every match fits.
export default function Approvals() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useAppSelector((s) => s.tournaments.byId[id]);
  const { loadingAction } = useAppSelector((s) => s.tournaments);

  useEffect(() => {
    dispatch(fetchTournament(id));
  }, [dispatch, id]);
  // Owners answering show up here as they happen.
  useTournamentStream(id);

  if (!t)
    return (
      <Screen title="Pitch Approvals">
        <ActivityIndicator color={c.g} style={{ marginTop: px(80) }} />
      </Screen>
    );

  const waitingForApproval = t.status === "PENDING_PITCH_APPROVAL";
  const a = t.approval;

  // Dates where no pitch holds the day any more: no matches then.
  const dates = [
    ...new Set(t.pitches.flatMap((p) => p.days.map((d) => d.date))),
  ].sort();
  const uncovered = dates.filter((date) =>
    t.pitches.every((p) =>
      p.days.every((d) => d.date !== date || d.status === "DECLINED"),
    ),
  );

  const answer = (bookingId: string, date: string, accept: boolean) =>
    dispatch(
      answerSuggestions({ id, responses: [{ bookingId, date, accept }] }),
    )
      .unwrap()
      .catch((e) => showError(e, "Couldn't answer"));

  const turnDown = (bookingId: string, pitch: string, d: TournamentPitchDay) =>
    Alert.alert(
      `Drop ${fDate(d.date)} at ${pitch}?`,
      "The day is freed. You can ask another pitch for it.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Drop day",
          style: "destructive",
          onPress: () => answer(bookingId, d.date, false),
        },
      ],
    );

  const withdraw = () =>
    Alert.alert(
      "Move back to draft?",
      "Every pitch hold is released and the owners are told. You can edit and send again; answers already given are kept for the same pitch, date and hours.",
      [
        { text: "Keep waiting", style: "cancel" },
        {
          text: "Back to draft",
          style: "destructive",
          onPress: () =>
            dispatch(withdrawTournament(id))
              .unwrap()
              .then(() => router.back())
              .catch((e) => showError(e, "Couldn't withdraw")),
        },
      ],
    );

  const askPitch = (date?: string) =>
    router.push({
      pathname: "/tournaments/[id]/ask-pitch",
      params: { id, ...(date && { date }) },
    });

  const stuck = !!a && a.pendingDays === 0 && a.suggestedDays === 0 && !a.fits;

  return (
    <Screen title="Pitch Approvals" lines={[t.name]}>
      {!waitingForApproval ? (
        <Note top={30}>
          {t.status === "OPEN"
            ? "Every pitch is sorted. Entries are open."
            : "This tournament isn't waiting for pitch owners."}
        </Note>
      ) : stuck ? (
        <Banner
          amber
          title="Not enough pitch time"
          text="Ask another pitch or day, or move back to draft."
        />
      ) : (
        a && (
          <Banner
            amber={a.suggestedDays > 0}
            title={
              a.suggestedDays > 0
                ? `${plural(a.suggestedDays, "day", "days")} with new hours to answer`
                : a.pendingDays > 0
                  ? `Waiting for owners on ${plural(a.pendingDays, "day", "days")}`
                  : "Nearly there"
            }
            text={[
              a.declinedDays > 0 &&
                `${plural(a.declinedDays, "day", "days")} declined`,
              a.fits ? "every match still fits" : "matches don't all fit yet",
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        )
      )}

      {!!uncovered.length && waitingForApproval && (
        <View
          style={{
            marginTop: px(24),
            backgroundColor: c.redBg,
            borderWidth: px(3),
            borderColor: c.red,
            borderRadius: px(20),
            padding: px(24),
            gap: px(6),
          }}
        >
          <T s={26} w="600">
            {`No pitch on ${uncovered.map((d) => dayjs(d).format("ddd D")).join(", ")}`}
          </T>
          <T s={24} c={c.sub}>
            {a?.fits
              ? "Every match still fits without it, so you can leave it."
              : "Ask another pitch for it, or the matches won't all fit."}
          </T>
          <T
            s={25}
            w="600"
            c={c.gDeep}
            accessibilityRole="button"
            onPress={() => askPitch(uncovered[0])}
            style={{ marginTop: px(6) }}
          >
            Ask another pitch
          </T>
        </View>
      )}

      {t.pitches.map((p) => (
        <View key={p.bookingId}>
          <Section title={p.name} top={40} />
          <T
            s={23}
            c={c.sub}
            style={{ marginTop: px(-12), marginBottom: px(14) }}
          >
            {p.hireTotal != null
              ? `Hire ${naira(p.hireTotal)} for the held hours`
              : "Price not set: agree it with the owner"}
          </T>
          {p.days.map((d) => {
            const tone =
              d.status === "APPROVED"
                ? c.gDeep
                : d.status === "DECLINED"
                  ? c.red
                  : d.status === "SUGGESTED"
                    ? c.amber
                    : c.sub;
            return (
              <View
                key={d.date}
                style={{
                  backgroundColor: c.row,
                  borderBottomWidth: px(3),
                  borderBottomColor: c.rowLine,
                  paddingHorizontal: px(26),
                  paddingVertical: px(20),
                  marginBottom: px(14),
                  gap: px(6),
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: px(14),
                  }}
                >
                  <View style={{ flex: 1, gap: px(4) }}>
                    <T s={28} w="600">
                      {fDate(d.date)}
                    </T>
                    <T s={23} c={tone}>
                      {d.status === "DECLINED"
                        ? d.declineReason
                          ? `Declined · ${d.declineReason}`
                          : "Declined"
                        : d.status === "SUGGESTED"
                          ? `Owner suggests ${fClock(d.startTime, d.mustFinishBy)}`
                          : fClock(d.startTime, d.mustFinishBy)}
                    </T>
                    {!!d.askedStartTime && !!d.askedMustFinishBy && (
                      <T s={22} c={c.sub}>
                        {`You asked ${fClock(d.askedStartTime, d.askedMustFinishBy)}`}
                      </T>
                    )}
                  </View>
                  <Tag text={LABEL[d.status]} />
                </View>
                {d.status === "SUGGESTED" && waitingForApproval && (
                  <View
                    style={{
                      flexDirection: "row",
                      gap: px(20),
                      marginTop: px(10),
                    }}
                  >
                    <Outline
                      title="Drop day"
                      color={c.red}
                      onPress={() => turnDown(p.bookingId, p.name, d)}
                      style={{ flex: 1 }}
                    />
                    <Solid
                      title="Accept hours"
                      disabled={loadingAction}
                      onPress={() => answer(p.bookingId, d.date, true)}
                      style={{ flex: 1 }}
                    />
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ))}

      {waitingForApproval && (
        <>
          <Outline
            title="Ask another pitch"
            onPress={() => askPitch()}
            style={{ marginTop: px(30) }}
          />
          <T
            s={27}
            w="600"
            c={c.red}
            accessibilityRole="button"
            onPress={withdraw}
            style={{ textAlign: "center", marginTop: px(36) }}
          >
            Move back to draft
          </T>
        </>
      )}
    </Screen>
  );
}
