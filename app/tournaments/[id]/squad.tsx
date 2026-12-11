import React, { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { Toast } from "toastify-react-native";
import {
  Note,
  Outline,
  Row,
  Screen,
  Section,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import { PlayerLine } from "@/components/tournaments/Lineup";
import { lineupSample as S } from "@/constants/lineupSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { shareOnWhatsApp, shareText, teamInviteLink } from "@/utils/team";
import { plural } from "@/utils/tournament";

// LU07 · Grow the squad: the captain adds team players to the tournament
// squad any time, or invites someone new straight into it. No limit on
// subs. Sample data: the server still caps the squad and locks it when
// entries close.
export default function Squad() {
  const c = useTournamentColors();
  const { home, playersPerSide: n } = S;
  const [squadCount, setSquadCount] = useState(home.squad.length);
  const [notIn, setNotIn] = useState(home.notInSquad);

  const invite = `Join ${home.name} on i-One. You'll go straight into our squad for ${S.tournament.name}.\n${teamInviteLink("LIONS24")}?addToSquad=sample`;

  return (
    <Screen title="Squad" lines={[`${home.name} · ${S.tournament.name}`]}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderWidth: px(3),
          borderColor: c.bannerLine,
          backgroundColor: c.banner,
          borderRadius: px(24),
          padding: px(26),
        }}
      >
        <View style={{ flex: 1 }}>
          <T s={32} w="700">
            {plural(squadCount, "player", "players")}
          </T>
          <T s={23} c={c.sub}>
            {`${n} on the pitch · no limit on subs`}
          </T>
        </View>
        <Tag text={squadCount >= n ? "READY" : "FORMING"} />
      </View>

      <Section title="On your team, not in this squad" top={40} />
      {notIn.length === 0 && (
        <Note top={0}>Everyone on your team is in this squad.</Note>
      )}
      {notIn.map((p) => (
        <Row key={p._id} style={{ minHeight: px(100), marginBottom: px(12) }}>
          <PlayerLine player={p} />
          <TouchableOpacity
            onPress={() => {
              setNotIn((x) => x.filter((q) => q._id !== p._id));
              setSquadCount((x) => x + 1);
              Toast.show({
                type: "success",
                text1: `${p.name} added`,
                text2: "They can be picked from the next team sheet.",
              });
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Add ${p.name}`}
          >
            <T s={24} w="700" c={c.gDeep}>
              + Add
            </T>
          </TouchableOpacity>
        </Row>
      ))}

      <Section title="Someone new?" top={30} />
      <View
        style={{
          borderWidth: px(3),
          borderStyle: "dashed",
          borderColor: c.g,
          backgroundColor: c.mint,
          borderRadius: px(20),
          padding: px(26),
          gap: px(6),
        }}
      >
        <T s={26} w="600">
          Invite a player straight into this squad
        </T>
        <T s={22} c={c.sub}>
          {`They join ${home.name} and this squad in one tap`}
        </T>
        <View style={{ flexDirection: "row", gap: px(18), marginTop: px(16) }}>
          <Solid
            title="Share on WhatsApp"
            onPress={() => shareOnWhatsApp(invite)}
            style={{ flex: 1 }}
          />
          <Outline
            title="Copy link"
            onPress={() => shareText(invite)}
            style={{ paddingHorizontal: px(30) }}
          />
        </View>
      </View>
      <Note top={20}>
        {`No subs? That's fine, play with ${n}. Add players any time during the tournament; they can be picked from the next team sheet.`}
      </Note>
    </Screen>
  );
}
