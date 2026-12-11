import { Linking, Share } from "react-native";
import { Team } from "@/components/typings/team";

/** Badge colours offered on Create a team (TM02). */
export const TEAM_COLOURS = [
  "#00FF94",
  "#111111",
  "#1E88E5",
  "#E53935",
  "#FB8C00",
] as const;

const LINK_DOMAIN = "https://link.i-one-sports.com";

/** Opens the app on TM04 (app/teams/join/[code].tsx). */
export const teamInviteLink = (code: string) =>
  `${LINK_DOMAIN}/teams/join/${code}`;

/** Opens the app on the tournament page. */
export const tournamentLink = (id: string) =>
  `${LINK_DOMAIN}/tournaments/${id}`;

const POSITIONS: Record<string, string> = {
  GK: "Goalkeeper",
  DF: "Defender",
  MF: "Midfielder",
  FW: "Forward",
};
export const positionName = (p?: string) =>
  (p && POSITIONS[p.toUpperCase()]) || p || "Player";

/** "Captain · 9 players" */
export const teamRole = (t: Team) =>
  `${t.isCaptain ? "Captain" : "Player"} · ${t.playerCount} ${t.playerCount === 1 ? "player" : "players"}`;

/** "Playing now: Island Christmas Cup", "In 2 tournaments", or null. */
export const playingNow = (t: Team) =>
  t.tournaments.length === 0
    ? null
    : t.tournaments.length === 1
      ? `Playing now: ${t.tournaments[0].name}`
      : `In ${t.tournaments.length} tournaments`;

export const teamInviteMessage = (t: Pick<Team, "name">, code: string) =>
  `Join ${t.name} on i-One. We'll use the team for every tournament.\n${teamInviteLink(code)}`;

/** WhatsApp straight away; the share sheet if it isn't installed. */
export async function shareOnWhatsApp(message: string) {
  try {
    await Linking.openURL(
      `whatsapp://send?text=${encodeURIComponent(message)}`,
    );
  } catch {
    await shareText(message);
  }
}

/** The phone's share sheet (it has Copy too). */
export const shareText = (message: string) =>
  Share.share({ message }).catch(() => {});
