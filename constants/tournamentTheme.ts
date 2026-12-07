import { Dimensions, useColorScheme } from "react-native";

// The design board's phones are 900px wide. px() turns a board measurement
// into points for this phone, so spacing keeps the board's proportions.
const WIDTH = Math.min(Dimensions.get("window").width, 430);
export const px = (n: number) => Math.round((n * WIDTH * 2) / 900) / 2;

export const fonts = {
  "400": "Poppins_400Regular",
  "500": "Poppins_500Medium",
  "600": "Poppins_600SemiBold",
  "700": "Poppins_700Bold",
} as const;
export type Weight = keyof typeof fonts;

const light = {
  g: "#1EEC93",
  gDeep: "#0B9B5C",
  mint: "#F1FDF7",
  mintTag: "#D2F8E6",
  row: "#EBFBF3",
  rowLine: "#9FEFC8",
  ink: "#141414",
  onG: "#141414",
  sub: "#7A7F87",
  line: "#E7ECEA",
  bg: "#FFFFFF",
  card: "#FFFFFF",
  seg: "#EDF2F0",
  segOn: "#FFFFFF",
  chip: "#E4E6E8",
  block: "#141414",
  red: "#E5484D",
  amber: "#E9AE4B",
  amberBg: "#FFF6E8",
  redBg: "#FDECEC",
  banner: "#EDF7F0",
  bannerLine: "#43B75D",
};

export type TournamentColors = typeof light;

export const tournamentDark: TournamentColors = {
  g: "#1EEC93",
  gDeep: "#1EEC93",
  mint: "#07130D",
  mintTag: "#123A28",
  row: "#0D1F17",
  rowLine: "#1F6F4A",
  ink: "#F5F5F5",
  onG: "#141414",
  sub: "#9BA1A6",
  line: "#2A2E2C",
  bg: "#000000",
  card: "#151918",
  seg: "#161A18",
  segOn: "#2A302D",
  chip: "#22282A",
  block: "#1C2421",
  red: "#FF6B6F",
  amber: "#B58328",
  amberBg: "#2A2210",
  redBg: "#2B1212",
  banner: "#0D1F17",
  bannerLine: "#2E8B4A",
};

export const useTournamentColors = (): TournamentColors =>
  useColorScheme() === "dark" ? tournamentDark : light;
