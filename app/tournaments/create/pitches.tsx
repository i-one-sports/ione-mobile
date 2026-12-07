import React from "react";
import { TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useCreateDraft } from "@/components/tournaments/CreateDraft";
import {
  ButtonPair,
  goBack,
  Note,
  Outline,
  Screen,
  Section,
  Solid,
  Steps,
  T,
} from "@/components/tournaments/ui";
import { demoPitches } from "@/constants/tournamentSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { formatDistance } from "@/utils/distance";
import { budget, estimate, fMinutes, naira } from "@/utils/tournament";

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

// T03 · Create · Pitches
export default function Pitches() {
  const c = useTournamentColors();
  const { draft: d, set } = useCreateDraft();
  const est = estimate(d);
  const min = est.minPitches;
  const picked = demoPitches.filter((p) => d.pitchIds.includes(p._id));
  const { hours, hire } = budget(
    d,
    picked.map((p) => p.rate),
  );
  const toggle = (id: string) =>
    set({
      pitchIds: d.pitchIds.includes(id)
        ? d.pitchIds.filter((x) => x !== id)
        : [...d.pitchIds, id],
    });

  return (
    <Screen title="Create Tournament">
      <Steps n={2} />
      <View
        style={{
          backgroundColor: c.block,
          borderRadius: px(30),
          padding: px(36),
          marginTop: px(40),
          gap: px(10),
        }}
      >
        <T s={32} w="600" c="#fff">
          {min
            ? `You need at least ${plural(min, "pitch", "pitches")}`
            : "Not enough time"}
        </T>
        <T s={26} c="#B9BDC1" style={{ lineHeight: px(39) }}>
          {`${d.teamCount} teams · ${plural(est.matches, "match", "matches")} · ${est.slot}-min slots (${est.play} min + changeover). `}
          {min ? (
            <>
              {`With ${plural(min, "pitch", "pitches")} you finish at `}
              <T s={26} w="600" c={c.g}>
                {fMinutes(est.finish(min))}
              </T>
              {min > 1
                ? `. With ${plural(min - 1, "pitch", "pitches")} you'd finish at ${fMinutes(est.finish(min - 1))}.`
                : "."}
            </>
          ) : (
            "It can't finish in time. Go back and allow more time or fewer teams."
          )}
        </T>
      </View>

      <Section title="Pitches on i-One" />
      <View style={{ gap: px(22) }}>
        {demoPitches.map((p) => {
          const on = d.pitchIds.includes(p._id);
          return (
            <TouchableOpacity
              key={p._id}
              onPress={() => toggle(p._id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(28),
                borderWidth: px(3),
                borderRadius: px(24),
                borderColor: on ? c.g : c.line,
                backgroundColor: on ? c.row : c.card,
                paddingHorizontal: px(30),
                height: px(144),
              }}
            >
              <View
                style={{
                  width: px(54),
                  height: px(54),
                  borderRadius: px(14),
                  borderWidth: px(3),
                  borderColor: on ? c.gDeep : c.sub + "70",
                  backgroundColor: on ? c.g : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {on && <Feather name="check" size={px(34)} color="#141414" />}
              </View>
              <View style={{ flex: 1 }}>
                <T s={30} w="600">
                  {p.name}
                </T>
                <T s={25} c={c.sub}>
                  {p.address}
                  {p.metres ? ` · ${formatDistance(p.metres)}` : ""}
                </T>
              </View>
              <T s={28} w="600">
                {p.rate ? `${naira(p.rate)}/hr` : "Free"}
              </T>
            </TouchableOpacity>
          );
        })}
      </View>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: px(6),
          marginTop: px(18),
        }}
      >
        <T s={29}>
          Pitch hire ({picked.length} × {hours} {hours === 1 ? "hr" : "hrs"})
        </T>
        <T s={29} w="600">
          {naira(hire)}
        </T>
      </View>
      <Note>
        Each pitch owner approves the booking. Pitch hire is paid from the entry
        pot.
      </Note>
      <ButtonPair
        top={32}
        left={<Outline title="Back" onPress={goBack} />}
        right={
          <Solid
            title="Next"
            disabled={!min || picked.length < min}
            onPress={() => router.push("/tournaments/create/entry")}
          />
        }
      />
    </Screen>
  );
}
