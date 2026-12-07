// Sample content for the tournament screens, matching the design board.
// UI only: replace with API data when the screens are connected.
import dayjs from "dayjs";
import {
  AwardResults,
  AwardShortlist,
  CreateDraft,
  Fixture,
  GroupTable,
  HirePitch,
  PitchBooking,
  PitchReferee,
  SquadPlayer,
  StandingRow,
  Tournament,
  TournamentTeam,
} from "@/components/typings/tournament";

const at = (s: string) => dayjs(s).toISOString();
const k = (naira: number) => naira * 100;

const base: Tournament = {
  _id: "demo-open",
  name: "Lekki Super Cup",
  format: "KNOCKOUT",
  status: "OPEN",
  teamCount: 8,
  registeredTeams: 5,
  soloWaiting: 9,
  playersPerTeam: 5,
  squadSize: 7,
  halfMinutes: 15,
  startAt: at("2026-11-21T14:00"),
  endAt: at("2026-11-21T17:00"),
  entriesCloseAt: at("2026-11-19T21:00"),
  feeMode: "PER_PLAYER",
  feeAmount: k(2000),
  serviceFee: k(100),
  prizes: [
    { place: 1, amount: k(40000) },
    { place: 2, amount: k(15000) },
  ],
  pitches: [
    { _id: "p1", name: "Lakowe Turf" },
    { _id: "p2", name: "Tiger Sports" },
  ],
  myEntry: null,
};

const island: Tournament = {
  ...base,
  _id: "demo-groups",
  name: "Island 5s Cup",
  format: "GROUPS_KNOCKOUT",
  status: "LIVE",
  teamCount: 12,
  registeredTeams: 11,
  startAt: at("2026-12-06T12:00"),
  endAt: at("2026-12-06T18:00"),
  feeMode: "FREE",
  feeAmount: 0,
  prizes: [],
  prizeLabel: "Trophy",
  pitches: ["a", "b", "c"].map((x) => ({ _id: x, name: `Pitch ${x}` })),
};

const champion = {
  teamId: "t1",
  teamName: "Lekki Lions",
  runnerUpName: "VGC Falcons",
  score: "2 – 1",
  captainName: "Emeka Obi",
  players: 7,
  goldenBoot: { name: "Chidi Okafor", goals: 5 },
};

export const demoTournament = (id: string): Tournament => {
  switch (id) {
    case "demo-groups":
      return island;
    case "demo-live":
      return { ...base, _id: id, status: "LIVE", registeredTeams: 8 };
    case "demo-ready":
      return { ...base, _id: id, status: "TEAMS_READY" };
    case "demo-short":
      return {
        ...base,
        _id: id,
        status: "NOT_FULL",
        registeredTeams: 6,
        refund: { players: 42, total: k(84000) },
      };
    case "demo-done":
      return { ...base, _id: id, status: "COMPLETED", champion };
    default:
      return {
        ...base,
        _id: id,
        entriesCloseAt: dayjs().add(52, "hour").toISOString(),
      };
  }
};

export const demoList = (): Tournament[] => [
  base,
  {
    ...base,
    _id: "demo-league",
    name: "Ajah Weekend League",
    format: "LEAGUE",
    teamCount: 6,
    registeredTeams: 4,
    startAt: at("2026-11-28T13:00"),
    endAt: at("2026-11-28T18:00"),
    feeMode: "PER_TEAM",
    feeAmount: k(12000),
    prizes: [{ place: 1, amount: k(40000) }],
    pitches: [{ _id: "p3", name: "Ajah Arena" }],
  },
  island,
];

export const demoPitches: HirePitch[] = [
  {
    _id: "demo-p1",
    name: "Lakowe Turf",
    address: "Lakowe, Lekki",
    rate: k(8000),
    metres: 2100,
  },
  {
    _id: "demo-p2",
    name: "Tiger Sports",
    address: "Sangotedo",
    rate: k(8000),
    metres: 4800,
  },
  {
    _id: "demo-p3",
    name: "Ajah Arena",
    address: "Ajah",
    rate: k(10000),
    metres: 6000,
  },
];

