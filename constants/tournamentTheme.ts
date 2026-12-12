import { useColorScheme } from "react-native";

// The tournament screens were drawn on a 900px design board. px() turns a
// board measurement into a fixed point size (the same on every phone), so
// the screens line up with the rest of the app's fixed sizes: body text
// 13–14, secondary 11–12, headings 17–22.
export const px = (n: number) => Math.round(n * 0.47 * 2) / 2;

/** The app uses the system font; weights only. */
export type Weight = "400" | "500" | "600" | "700";

// The app's palette (session, wallet and payment screens): accent #00FF94
// (#00cc77 for green text on white), cards #F9FAFB / #111 with #F0F0F0 /
// #222 borders, muted text #999 / #666, mint panels #EDFFF8 / #0D1F17.
const light = {
  g: "#00FF94",
  gDeep: "#00cc77",
  mint: "#EDFFF8",
  mintTag: "#D4FFF0",
  row: "#F9FAFB",
  rowLine: "#F0F0F0",
  ink: "#111111",
  onG: "#000000",
  sub: "#999999",
  line: "#F0F0F0",
  bg: "#FFFFFF",
  card: "#FFFFFF",
  seg: "#F0F0F0",
  segOn: "#FFFFFF",
  chip: "#F0F0F0",
  block: "#111111",
  red: "#FF3B30",
  amber: "#F59E0B",
  amberBg: "#FFF7E6",
  redBg: "#FDECEC",
  // Badge text on tinted backgrounds (darker than the icon/accent colours).
  neutralTag: "#EFF1F3",
  neutralText: "#5B6470",
  amberText: "#B45309",
  redText: "#D92D20",
  banner: "#EDFFF8",
  bannerLine: "#00FF94",
};

export type TournamentColors = typeof light;

export const tournamentDark: TournamentColors = {
  g: "#00FF94",
  gDeep: "#00FF94",
  mint: "#0D1F17",
  mintTag: "#0D3B26",
  row: "#111111",
  rowLine: "#222222",
  ink: "#FFFFFF",
  onG: "#000000",
  sub: "#666666",
  line: "#222222",
  bg: "#000000",
  card: "#111111",
  seg: "#111111",
  segOn: "#222222",
  chip: "#222222",
  block: "#111111",
  red: "#FF453A",
  amber: "#F59E0B",
  amberBg: "#2A2210",
  redBg: "#2B1212",
  neutralTag: "#222222",
  neutralText: "#A0A7B0",
  amberText: "#F5B14C",
  redText: "#FF6B61",
  banner: "#0D1F17",
  bannerLine: "#00FF94",
};

export const useTournamentColors = (): TournamentColors =>
  useColorScheme() === "dark" ? tournamentDark : light;
