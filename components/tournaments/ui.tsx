import React, { ReactNode, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  TextInput,
  TextInputProps,
  TextProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path, Polygon, Text as SvgText } from "react-native-svg";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import CustomDatePicker from "@/components/modals/CustomDatePicker";
import {
  fonts,
  px,
  useTournamentColors,
  Weight,
} from "@/constants/tournamentTheme";
import { initials } from "@/utils/tournament";

// Sizes in this file and the tournament screens are design-board pixels.

// ── Text ──
interface TProps extends TextProps {
  s?: number;
  w?: Weight;
  c?: string;
}
export function T({ s = 28, w = "400", c, style, ...rest }: TProps) {
  const { ink } = useTournamentColors();
  const color = c ?? ink;
  return (
    <ThemedText
      lightColor={color}
      darkColor={color}
      style={[
        { fontFamily: fonts[w], fontSize: px(s), lineHeight: px(s * 1.4) },
        style,
      ]}
      {...rest}
    />
  );
}

// ── Icons ──
export const TrophyIcon = ({
  size = 32,
  color,
}: {
  size?: number;
  color: string;
}) => (
  <Svg width={px(size)} height={px(size)} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7 3h10v7a5 5 0 0 1-10 0V3ZM7 5H3.5v2A3.5 3.5 0 0 0 7 10.5M17 5h3.5v2a3.5 3.5 0 0 1-3.5 3.5M12 15v3M9 22v-4h6v4M8 22h8"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const BookmarkBox = ({ color }: { color: string }) => (
  <Svg width={px(44)} height={px(48)} viewBox="0 0 22 24" fill="none">
    <Path
      d="M4.5 2.5h13a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 3 20V4a1.5 1.5 0 0 1 1.5-1.5ZM7.5 3v7L11 7.5l3.5 2.5V3"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </Svg>
);

