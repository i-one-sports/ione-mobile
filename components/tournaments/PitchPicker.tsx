import React, { useEffect } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { nearByLocation } from "@/api/sessions";
import { TournamentCreateForm } from "@/components/typings/tournament";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { formatDistance } from "@/utils/distance";
import { naira } from "@/utils/tournament";
import { Note, Section, T, Tag } from "./ui";

export type PickerPitch = TournamentCreateForm["pitches"][number];

// GET /location/nearby rows, as the picker needs them.
const toPitch = (
  raw: any,
): PickerPitch & { metres?: number; city?: string } => ({
  id: raw._id,
  name: raw.name,
  address: raw.address ?? "",
  hirePerHour:
    typeof raw.tournamentHirePerHour === "number"
      ? raw.tournamentHirePerHour
      : null,
  metres: typeof raw.distance === "number" ? raw.distance : undefined,
  city: raw.city,
});

/**
 * Pitches near the organiser in the tournament's city, to tick. Used by
 * create (T03) and by changing pitches after an owner declines.
 */
export default function PitchPicker({
  city,
  picked,
  onToggle,
  declined = [],
}: {
  city: string;
  /** Location ids ticked. */
  picked: string[];
  onToggle: (pitch: PickerPitch) => void;
  /** Location ids whose owner declined: shown, but can't be ticked. */
  declined?: string[];
}) {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { pitches: nearby, loadingPitches } = useAppSelector((s) => s.sessions);

  const coords = user?.location?.coordinates;
  useEffect(() => {
    if (!coords) return;
    const [lat, lng] = coords;
    dispatch(nearByLocation({ lat, lng }));
  }, [dispatch, coords]);

  const list = ((nearby as any[]) ?? [])
    .filter((p) => p?._id && p?.name)
    .map(toPitch)
    .filter((p) => !p.city || p.city === city);

  return (
    <>
      <Section title={`Pitches on i-One · ${city}`} />
      {!coords ? (
        <Note top={0}>Add your location in your profile to see pitches.</Note>
      ) : loadingPitches && !list.length ? (
        <ActivityIndicator color={c.g} />
      ) : !list.length ? (
        <Note top={0}>{`No pitches near you in ${city} yet.`}</Note>
      ) : null}
      <View style={{ gap: px(22) }}>
        {list.map((p) => {
          const on = picked.includes(p.id);
          const no = declined.includes(p.id);
          return (
            <TouchableOpacity
              key={p.id}
              disabled={no}
              onPress={() => onToggle(p)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on, disabled: no }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: px(28),
                borderWidth: px(3),
                borderRadius: px(24),
                borderColor: on ? c.g : c.line,
                backgroundColor: on ? c.row : c.card,
                paddingHorizontal: px(30),
                minHeight: px(144),
                paddingVertical: px(18),
                opacity: no ? 0.5 : 1,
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
                {on && <Feather name="check" size={px(34)} color="#000" />}
              </View>
              <View style={{ flex: 1 }}>
                <T s={30} w="600">
                  {p.name}
                </T>
                <T s={25} c={c.sub} numberOfLines={2}>
                  {p.address}
                  {p.metres ? ` · ${formatDistance(p.metres)}` : ""}
                </T>
              </View>
              {no ? (
                <Tag text="DECLINED" />
              ) : (
                <T s={28} w="600">
                  {p.hirePerHour ? `${naira(p.hirePerHour)}/hr` : "Ask owner"}
                </T>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
}
