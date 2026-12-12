import React, { ReactNode, useState } from "react";
import {
  Keyboard,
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
import { Feather, Ionicons } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import CustomDatePicker from "@/components/modals/CustomDatePicker";
import { px, useTournamentColors, Weight } from "@/constants/tournamentTheme";
import { initials } from "@/utils/tournament";

// Sizes passed to px() are design-board pixels; px() makes them fixed
// point sizes that match the rest of the app.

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
        { fontWeight: w, fontSize: px(s), lineHeight: px(s * 1.4) },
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

// ── Screen frame ──
// The app's screen header: back arrow + bold 17 title, left-aligned, with a
// hairline under it; the content scrolls below.
interface ScreenProps {
  children: ReactNode;
  title?: string;
  /** Grey lines under the header (tournament name, status…). */
  lines?: string[];
  /** Kept for the design's call sites; the app has no bookmark. */
  bookmark?: boolean;
  banner?: ReactNode;
  background?: string;
  onBack?: () => void;
  /** At the right of the header, e.g. a ⋯ menu. */
  right?: ReactNode;
  /** Stays under the header while the content scrolls (e.g. the step bar). */
  top?: ReactNode;
  /** Stays at the bottom while the content scrolls (e.g. Back / Next). */
  footer?: ReactNode;
}
export function Screen({
  children,
  title,
  lines,
  banner,
  background,
  onBack,
  right,
  top: pinned,
  footer,
}: ScreenProps) {
  const c = useTournamentColors();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{
        flex: 1,
        backgroundColor: background ?? c.bg,
        paddingTop: top,
      }}
    >
      {!!title && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 20,
            paddingVertical: 14,
            gap: 12,
            borderBottomWidth: 1,
            borderBottomColor: c.line,
          }}
        >
          <TouchableOpacity
            onPress={onBack ?? goBack}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={{ padding: 4 }}
          >
            <Ionicons name="arrow-back" size={22} color={c.ink} />
          </TouchableOpacity>
          <ThemedText
            numberOfLines={1}
            lightColor={c.ink}
            darkColor={c.ink}
            style={{ flex: 1, fontSize: 17, fontWeight: "700" }}
          >
            {title}
          </ThemedText>
          {right}
        </View>
      )}
      {!!pinned && (
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: 6,
            backgroundColor: background ?? c.bg,
          }}
        >
          {pinned}
        </View>
      )}
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: pinned ? 8 : 16,
          paddingHorizontal: 20,
          paddingBottom: footer ? 24 : bottom + 40,
        }}
      >
        {!!lines?.filter(Boolean).length && (
          <View style={{ marginBottom: 12 }}>
            {lines.filter(Boolean).map((line) => (
              <T key={line} s={28} c={c.sub}>
                {line}
              </T>
            ))}
          </View>
        )}
        {banner && <View style={{ marginBottom: 16 }}>{banner}</View>}
        {children}
      </ScrollView>
      {!!footer && (
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: bottom + 12,
            borderTopWidth: 1,
            borderTopColor: c.line,
            backgroundColor: background ?? c.bg,
          }}
        >
          {footer}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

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
        // The app's CustomButton (primary).
        {
          minHeight: 50,
          paddingVertical: 14,
          paddingHorizontal: 16,
          borderRadius: 6,
          backgroundColor: c.g,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      <ThemedText
        lightColor="#fff"
        darkColor="#fff"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontSize: 16, lineHeight: 22 }}
      >
        {title}
      </ThemedText>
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
          minHeight: 50,
          paddingVertical: 13,
          paddingHorizontal: 16,
          borderRadius: 6,
          borderWidth: 1.5,
          borderColor: color ?? c.gDeep,
          flexDirection: "row",
          gap: 8,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      {icon}
      <ThemedText
        lightColor={color ?? c.gDeep}
        darkColor={color ?? c.gDeep}
        numberOfLines={1}
        style={{ fontSize: 16, lineHeight: 22 }}
      >
        {title}
      </ThemedText>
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
export type TagTone = "mint" | "neutral" | "amber" | "red";
/**
 * Squared label: KNOCKOUT, REGISTERED… `tone` picks a soft tinted look (mint is
 * the default). `dark` is the older black badge, kept for screens that use it.
 * `dot` adds a small status dot, for live items.
 */
