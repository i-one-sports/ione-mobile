import React from "react";
import { TouchableOpacity } from "react-native";
import { Href, Redirect, router } from "expo-router";
import { Row, Screen, T } from "@/components/tournaments/ui";

const SCREENS: [string, Href][] = [
  ["T01 · Tournaments", "/(tabs)/tournaments"],
  ["T02 · Create · Basics", "/tournaments/create/basics"],
  ["T03 · Create · Pitches", "/tournaments/create/pitches"],
  ["T04 · Create · Entry & prizes", "/tournaments/create/entry"],
  ["T05 · Pitch owner approves", "/owner/tournament-booking/demo"],
  ["T06 · Tournament details", "/tournaments/demo-open"],
  ["T07 · Register a team", "/tournaments/demo-open/register-team"],
  ["T08 · Join as solo player", "/tournaments/demo-open/join-solo"],
  ["T09 · Teams ready", "/tournaments/demo-ready/teams-review"],
  ["T10 · Not full at deadline", "/tournaments/demo-short/deadline"],
  ["T11 · Assign referees", "/tournaments/demo-live/referees"],
  ["T12 · Fixtures", "/tournaments/demo-live?tab=Fixtures"],
  ["T13 · Group table", "/tournaments/demo-groups?tab=Table"],
  ["T14 · Champions & prize", "/tournaments/demo-done/champions"],
  ["T15 · Vote for awards", "/tournaments/demo-done/awards/vote"],
  ["T16 · Tournament awards", "/tournaments/demo-done/awards"],
];

// Dev builds only: jump to any tournament screen.
export default function Preview() {
  if (!__DEV__) return <Redirect href="/(tabs)/tournaments" />;
  return (
    <Screen title="Tournament screens">
      {SCREENS.map(([label, href]) => (
        <TouchableOpacity key={label} onPress={() => router.push(href)}>
          <Row>
            <T s={30} w="500">
              {label}
            </T>
          </Row>
        </TouchableOpacity>
      ))}
    </Screen>
  );
}
