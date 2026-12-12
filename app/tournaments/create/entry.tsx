import React from "react";
import { TextInput, View } from "react-native";
import { router } from "expo-router";
import {
  ButtonPair,
  DateField,
  Field,
  goBack,
  KV,
  Label,
  Line,
  Note,
  Outline,
  Row,
  Screen,
  Section,
  Segmented,
  Solid,
  Steps,
  T,
  TrophyIcon,
} from "@/components/tournaments/ui";
import {
  TournamentCreateForm,
  TournamentFeeMode,
} from "@/components/typings/tournament";
import { createTournament, submitTournament } from "@/api/tournamentsThunk";
import {
  resetTournamentDraft,
  setTournamentDraft,
} from "@/redux/reducers/tournaments";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import {
  firstKickOff,
  budget,
  commas,
  fDayTime,
  naira,
  prizeProblem,
  showError,
  toCreatePayload,
} from "@/utils/tournament";

const FEES: { value: TournamentFeeMode; label: string }[] = [
  { value: "FREE", label: "Free" },
  { value: "PER_TEAM", label: "Per team" },
];
const TWO_HOURS = 2 * 3600 * 1000;

// T04 · Create · Entry & prizes
export default function Entry() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const d = useAppSelector((s) => s.tournaments.draft);
  const { loadingAction } = useAppSelector((s) => s.tournaments);
  const set = (change: Partial<TournamentCreateForm>) =>
    dispatch(setTournamentDraft(change));
  const b = budget(d);
  const potLabel =
    d.feeMode === "FREE"
      ? "Entry pot"
      : `Entry pot (${d.teamCount} teams × ${naira(b.fee)})`;

  const kickOff = firstKickOff(d);
  const closes = new Date(d.closesAt).getTime();
  const problem =
    d.feeMode === "PER_TEAM" && b.fee < 100 * 100
      ? "The team fee must be at least ₦100"
      : closes > kickOff - TWO_HOURS
        ? "Entries must close at least 2 hours before kick-off"
        : closes <= Date.now()
          ? "Entries must close in the future"
          : prizeProblem(d);

  const send = async () => {
    try {
      const created = await dispatch(
        createTournament(toCreatePayload(d)),
      ).unwrap();
      await dispatch(submitTournament(created._id)).unwrap();
      dispatch(resetTournamentDraft());
      router.dismissTo("/(tabs)/tournaments");
      router.push(`/tournaments/${created._id}`);
      // TM05: share the link straight away; back goes to the tournament.
      router.push({
        pathname: "/tournaments/[id]/share",
        params: { id: created._id },
      });
    } catch (e) {
      showError(e, "Couldn't create the tournament");
    }
  };

  const prize = (
    label: string,
    key: "champions" | "runnersUp" | "third",
    color: string,
  ) => (
    <Row style={{ minHeight: px(87) }}>
      <TrophyIcon size={42} color={color} />
      <T s={30} style={{ flex: 1, marginLeft: px(28) }}>
        {label}
      </T>
      <T s={29} w="600">
        ₦
      </T>
      <TextInput
        accessibilityLabel={`${label} prize in naira`}
        value={d[key]}
        onChangeText={(v) => set({ [key]: commas(v) })}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor={c.sub}
        style={{
          padding: 0,
          minWidth: px(60),
          textAlign: "right",
          color: c.ink,
          fontWeight: "600",
          fontSize: px(29),
        }}
      />
    </Row>
  );

  return (
    <Screen
      title="Create Tournament"
      top={<Steps n={3} />}
      footer={
        <ButtonPair
          top={0}
          left={<Outline title="Back" onPress={goBack} />}
          right={
            <Solid
              title="Send for approval"
              disabled={!!problem || loadingAction}
              onPress={send}
            />
          }
        />
      }
    >
      <View>
        <Label>Entry fee</Label>
        <Segmented
          options={FEES}
          value={d.feeMode}
          onChange={(feeMode) => set({ feeMode })}
        />
      </View>
      <View style={{ flexDirection: "row", gap: px(24), marginTop: px(26) }}>
        {d.feeMode !== "FREE" && (
          <View style={{ flex: 1 }}>
            <Field
              label="Amount per team"
              prefix="₦"
              keyboardType="number-pad"
              placeholder="0"
              value={d.fee}
              onChangeText={(v) => set({ fee: commas(v) })}
            />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <DateField
            label="Entries close"
            value={new Date(d.closesAt)}
            text={fDayTime(d.closesAt)}
            onChange={(x) => set({ closesAt: x.toISOString() })}
          />
        </View>
      </View>

      <View
        style={{
          backgroundColor: c.row,
          borderRadius: px(30),
          paddingHorizontal: px(33),
          paddingVertical: px(20),
          marginTop: px(24),
        }}
      >
        <T s={27} w="600">
          Budget if all {d.teamCount} teams enter
        </T>
        <KV label={potLabel} value={naira(b.pot)} />
        <KV label="Pitch hire" value={`- ${naira(b.hire)}`} />
        <KV label="Prizes" value={`- ${naira(b.prizes)}`} />
        <Line m={8} />
        <KV
          strong
          label="Organiser earns"
          value={`${b.earns < 0 ? "- " : ""}${naira(Math.abs(b.earns))}`}
          color={b.earns < 0 ? c.red : c.gDeep}
        />
      </View>

      <Section title="Prizes" />
      {prize("Champions", "champions", c.gDeep)}
      {prize("Runners-up", "runnersUp", c.sub)}
      {prize("Third place", "third", c.sub)}
      <Note top={0}>
        {problem ??
          "Entry fees are held by i-One and reach your wallet when you confirm the teams. You pay pitch hire and prizes yourself. Leave prizes empty for a trophy."}
      </Note>
    </Screen>
  );
}