export function Tag({
  text,
  dark,
  tone,
  dot,
}: {
  text: string;
  dark?: boolean;
  tone?: TagTone;
  dot?: boolean;
}) {
  const c = useTournamentColors();
  const tones: Record<TagTone, { bg: string; fg: string }> = {
    mint: { bg: c.mintTag, fg: c.gDeep },
    neutral: { bg: c.neutralTag, fg: c.neutralText },
    amber: { bg: c.amberBg, fg: c.amberText },
    red: { bg: c.redBg, fg: c.redText },
  };
  const look = tone
    ? tones[tone]
    : dark
      ? { bg: c.block, fg: c.g }
      : tones.mint;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: px(10),
        backgroundColor: look.bg,
        borderRadius: px(12),
        paddingHorizontal: px(18),
        paddingVertical: px(8),
      }}
    >
      {dot && (
        <View
          style={{
            width: px(12),
            height: px(12),
            borderRadius: px(6),
            backgroundColor: look.fg,
          }}
        />
      )}
      <T s={22} w="700" c={look.fg} style={{ letterSpacing: px(1) }}>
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
export const Pent = ({
  name,
  size = 66,
  color,
}: {
  name: string;
  size?: number;
  /** The team's badge colour; the app green when unset. */
  color?: string;
}) => {
  const { g } = useTournamentColors();
  const fill = color || g;
  return (
    <Svg width={px(size)} height={px(size)} viewBox="0 0 100 100">
      <Polygon points="50,1 99,37 80,97 20,97 1,37" fill={fill} />
      <SvgText
        x="50"
        y="65"
        fontSize="30"
        fontWeight="700"
        fill={isDark(fill) ? "#fff" : "#000"}
        textAnchor="middle"
      >
        {initials(name)}
      </SvgText>
    </Svg>
  );
};
/** "#111111" → true: white text reads better on it. */
const isDark = (hex: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const lum =
    0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum < 140;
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
  suffix,
  ...input
}: TextInputProps & { label?: string; prefix?: string; suffix?: string }) {
  const c = useTournamentColors();
  const box = useBox();
  return (
    <View>
      {label && <Label>{label}</Label>}
      <View style={box}>
        {prefix && (
          <T s={30} style={{ marginRight: px(14) }}>
            {prefix}
          </T>
        )}
        <TextInput
          accessibilityLabel={label ?? input.placeholder}
          placeholderTextColor={c.sub + "90"}
          {...input}
          style={{
            flex: 1,
            height: "100%",
            padding: 0,
            color: c.ink,
            fontSize: px(30),
          }}
        />
        {suffix && (
          <T s={28} c={c.sub} style={{ marginLeft: px(14) }}>
            {suffix}
          </T>
        )}
      </View>
    </View>
  );
}
/** Size of the chevron on every dropdown field. */
const SELECT_CHEVRON_SIZE = 12;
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
          // The one dropdown chevron: every select in the tournament screens
          // goes through SelectField / PressField, so change it here only.
          <Ionicons
            name="chevron-down"
            size={SELECT_CHEVRON_SIZE}
            color={c.sub}
          />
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
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PressField
        label={label}
        value={options.find((o) => o.value === value)?.label ?? value}
        icon="caret"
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
/**
 * One field you can type in or pick from. Tapping it opens a bottom sheet with
 * a box to type in and the choices under it, narrowing as you type. Anything
 * typed that isn't on the list can be used as it is.
 */
export function ComboField({
  label,
  value,
  options,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  const c = useTournamentColors();
  const box = useBox();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const needle = draft.trim().toLowerCase();
  const shown = options.filter(
    (o) => !needle || o.toLowerCase().includes(needle),
  );
  const exact = options.some((o) => o.toLowerCase() === needle);
  const close = () => {
    Keyboard.dismiss();
    setOpen(false);
  };
  const pick = (v: string) => {
    onChange(v.trim());
    close();
  };
  const row = {
    flexDirection: "row",
    alignItems: "center",
    gap: px(20),
    paddingVertical: px(26),
    borderBottomWidth: px(2),
    borderBottomColor: c.line,
  } as const;
  return (
    <View>
      {label && <Label>{label}</Label>}
      <TouchableOpacity
        onPress={() => {
          // A city typed before comes back in the box; a listed one starts fresh.
          setDraft(options.includes(value) ? "" : value);
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${value}`}
        style={box}
      >
        <T
          s={30}
          numberOfLines={1}
          c={value ? undefined : c.sub + "90"}
          style={{ flex: 1 }}
        >
          {value || placeholder}
        </T>
        <Ionicons
          name="chevron-down"
          size={SELECT_CHEVRON_SIZE}
          color={c.sub}
        />
      </TouchableOpacity>
      <Sheet visible={open} title={label} onClose={close}>
        <View style={box}>
          <Feather name="search" size={px(34)} color={c.sub} />
          <TextInput
            accessibilityLabel={`Type a ${label.toLowerCase()}`}
            placeholder={placeholder ?? "Type to search or add"}
            placeholderTextColor={c.sub + "90"}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => !!draft.trim() && pick(draft)}
            style={{
              flex: 1,
              height: "100%",
              marginLeft: px(16),
              padding: 0,
              color: c.ink,
              fontSize: px(30),
            }}
          />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: px(760), marginTop: px(12) }}
        >
          {!!needle && !exact && (
            <TouchableOpacity
              onPress={() => pick(draft)}
              accessibilityRole="button"
              style={row}
            >
              <Feather name="plus-circle" size={px(36)} color={c.gDeep} />
              <T
                s={29}
                w="600"
                c={c.gDeep}
                style={{ flex: 1 }}
                numberOfLines={1}
              >
                {`Use “${draft.trim()}”`}
              </T>
            </TouchableOpacity>
          )}
          {shown.map((o) => {
            const on = o === value;
            return (
              <TouchableOpacity
                key={o}
                onPress={() => pick(o)}
                accessibilityRole="button"
                style={row}
              >
                <T s={30} w={on ? "700" : "400"} style={{ flex: 1 }}>
                  {o}
                </T>
                {on && <Feather name="check" size={px(36)} color={c.gDeep} />}
              </TouchableOpacity>
            );
          })}
          {!shown.length && !needle && (
            <T s={26} c={c.sub} style={{ paddingVertical: px(26) }}>
              No choices yet. Type one above.
            </T>
          )}
        </ScrollView>
      </Sheet>
    </View>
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
