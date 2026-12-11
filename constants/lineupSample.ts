// Sample data for the match team sheet screens (LU01–LU07). The server
// doesn't have team sheets yet (match-lineups.md, agreed 11 Dec 2026), so
// these screens show this until the endpoints exist.

export interface SheetPlayer {
  _id: string;
  name: string;
  /** GK, DF, MF or FW */
  position: string;
}

export interface SampleLineup {
  starters: string[];
  subs: string[];
}

const p = (_id: string, name: string, position: string): SheetPlayer => ({
  _id,
  name,
  position,
});

// Kick-off 2 hours from when the app opened: the team sheet is due 30
// minutes before.
const kickOff = new Date(Date.now() + 2 * 60 * 60 * 1000);
kickOff.setSeconds(0, 0);

export const lineupSample = {
  tournament: { _id: "sample", name: "Island Christmas Cup" },
  match: {
    _id: "sample-qf1",
    label: "Quarter-final 1",
    short: "QF1",
    pitch: "Lakowe Turf",
    kickOff: kickOff.toISOString(),
    lineupDueAt: new Date(kickOff.getTime() - 30 * 60 * 1000).toISOString(),
    /** When fixtures were published (the first reminder). */
    publishedAt: new Date(kickOff.getTime() - 3 * 86400000).toISOString(),
  },
  playersPerSide: 5,
  home: {
    name: "Lekki Lions",
    /** The tournament squad, in the captain's order. */
    squad: [
      p("emeka", "Emeka Obi", "GK"),
      p("yusuf", "Yusuf Bello", "DF"),
      p("kunle", "Kunle Ajayi", "DF"),
      p("seun", "Seun Adeyemi", "MF"),
      p("chidi", "Chidi Okafor", "FW"),
      p("tunde", "Tunde Ade", "FW"),
      p("ife", "Ife Ola", "MF"),
      p("bayo", "Bayo Taiwo", "FW"),
    ],
    /** On the team, not in this tournament's squad (LU07). */
    notInSquad: [p("dayo", "Dayo Kalu", "MF"), p("femi-l", "Femi Lawal", "DF")],
    /** The draft the captain is part-way through (LU02). */
    draft: {
      starters: ["emeka", "yusuf", "kunle", "seun"],
      subs: ["tunde", "ife"],
    } as SampleLineup,
    /** Submitted (LU03, LU04). */
    submitted: {
      starters: ["emeka", "yusuf", "kunle", "seun", "chidi"],
      subs: ["tunde", "ife"],
    } as SampleLineup,
  },
  away: {
    name: "Ajah Juniors",
    squad: [
      p("tobi", "Tobi Martins", "GK"),
      p("femi", "Femi Ogun", "DF"),
      p("ade", "Ade Lawson", "MF"),
      p("musa", "Musa Ibrahim", "FW"),
      p("sola", "Sola Bankole", "FW"),
    ],
    submitted: {
      starters: ["tobi", "femi", "ade", "musa", "sola"],
      subs: [],
    } as SampleLineup,
  },
  /** The signed-in player in the sample (LU05). */
  me: "chidi",
};
