export type FestiveSpiritId = "cozy-elf" | "jolly-spark" | "snow-dreamer" | "midnight-caroler";

export interface FestiveSpiritPalette {
  bg1: string;
  bg2: string;
  glow: string;
  accent: string;
  accentSoft: string;
  ink: string;
  muted: string;
  card: string;
}

export interface FestiveSpirit {
  id: FestiveSpiritId;
  name: string;
  tagline: string;
  description: string;
  traits: readonly [string, string, string];
  treat: string;
  palette: FestiveSpiritPalette;
}

export interface QuizOption {
  id: string;
  label: string;
  spiritId: FestiveSpiritId;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: readonly QuizOption[];
}

export const FESTIVE_SPIRITS: readonly FestiveSpirit[] = [
  {
    id: "cozy-elf",
    name: "The Cozy Elf",
    tagline: "Keeper of warm mugs and softer landings.",
    description:
      "You are the heart of the fireside — the one who remembers everyone's favourite mug, saves the last biscuit, and makes a snowy evening feel like a hug. Your magic lives in the small, thoughtful details that turn a house into a home for the holidays.",
    traits: ["Fireside host", "Gingerbread diplomat", "Quietly generous"],
    treat: "Your festive superpower: making everyone feel at home before they've even taken off their coat.",
    palette: {
      bg1: "#124434",
      bg2: "#04130f",
      glow: "rgba(247, 198, 94, 0.28)",
      accent: "#ffe6a3",
      accentSoft: "rgba(255, 230, 163, 0.18)",
      ink: "#fff7e9",
      muted: "#cdeeda",
      card: "#0b2b20",
    },
  },
  {
    id: "jolly-spark",
    name: "The Jolly Spark",
    tagline: "A one-person parade with a pocketful of confetti.",
    description:
      "Wherever you go, the volume goes up — in the best way. You're the first to start the silly dance, the one who laughs loudest at the cracker joke, and the reason the whole room ends up singing. Your magic is contagious joy, generously shared.",
    traits: ["Celebration starter", "Cracker-joke connoisseur", "Loudest laugh"],
    treat: "Your festive superpower: turning an ordinary evening into a story everyone retells.",
    palette: {
      bg1: "#b0182a",
      bg2: "#4e0811",
      glow: "rgba(255, 205, 120, 0.34)",
      accent: "#ffe4a3",
      accentSoft: "rgba(255, 228, 163, 0.2)",
      ink: "#fff7ea",
      muted: "#ffe3cf",
      card: "#7a1120",
    },
  },
  {
    id: "snow-dreamer",
    name: "The Snow-Day Dreamer",
    tagline: "Finds magic in the first snowflake and the quiet after it lands.",
    description:
      "You notice the things other people hurry past: frost on the window, a perfect untouched drift, the hush outside after dark. You bring a calm, wondering spirit to Christmas — and you give the best, most thoughtful gifts because you've really been paying attention.",
    traits: ["Quiet noticer", "Winter wanderer", "Thoughtful gifter"],
    treat: "Your festive superpower: making the season feel slow, spacious, and a little bit enchanted.",
    palette: {
      bg1: "#1f5d7a",
      bg2: "#071b2b",
      glow: "rgba(190, 230, 255, 0.3)",
      accent: "#e8f6ff",
      accentSoft: "rgba(232, 246, 255, 0.18)",
      ink: "#f5fbff",
      muted: "#c9e4f4",
      card: "#0e3449",
    },
  },
  {
    id: "midnight-caroler",
    name: "The Midnight Caroler",
    tagline: "Turns fairy lights, a warm drink, and a favourite tune into a whole ceremony.",
    description:
      "You are Christmas with the lights turned low and the good playlist on. You love the prelude as much as the party: the first sight of the tree, the quiet moment before a toast, a song you know every word to. Your magic is turning ordinary rituals into treasured traditions.",
    traits: ["Atmosphere curator", "Playlist poet", "Tradition keeper"],
    treat: "Your festive superpower: giving every moment a soundtrack and a little shimmer.",
    palette: {
      bg1: "#14275e",
      bg2: "#040719",
      glow: "rgba(255, 217, 138, 0.28)",
      accent: "#ffd98a",
      accentSoft: "rgba(255, 217, 138, 0.18)",
      ink: "#f4f6ff",
      muted: "#c8d3f5",
      card: "#0b1740",
    },
  },
] as const;

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: "snowy-eve",
    prompt: "It's Christmas Eve and the snow has just started. What's your first move?",
    options: [
      { id: "q1-a", label: "Run to the window and watch the first flakes drift down.", spiritId: "snow-dreamer" },
      { id: "q1-b", label: "Pull on wool socks and put the kettle on for cocoa.", spiritId: "cozy-elf" },
      { id: "q1-c", label: "Start an impromptu dance party by the tree.", spiritId: "jolly-spark" },
      { id: "q1-d", label: "Dim the lights, switch on the fairy lights, and cue a carol.", spiritId: "midnight-caroler" },
    ],
  },
  {
    id: "workshop-job",
    prompt: "Pick a job in Santa's workshop for the day:",
    options: [
      { id: "q2-a", label: "Cookie quality controller (someone has to do it).", spiritId: "cozy-elf" },
      { id: "q2-b", label: "Chief wrapping-paper roller — speed round!", spiritId: "jolly-spark" },
      { id: "q2-c", label: "Snowflake stylist, making every one unique.", spiritId: "snow-dreamer" },
      { id: "q2-d", label: "Playlist curator for the elves' workshop radio.", spiritId: "midnight-caroler" },
    ],
  },
  {
    id: "ideal-evening",
    prompt: "Your ideal festive evening looks like:",
    options: [
      { id: "q3-a", label: "A blanket fort, a classic film, and a tray of gingerbread.", spiritId: "cozy-elf" },
      { id: "q3-b", label: "A house full of friends, party games, and silly sweaters.", spiritId: "jolly-spark" },
      { id: "q3-c", label: "A moonlit walk through quiet, untouched snow.", spiritId: "snow-dreamer" },
      { id: "q3-d", label: "Fairy lights, a warm drink, and a favourite album on repeat.", spiritId: "midnight-caroler" },
    ],
  },
  {
    id: "mystery-parcel",
    prompt: "A parcel arrives with a mystery tag. What do you do?",
    options: [
      { id: "q4-a", label: "Make a cup of tea and open it slowly, saving the ribbon.", spiritId: "cozy-elf" },
      { id: "q4-b", label: "Guess wildly and tear it open with a cheer.", spiritId: "jolly-spark" },
      { id: "q4-c", label: "Photograph the snow-dusted box before touching it.", spiritId: "snow-dreamer" },
      { id: "q4-d", label: "Let the room twinkle while you untie it carefully.", spiritId: "midnight-caroler" },
    ],
  },
  {
    id: "first-treat",
    prompt: "Which Christmas treat are you reaching for first?",
    options: [
      { id: "q5-a", label: "A bright candy cane that snaps in half immediately.", spiritId: "jolly-spark" },
      { id: "q5-b", label: "A slice of rich fruitcake with a pot of spiced tea.", spiritId: "midnight-caroler" },
      { id: "q5-c", label: "Gingerbread with extra icing and a warm blanket.", spiritId: "cozy-elf" },
      { id: "q5-d", label: "Hot chocolate with marshmallow mountains.", spiritId: "snow-dreamer" },
    ],
  },
  {
    id: "best-part",
    prompt: "What's the best part of the season?",
    options: [
      { id: "q6-a", label: "The cosy quiet of a warm kitchen.", spiritId: "cozy-elf" },
      { id: "q6-b", label: "The laughter when everyone opens their gifts.", spiritId: "jolly-spark" },
      { id: "q6-c", label: "The first untouched snowfall at sunrise.", spiritId: "snow-dreamer" },
      { id: "q6-d", label: "The hush before a candlelit carol begins.", spiritId: "midnight-caroler" },
    ],
  },
] as const;

