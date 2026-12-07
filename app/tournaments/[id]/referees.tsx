import React, { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  Avatar,
  Banner,
  Field,
  Pill,
  Row,
  Screen,
  Sheet,
  Solid,
  T,
  Tag,
} from "@/components/tournaments/ui";
import { PitchReferee } from "@/components/typings/tournament";
import { demoReferees } from "@/constants/tournamentSample";
import { px, useTournamentColors } from "@/constants/tournamentTheme";
import { fWindowLong } from "@/utils/tournament";

type Person = NonNullable<PitchReferee["referee"]>;
const BACKUP = "backup";

// T11 · Assign referees
export default function Referees() {
  const c = useTournamentColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [slots, setSlots] = useState(demoReferees);
  const [backup, setBackup] = useState<Person | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const close = () => {
    setEditing(null);
    setName("");
    setPhone("");
  };
  const invite = () => {
    const person: Person = {
      name: name.trim(),
      detail: `Guest · ${phone.trim()}`,
      status: "INVITED",
    };
    if (editing === BACKUP) setBackup(person);
    else
      setSlots((all) =>
        all.map((s) => (s.pitchId === editing ? { ...s, referee: person } : s)),
      );
    close();
  };

  const card = (p: Person) => (
    <Row style={{ minHeight: px(140) }}>
      <Avatar name={p.name} size={84} />
      <View style={{ flex: 1, marginLeft: px(27) }}>
        <T s={30} w="600">
          {p.name}
        </T>
        <T s={24} c={c.sub} numberOfLines={1}>
          {p.detail}
        </T>
      </View>
      {p.status === "ACCEPTED" ? (
        <Pill tick text="Accepted" />
      ) : (
        <Tag text={p.status} />
      )}
    </Row>
  );

  return (
    <Screen title="Assign Referees">
      <View style={{ marginTop: px(34) }}>
        <Banner text="Every match needs a referee before kick-off. One referee can cover all matches on a pitch." />
      </View>
      {slots.map((s, i) => (
        <View key={s.pitchId} style={{ marginTop: px(44) }}>
          <T s={31} w="600">
            Pitch {i + 1} · {s.pitchName}
          </T>
          <T
            s={25}
            c={c.sub}
            style={{ marginTop: px(8), marginBottom: px(20) }}
          >
            {s.matches} matches · {fWindowLong(s.from, s.to)}
          </T>
          {s.referee && card(s.referee)}
          <T
            s={27}
            w="600"
            c={c.gDeep}
            accessibilityRole="button"
            onPress={() => setEditing(s.pitchId)}
          >
            {s.referee ? "Change referee" : "Add referee"}
          </T>
        </View>
      ))}

      {backup && (
        <View style={{ marginTop: px(44) }}>
          <T s={31} w="600" style={{ marginBottom: px(20) }}>
            Backup
          </T>
          {card(backup)}
        </View>
      )}
      {!backup && (
        <TouchableOpacity
          onPress={() => setEditing(BACKUP)}
          accessibilityRole="button"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: px(20),
            height: px(108),
            marginTop: px(40),
            borderWidth: px(3),
            borderStyle: "dashed",
            borderColor: c.sub + "90",
            borderRadius: px(20),
          }}
        >
          <Feather name="plus" size={px(40)} color={c.gDeep} />
          <T s={30} c={c.gDeep}>
            Add a backup referee
          </T>
        </TouchableOpacity>
      )}
      <Solid
        title="Save referees"
        onPress={() =>
          router.push({
            pathname: "/tournaments/[id]",
            params: {
              id: id === "demo-ready" ? "demo-live" : id,
              tab: "Fixtures",
            },
          })
        }
        style={{ marginTop: px(36) }}
      />

      <Sheet visible={!!editing} title="Invite a referee" onClose={close}>
        <View style={{ gap: px(24), marginTop: px(10) }}>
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
            placeholder="+234"
          />
          <Solid
            title="Send invite"
            disabled={!name.trim() || phone.trim().length < 10}
            onPress={invite}
          />
        </View>
      </Sheet>
    </Screen>
  );
}