// ── Screen frame ──
interface ScreenProps {
  children: ReactNode;
  title?: string;
  /** Grey centred lines under the title. */
  lines?: string[];
  bookmark?: boolean;
  banner?: ReactNode;
  background?: string;
  onBack?: () => void;
}
export function Screen({
  children,
  title,
  lines,
  bookmark,
  banner,
  background,
  onBack,
}: ScreenProps) {
  const c = useTournamentColors();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: background ?? c.bg }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: top + px(10),
          paddingHorizontal: px(48),
          paddingBottom: bottom + px(60),
        }}
      >
        {banner && (
          <View style={{ marginHorizontal: px(-6), marginBottom: px(34) }}>
            {banner}
          </View>
        )}
        {!!title && (
          <View style={{ marginTop: banner ? 0 : px(10) }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <TouchableOpacity
                onPress={onBack ?? goBack}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Back"
                style={{ width: px(70) }}
              >
                <BackArrow color={c.ink} />
              </TouchableOpacity>
              <T
                s={42}
                w="700"
                numberOfLines={1}
                style={{ flex: 1, textAlign: "center" }}
              >
                {title}
              </T>
              <View style={{ width: px(70), alignItems: "flex-end" }}>
                {bookmark && <BookmarkBox color={c.ink} />}
              </View>
            </View>
            {lines?.map((line) => (
              <T key={line} s={26} c={c.sub} style={{ textAlign: "center" }}>
                {line}
              </T>
            ))}
          </View>
        )}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const BackArrow = ({ color }: { color: string }) => (
  <Svg width={px(54)} height={px(54)} viewBox="0 0 54 54" fill="none">
    <Path
      d="M44 27H10M24 12 9 27l15 15"
      stroke={color}
      strokeWidth={4.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const goBack = () =>
  router.canGoBack() ? router.back() : router.replace("/(tabs)/tournaments");

// ── Buttons ──
interface ButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: ReactNode;
  color?: string;
  style?: StyleProp<ViewStyle>;
}
export function Solid({ title, onPress, disabled, style }: ButtonProps) {
  const c = useTournamentColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={[
        {
          height: px(120),
          borderRadius: px(18),
          backgroundColor: c.g,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      <T s={36} w="700" c={c.onG} numberOfLines={1} adjustsFontSizeToFit>
        {title}
      </T>
    </TouchableOpacity>
  );
}
export function Outline({ title, onPress, icon, color, style }: ButtonProps) {
  const c = useTournamentColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      style={[
        {
          height: px(120),
          borderRadius: px(18),
          borderWidth: px(3),
          borderColor: color ?? c.gDeep,
          flexDirection: "row",
          gap: px(22),
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      {icon}
      <T s={36} w="500" c={color ?? c.gDeep} numberOfLines={1}>
        {title}
      </T>
    </TouchableOpacity>
  );
}
export const ButtonPair = ({
  left,
  right,
  top = 42,
}: {
  left: ReactNode;
  right: ReactNode;
  top?: number;
}) => (
  <View style={{ flexDirection: "row", gap: px(30), marginTop: px(top) }}>
    <View style={{ flex: 1 }}>{left}</View>
    <View style={{ flex: 1 }}>{right}</View>
  </View>
);

// ── Small pieces ──
/** Squared label: KNOCKOUT, REGISTERED… */
export function Tag({ text, dark }: { text: string; dark?: boolean }) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        backgroundColor: dark ? c.block : c.mintTag,
        borderRadius: px(12),
        paddingHorizontal: px(18),
        paddingVertical: px(8),
      }}
    >
      <T
        s={22}
        w="700"
        c={dark ? c.g : c.gDeep}
        style={{ letterSpacing: px(1) }}
      >
        {text}
      </T>
    </View>
  );
}
/** Rounded pill: Paid, ✓ Accepted… */
export function Pill({ text, tick }: { text: string; tick?: boolean }) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: px(14),
        backgroundColor: c.mintTag,
        borderRadius: 99,
        paddingHorizontal: px(24),
        paddingVertical: px(8),
      }}
    >
      {tick && <Feather name="check" size={px(36)} color={c.gDeep} />}
      <T s={26} w="600" c={c.gDeep}>
        {text}
      </T>
    </View>
  );
}
/** Pentagon team badge. */
export const Pent = ({ name, size = 66 }: { name: string; size?: number }) => {
  const { g } = useTournamentColors();
  return (
    <Svg width={px(size)} height={px(size)} viewBox="0 0 100 100">
      <Polygon points="50,1 99,37 80,97 20,97 1,37" fill={g} />
      <SvgText
        x="50"
        y="65"
        fontSize="30"
        fontFamily={fonts["700"]}
        fill="#141414"
        textAnchor="middle"
      >
        {initials(name)}
      </SvgText>
    </Svg>
  );
};
export function Avatar({ name, size = 66 }: { name: string; size?: number }) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        width: px(size),
        height: px(size),
        borderRadius: px(size / 2),
        backgroundColor: c.block,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <T s={size * 0.35} w="600" c="#fff">
        {initials(name)}
      </T>
    </View>
  );
}
/** Mint row with a green underline. */
export function Row({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTournamentColors();
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: c.row,
          borderBottomWidth: px(3),
          borderBottomColor: c.rowLine,
          paddingHorizontal: px(30),
          minHeight: px(116),
          marginBottom: px(16),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export const Section = ({
  title,
  top = 48,
}: {
  title: string;
  top?: number;
}) => (
  <T s={31} w="600" style={{ marginTop: px(top), marginBottom: px(20) }}>
    {title}
  </T>
);
export function Note({
  children,
  top = 14,
}: {
  children: ReactNode;
  top?: number;
}) {
  const { sub } = useTournamentColors();
  return (
    <T s={24} c={sub} style={{ marginTop: px(top), lineHeight: px(36) }}>
      {children}
    </T>
  );
}
/** Label left, bold value right. */
export function KV({
  label,
  value,
  strong,
  color,
}: {
  label: string;
  value: string;
  strong?: boolean;
  color?: string;
}) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        gap: px(16),
        paddingVertical: px(15),
      }}
    >
      <T
        s={29}
        w={strong ? "600" : "400"}
        c={strong ? c.ink : c.sub}
        style={{ flexShrink: 1 }}
      >
        {label}
      </T>
      <T s={29} w="600" c={color}>
        {value}
      </T>
    </View>
  );
}
export const Line = ({ m = 12 }: { m?: number }) => {
  const { line } = useTournamentColors();
  return (
    <View
      style={{ height: px(3), backgroundColor: line, marginVertical: px(m) }}
    />
  );
};
/** Outlined banner at the top of a screen. */
export function Banner({
  title,
  text,
  amber,
  right,
}: {
  title?: string;
  text?: string;
  amber?: boolean;
  right?: ReactNode;
}) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        borderWidth: px(3),
        borderRadius: px(28),
        borderColor: amber ? c.amber : c.bannerLine,
        backgroundColor: amber ? c.amberBg : c.banner,
        paddingHorizontal: px(30),
        paddingVertical: px(22),
      }}
    >
      <View style={{ flex: 1, gap: px(6) }}>
        {title && (
          <T s={32} w="600">
            {title}
          </T>
        )}
        {text && (
          <T
            s={26}
            c={title ? c.sub : c.ink}
            numberOfLines={title ? 1 : undefined}
            adjustsFontSizeToFit={!!title}
            minimumFontScale={0.85}
          >
            {text}
          </T>
        )}
      </View>
      {right}
    </View>
  );
}
export function Radio({ on, size = 52 }: { on: boolean; size?: number }) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        width: px(size),
        height: px(size),
        borderRadius: px(size / 2),
        borderWidth: px(3),
        borderColor: on ? c.gDeep : c.sub + "80",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {on && (
        <View
          style={{
            width: px(size * 0.42),
            height: px(size * 0.42),
            borderRadius: px(size),
            backgroundColor: c.gDeep,
          }}
        />
      )}
    </View>
  );
}