export const QUIZ_QUESTION_COUNT = QUIZ_QUESTIONS.length;

export function getFestiveSpirit(id: FestiveSpiritId): FestiveSpirit {
  return FESTIVE_SPIRITS.find((spirit) => spirit.id === id) ?? FESTIVE_SPIRITS[0];
}

export function isFestiveSpiritId(value: unknown): value is FestiveSpiritId {
  return FESTIVE_SPIRITS.some((spirit) => spirit.id === value);
}

export interface QuizScoreResult {
  spirit: FestiveSpirit;
  spiritId: FestiveSpiritId;
  scores: Record<FestiveSpiritId, number>;
  totalAnswers: number;
  tied: boolean;
}

const EMPTY_SCORES: Record<FestiveSpiritId, number> = {
  "cozy-elf": 0,
  "jolly-spark": 0,
  "snow-dreamer": 0,
  "midnight-caroler": 0,
};

export function scoreFestiveQuiz(answers: readonly FestiveSpiritId[]): QuizScoreResult {
  const scores: Record<FestiveSpiritId, number> = { ...EMPTY_SCORES };
  for (const answer of answers) {
    if (isFestiveSpiritId(answer)) scores[answer] += 1;
  }

  const totalAnswers = answers.filter(isFestiveSpiritId).length;
  const highest = Math.max(...FESTIVE_SPIRITS.map((spirit) => scores[spirit.id]));
  const leaders = FESTIVE_SPIRITS.filter((spirit) => scores[spirit.id] === highest);
  // Ties go to the spirit that showed up earliest in the player's choices.
  const leaderIds = new Set(leaders.map((spirit) => spirit.id));
  const earliestLeader = answers.find((answer) => leaderIds.has(answer));
  const winner = (earliestLeader ? getFestiveSpirit(earliestLeader) : leaders[0]) ?? FESTIVE_SPIRITS[0];

  return {
    spirit: winner,
    spiritId: winner.id,
    scores,
    totalAnswers,
    tied: leaders.length > 1,
  };
}

export function buildQuizResultText(spirit: FestiveSpirit, origin = ""): string {
  const link = origin ? `\n\nTake the quiz: ${origin.replace(/\/+$/, "")}/#quiz` : "";
  return [
    `I'm ${spirit.name} — ${spirit.tagline}`,
    "",
    spirit.description,
    "",
    `Festive traits: ${spirit.traits.join(" · ")}`,
    `${spirit.treat}`,
    `${link}`,
  ]
    .join("\n")
    .trim();
}
