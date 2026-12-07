import React from "react";
import { View } from "react-native";
import { Avatar, Pent, Row, Screen, T, Tag } from "@/components/tournaments/ui";
import { demoAwards as a } from "@/constants/tournamentSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";

// T16 · Tournament awards
export default function Awards() {
  const c = useTournamentColors();
  return (
    <Screen
      title="Tournament Awards"
      lines={[
        "Lekki Super Cup",
        `Voting closed · ${a.votes} of ${a.eligible} voted`,
      ]}
      bookmark
    >
      <View style={{ marginTop: px(14) }}>
        {a.winners.map((w) => (
          <Row key={w.key} style={{ minHeight: px(158) }}>
            {w.isTeam ? (
              <Pent name={w.winnerName} size={78} />
            ) : (
              <Avatar name={w.winnerName} size={78} />
            )}
            <View style={{ flex: 1, marginLeft: px(27) }}>
              <T s={23} w="600" c={c.gDeep} style={{ letterSpacing: px(1) }}>
                {w.label.toUpperCase()}
              </T>
              <T s={31} w="600">
                {w.winnerName}
              </T>
              <T s={24} c={c.sub}>
                {w.detail}
              </T>
            </View>
            <Tag
              text={w.how.replace("_", " ")}
              dark={w.how === "VOTED" || w.how === "BY_STATS"}
            />
          </Row>
        ))}
      </View>
      <View
        style={{
          borderWidth: px(3),
          borderColor: c.line,
          borderRadius: px(26),
          paddingHorizontal: px(30),
          paddingVertical: px(24),
        }}
      >
        <T s={25} c={c.sub} style={{ lineHeight: px(36) }}>
          {
            "Awards go on each player's profile. Votes count toward rating, the same as session votes."
          }
        </T>
      </View>
    </Screen>
  );
}