// ── Navigation within a screen ──
export function Steps({ n }: { n: 1 | 2 | 3 }) {
  const c = useTournamentColors();
  return (
    <View style={{ flexDirection: "row", gap: px(15), marginTop: px(28) }}>
      {["1. Basics", "2. Pitches", "3. Entry & prizes"].map((label, i) => (
        <View key={label} style={{ flex: 1, gap: px(8) }}>
          <View
            style={{
              height: px(12),
              borderRadius: px(6),
              backgroundColor: i < n ? c.g : c.line,
            }}
          />
          <T
            s={22}
            w={i + 1 === n ? "600" : "400"}
            c={i + 1 === n ? c.ink : c.sub}
          >
            {label}
          </T>
        </View>
      ))}
    </View>
  );
}
export function Segmented<V extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: V }[];
  value: V;
  onChange: (v: V) => void;
}) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: c.seg,
        borderRadius: px(22),
        padding: px(9),
        height: px(93),
      }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <TouchableOpacity
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[
              {
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: px(16),
              },
              on && {
                backgroundColor: c.segOn,
                shadowColor: "#000",
                shadowOpacity: 0.1,
                shadowRadius: 2,
                shadowOffset: { width: 0, height: 1 },
                elevation: 1,
              },
            ]}
          >
            <T s={27} w="600" c={on ? c.ink : c.sub}>
              {o.label}
            </T>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