const squad: SquadPlayer[] = [
  ["Emeka Obi", "GK", true],
  ["Chidi Okafor", "FW", true],
  ["Yusuf Bello", "DF", true],
  ["Seun Adeyemi", "MF", false],
  ["Ife Cole", "MF", true],
  ["Dayo Ojo", "DF", true],
  ["Uche Eze", "FW", true],
].map(([name, position, paid], i) => ({
  _id: `u${i}`,
  name: name as string,
  position: position as string,
  paid: paid as boolean,
  captain: i === 0,
}));

export const demoMyTeams: TournamentTeam[] = [
  {
    _id: "demo-team",
    name: "Lekki Lions",
    source: "REGISTERED",
    avgRating: 6.1,
    players: squad,
  },
];

const reg = (
  name: string,
  avgRating: number,
  paidCount = 7,
): TournamentTeam => ({
  _id: name,
  name,
  source: name.startsWith("Team ") ? "BALANCED" : "REGISTERED",
  avgRating,
  paidCount,
  squadSize: 7,
  players: Array.from({ length: 7 }, (_, i) => ({
    _id: `${name}-${i}`,
    name: `${name} player ${i + 1}`,
    position: ["GK", "DF", "DF", "MF", "MF", "FW", "FW"][i],
  })),
});

export const demoTeams = (id: string): TournamentTeam[] =>
  id === "demo-ready"
    ? [
        reg("Lekki Lions", 6.1),
        reg("VGC Falcons", 6.0),
        reg("Sangotedo Wolves", 5.9),
        reg("Team 6", 5.9),
        reg("Team 8", 5.9),
        reg("Ikota United", 5.8),
        reg("Team 7", 5.8),
        reg("Ajah Juniors", 5.6),
      ].map((t, i) => ({ ...t, seed: i + 1 }))
    : [
        reg("Lekki Lions", 6.1),
        reg("Sangotedo Wolves", 5.9, 6),
        reg("Ajah Juniors", 5.6),
        reg("VGC Falcons", 6.0),
        reg("Ikota United", 5.8),
      ];

const fx = (
  f: Partial<Fixture> & { label: string; startAt: string },
): Fixture => ({
  _id: f.label,
  status: "SCHEDULED",
  ...f,
});
const t = (hhmm: string) => at(`2026-11-21T${hhmm}`);
export const demoFixtures: Fixture[] = [
  fx({
    startAt: t("14:00"),
    label: "Quarter-final 1 · 1 v 8",
    round: 1,
    pitchNumber: 1,
    pitchName: "Lakowe",
    home: "Lekki Lions",
    away: "Ajah Juniors",
    homeScore: 1,
    awayScore: 0,
    status: "LIVE",
  }),
  fx({
    startAt: t("14:00"),
    label: "Quarter-final 2 · 4 v 5",
    round: 1,
    pitchNumber: 2,
    pitchName: "Tiger",
    home: "Team 6",
    away: "Team 8",
    homeScore: 0,
    awayScore: 0,
    status: "LIVE",
  }),
  fx({
    startAt: t("14:40"),
    label: "Quarter-final 3 · 2 v 7",
    round: 1,
    pitchNumber: 1,
    pitchName: "Lakowe",
    home: "VGC Falcons",
    away: "Team 7",
  }),
  fx({
    startAt: t("14:40"),
    label: "Quarter-final 4 · 3 v 6",
    round: 1,
    pitchNumber: 2,
    pitchName: "Tiger",
    home: "Sangotedo W.",
    away: "Ikota United",
  }),
  fx({
    startAt: t("15:20"),
    label: "Semi-finals",
    round: 2,
    pitchName: "Both pitches",
    placeholder: "Winners QF1–QF4",
  }),
  fx({
    startAt: t("16:00"),
    label: "Final",
    round: 3,
    pitchNumber: 1,
    pitchName: "Lakowe",
    home: "Winner SF1",
    away: "Winner SF2",
  }),
];

const st = (
  name: string,
  p: number,
  w: number,
  d: number,
  l: number,
  gd: number,
  pts: number,
): StandingRow => ({ teamId: name, name, p, w, d, l, gd, pts });
export const demoStandings: GroupTable[] = [
  ["Group A", "Lekki Lions", "VGC Falcons", "Ikota United", "Team 6"],
  ["Group B", "Ajah Juniors", "Team 7", "Sangotedo W.", "Team 8"],
].map(([name, a, b, c, d]) => ({
  name,
  qualify: 2,
  rows: [
    st(a, 3, 2, 1, 0, 5, 7),
    st(b, 3, 2, 0, 1, 3, 6),
    st(c, 3, 1, 1, 1, 0, 4),
    st(d, 3, 0, 0, 3, -8, 0),
  ],
}));

