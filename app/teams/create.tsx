import React, { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  Field,
  Label,
  Note,
  Pent,
  Screen,
  SelectField,
  Solid,
} from "@/components/tournaments/ui";
import { createTeam, updateTeam } from "@/api/teamsThunk";
import { TOURNAMENT_CITIES } from "@/components/typings/tournament";
import { useAppDispatch, useAppSelector } from "@/redux/store";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { showError } from "@/utils/tournament";
import { TEAM_COLOURS } from "@/utils/team";

// TM02 · Create a team (made once, used for every tournament).
// With ?teamId= it edits that team instead (captain, from TM03's menu).
export default function CreateTeam() {
  const c = useTournamentColors();
  const dispatch = useAppDispatch();
  // tournamentId: came from a tournament's "Create one"; go on to enter it.
  const { teamId, tournamentId } = useLocalSearchParams<{
    teamId?: string;
    tournamentId?: string;
  }>();
  const editing = useAppSelector((s) =>
    teamId ? s.teams.byId[teamId] : undefined,
  );
  const { loadingAction } = useAppSelector((s) => s.teams);

  const [name, setName] = useState(editing?.name ?? "");
  const [colour, setColour] = useState<string>(
    editing?.colour || TEAM_COLOURS[0],
  );
  const [city, setCity] = useState(editing?.city ?? "Lagos");
  const [about, setAbout] = useState(editing?.description ?? "");

  const tooShort = name.trim().length < 2;
  const form = {
    name: name.trim(),
    city,
    colour,
    description: about.trim(),
  };

  const save = () =>
    (editing
      ? dispatch(updateTeam({ teamId: editing._id, form }))
      : dispatch(createTeam(form))
    )
      .unwrap()
      .then((team) =>
        editing
          ? router.back()
          : tournamentId
            ? // Back to entering the tournament with it.
              router.replace({
                pathname: "/tournaments/[id]/enter",
                params: { id: tournamentId, teamId: team._id },
              })
            : // Straight to the team page to invite players.
              router.replace({
                pathname: "/teams/[teamId]",
                params: { teamId: team._id },
              }),
      )
      .catch((e) =>
        showError(e, editing ? "Couldn't save" : "Couldn't create the team"),
      );

  return (
    <Screen title={editing ? "Edit Team" : "Create a Team"}>
      <View style={{ alignItems: "center", marginVertical: px(30) }}>
        <Pent name={name.trim() || "?"} color={colour} size={130} />
      </View>

      <Field
        label="Team name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Lekki Lions"
        maxLength={40}
      />

      <View style={{ marginTop: px(30) }}>
        <Label>Badge colour</Label>
        <View style={{ flexDirection: "row", gap: px(24) }}>
          {TEAM_COLOURS.map((hex) => {
            const on = hex === colour;
            return (
              <TouchableOpacity
                key={hex}
                onPress={() => setColour(hex)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`Colour ${hex}`}
                style={{
                  width: px(68),
                  height: px(68),
                  borderRadius: px(34),
                  backgroundColor: hex,
                  borderWidth: on ? px(5) : px(2),
                  borderColor: on ? c.ink : c.line,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {on && (
                  <Feather
                    name="check"
                    size={px(32)}
                    color={hex === "#111111" ? "#fff" : "#000"}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={{ marginTop: px(30) }}>
        <SelectField
          label="City"
          value={city}
          caret
          options={TOURNAMENT_CITIES.map((x) => ({ label: x, value: x }))}
          onChange={setCity}
        />
      </View>

      <View style={{ marginTop: px(30) }}>
        <Field
          label="About the team (optional)"
          value={about}
          onChangeText={setAbout}
          placeholder="e.g. Sunday 5-a-side crew from Lekki Phase 1"
          maxLength={280}
        />
      </View>

      <Solid
        title={editing ? "Save" : "Create team"}
        disabled={tooShort || loadingAction}
        onPress={save}
        style={{ marginTop: px(44) }}
      />
      {!editing && (
        <Note top={16}>
          {tournamentId
            ? "You'll be captain. Next, pick the squad and enter."
            : "You'll be captain. Next, invite your players."}
        </Note>
      )}
    </Screen>
  );
}
