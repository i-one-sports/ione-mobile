import { TournamentStatus, TournamentTeamStatus } from "./tournament";

// Teams that live on across tournaments (backend src/clubs, the /teams API).
// Each time a team enters a tournament, that tournament gets a team entry
// (see the /tournaments/:id/entries types in tournament.ts).

export interface TeamPlayer {
  _id: string;
  firstName?: string;
  lastName?: string;
  nickname?: string;
  avatar?: string;
  /** From the player's profile: GK, DF, MF, FW. */
  position?: string;
  isCaptain: boolean;
}

/** A tournament the team is entered in right now. */
export interface TeamTournament {
  tournamentId: string;
  name: string;
  status: TournamentStatus;
  /** The team entry's id under /tournaments/:id/entries. */
  entryId: string;
  entryStatus: TournamentTeamStatus;
}

/** GET /teams/mine, GET /teams/:teamId and most team actions. */
export interface Team {
  _id: string;
  name: string;
  logo: string;
  /** Hex, e.g. "#1E88E5". */
  colour: string;
  city: string;
  description?: string;
  captainId: string;
  isCaptain: boolean;
  isPlayer: boolean;
  playerCount: number;
  maxPlayers: number;
  players: TeamPlayer[];
  /** Only for the team's players. */
  inviteCode?: string;
  /** Active entries only: finished tournaments drop off. */
  tournaments: TeamTournament[];
}

/** GET /teams/invite/:code. Guest-readable; captain/alreadyIn when signed in. */
export interface TeamInvite {
  _id: string;
  name: string;
  logo: string;
  colour: string;
  city: string;
  playerCount: number;
  full: boolean;
  captain?: {
    firstName?: string;
    lastName?: string;
    nickname?: string;
    avatar?: string;
  };
  alreadyIn?: boolean;
}

/** POST /teams, PATCH /teams/:teamId. Only name and city are required. */
export interface TeamForm {
  name: string;
  city: string;
  colour?: string;
  logo?: string;
  description?: string;
}

/** A player asking their captain to enter the team in a tournament. */
export interface EntryRequest {
  _id: string;
  tournamentId: string;
  tournamentName: string;
  teamId: string;
  teamName: string;
  /** Everyone who asked; one open request per team per tournament. */
  askedBy: {
    _id: string;
    firstName?: string;
    lastName?: string;
    nickname?: string;
    avatar?: string;
  }[];
  /** The first asker's note. */
  note: string;
  /** DONE: the captain entered the team. */
  status: "OPEN" | "DONE" | "DECLINED";
  createdAt: string;
}