export const demoReferees: PitchReferee[] = [
  {
    pitchId: "p1",
    pitchName: "Lakowe Turf",
    matches: 4,
    from: t("14:00"),
    to: t("16:40"),
    referee: {
      name: "Tola Adebayo",
      detail: "On i-One · refereed 6 sessions",
      status: "ACCEPTED",
    },
  },
  {
    pitchId: "p2",
    pitchName: "Tiger Sports",
    matches: 3,
    from: t("14:00"),
    to: t("16:00"),
    referee: {
      name: "Musa Bello",
      detail: "Guest · +234 802 *** 4410",
      status: "INVITED",
    },
  },
];

const cand = (name: string, detail: string) => ({ userId: name, name, detail });
export const demoShortlist = (): AwardShortlist => ({
  closesAt: dayjs()
    .add(21 * 3600 + 40 * 60 + 10, "second")
    .toISOString(),
  awards: [
    {
      key: "POTT",
      label: "Player of the Tournament",
      myVote: "Chidi Okafor",
      candidates: [cand("Chidi Okafor", "Lekki Lions · 5 goals")],
    },
    {
      key: "GK",
      label: "Best Goalkeeper",
      myVote: "Emeka Obi",
      candidates: [cand("Emeka Obi", "Lekki Lions · 3 clean sheets")],
    },
    {
      key: "DF",
      label: "Best Defender",
      myVote: null,
      candidates: [
        cand("Yusuf Bello", "Lekki Lions · 3 clean sheets · 1 goal"),
        cand("Kunle Ade", "VGC Falcons · 2 clean sheets · 2 assists"),
        cand("Tobi Ige", "Sangotedo Wolves · 2 clean sheets"),
      ],
    },
    {
      key: "MF",
      label: "Best Midfielder",
      myVote: null,
      candidates: [cand("Seun Adeyemi", "Lekki Lions · 4 assists")],
    },
  ],
});

export const demoAwards: AwardResults = {
  closed: true,
  votes: 41,
  eligible: 56,
  winners: [
    {
      key: "TEAM",
      label: "Best Team",
      winnerName: "Lekki Lions",
      detail: "Champions",
      how: "WINNER",
      isTeam: true,
    },
    {
      key: "BOOT",
      label: "Golden Boot",
      winnerName: "Chidi Okafor",
      detail: "5 goals · Lekki Lions",
      how: "GOALS",
    },
    {
      key: "POTT",
      label: "Player of the Tournament",
      winnerName: "Chidi Okafor",
      detail: "58% of votes",
      how: "VOTED",
    },
    {
      key: "GK",
      label: "Best Goalkeeper",
      winnerName: "Emeka Obi",
      detail: "61% of votes",
      how: "VOTED",
    },
    {
      key: "DF",
      label: "Best Defender",
      winnerName: "Yusuf Bello",
      detail: "47% of votes",
      how: "VOTED",
    },
    {
      key: "MF",
      label: "Best Midfielder",
      winnerName: "Seun Adeyemi",
      detail: "52% of votes",
      how: "VOTED",
    },
  ],
};

export const demoBooking: PitchBooking = {
  _id: "demo-booking",
  tournamentName: "Lekki Super Cup",
  organiserName: "Emeka Obi",
  pitchName: "Lakowe Turf",
  startAt: t("14:00"),
  endAt: t("17:00"),
  amount: k(24000),
  status: "PENDING",
};

/** What the create steps start with. */
export const demoDraft: CreateDraft = {
  name: "Lekki Super Cup",
  format: "KNOCKOUT",
  teamCount: 8,
  playersPerTeam: 5,
  squadSize: 7,
  halfMinutes: 15,
  date: "2026-11-21",
  start: 14 * 60,
  end: 17 * 60,
  pitchIds: ["demo-p1", "demo-p2"],
  feeMode: "PER_PLAYER",
  fee: "2,000",
  closeAt: at("2026-11-19T21:00"),
  champions: "40,000",
  runnersUp: "15,000",
};