export function Tabs<V extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: V[];
  value: V;
  onChange: (v: V) => void;
}) {
  const c = useTournamentColors();
  return (
    <View
      style={{
        flexDirection: "row",
        gap: px(48),
        marginTop: px(30),
        marginHorizontal: px(-48),
        paddingHorizontal: px(48),
        borderBottomWidth: px(3),
        borderBottomColor: c.line,
      }}
    >
      {tabs.map((tab) => {
        const on = tab === value;
        return (
          <TouchableOpacity
            key={tab}
            onPress={() => onChange(tab)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{
              paddingBottom: px(20),
              marginBottom: px(-3),
              borderBottomWidth: px(6),
              borderBottomColor: on ? c.g : "transparent",
            }}
          >
            <T s={32} w={on ? "600" : "400"} c={on ? c.ink : c.sub}>
              {tab}
            </T>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ── Form fields ──
export const Label = ({ children }: { children: ReactNode }) => {
  const { sub } = useTournamentColors();
  return (
    <T s={26} w="500" c={sub} style={{ marginBottom: px(10) }}>
      {children}
    </T>
  );
};
const useBox = (): ViewStyle => {
  const c = useTournamentColors();
  return {
    height: px(98),
    borderWidth: px(3),
    borderColor: c.line,
    borderRadius: px(20),
    backgroundColor: c.card,
    paddingHorizontal: px(28),
    flexDirection: "row",
    alignItems: "center",
  };
};
export function Field({
  label,
  prefix,
  ...input
}: TextInputProps & { label?: string; prefix?: string }) {
  const c = useTournamentColors();
  const box = useBox();
  return (
    <View>
      {label && <Label>{label}</Label>}
      <View style={box}>
        {prefix && <T s={30}>{prefix}</T>}
        <TextInput
          accessibilityLabel={label ?? input.placeholder}
          placeholderTextColor={c.sub + "90"}
          {...input}
          style={{
            flex: 1,
            height: "100%",
            padding: 0,
            color: c.ink,
            fontFamily: fonts["400"],
            fontSize: px(30),
          }}
        />
      </View>
    </View>
  );
}
export function PressField({
  label,
  value,
  icon,
  onPress,
}: {
  label?: string;
  value: string;
  icon?: "caret" | "calendar";
  onPress: () => void;
}) {
  const c = useTournamentColors();
  const box = useBox();
  return (
    <View>
      {label && <Label>{label}</Label>}
      <TouchableOpacity
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? ""} ${value}`}
        style={box}
      >
        <T s={30} numberOfLines={1} style={{ flex: 1 }}>
          {value}
        </T>
        {icon === "caret" && (
          <T s={20} c={c.sub}>
            ▼
          </T>
        )}
        {icon === "calendar" && (
          <Feather name="calendar" size={px(34)} color={c.sub} />
        )}
      </TouchableOpacity>
    </View>
  );
}

export interface Option {
  label: string;
  value: string;
}
/** Bottom sheet of choices. */
export function OptionSheet({
  visible,
  title,
  options,
  value,
  onPick,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: Option[];
  value?: string;
  onPick: (value: string) => void;
  onClose: () => void;
}) {
  const c = useTournamentColors();
  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      <ScrollView style={{ maxHeight: px(900) }}>
        {options.map((o) => (
          <TouchableOpacity
            key={o.value}
            onPress={() => {
              onPick(o.value);
              onClose();
            }}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingVertical: px(26),
              borderBottomWidth: px(2),
              borderBottomColor: c.line,
            }}
          >
            <T s={30} w={o.value === value ? "600" : "400"}>
              {o.label}
            </T>
            {o.value === value && (
              <Feather name="check" size={px(38)} color={c.gDeep} />
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </Sheet>
  );
}
export function Sheet({
  visible,
  title,
  children,
  onClose,
}: {
  visible: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const c = useTournamentColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <Pressable
          onPress={onClose}
          accessibilityLabel="Close"
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.42)" }}
        />
        <View
          style={{
            backgroundColor: c.card,
            paddingHorizontal: px(48),
            paddingTop: px(40),
            paddingBottom: bottom + px(30),
          }}
        >
          <T s={36} w="700" style={{ marginBottom: px(16) }}>
            {title}
          </T>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
/** A field that opens a sheet of choices. */
export function SelectField({
  label,
  value,
  options,
  caret,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  caret?: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PressField
        label={label}
        value={options.find((o) => o.value === value)?.label ?? value}
        icon={caret ? "caret" : undefined}
        onPress={() => setOpen(true)}
      />
      <OptionSheet
        visible={open}
        title={label}
        options={options}
        value={value}
        onPick={onChange}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
/** A field that opens the calendar, keeping the time of day. */
export function DateField({
  label,
  value,
  text,
  icon,
  onChange,
}: {
  label: string;
  value: Date;
  text: string;
  icon?: boolean;
  onChange: (date: Date) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PressField
        label={label}
        value={text}
        icon={icon ? "calendar" : undefined}
        onPress={() => setOpen(true)}
      />
      <CustomDatePicker
        date={value}
        isVisible={open}
        onClose={() => setOpen(false)}
        onChange={(d) => {
          const next = new Date(d);
          next.setHours(value.getHours(), value.getMinutes(), 0, 0);
          onChange(next);
          setOpen(false);
        }}
      />
    </>
  );
}
