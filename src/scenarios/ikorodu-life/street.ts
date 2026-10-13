/**
 * The 3D world for "A Week in Ireti Close": where things are and who you meet.
 * Plain data, no rendering code. All people and places are fictional.
 *
 * Dialogue may reference scenario parameters as {parameterId}; the game fills them from the
 * resolved, labelled parameters so no number is typed twice.
 * Coordinates are world units on the ground plane: x to the east, z to the south.
 */

export type Vec2 = readonly [x: number, z: number];

export type Look = {
  skin: string;
  top: string;
  /** Second colour for patterned (Ankara-style) tops. */
  pattern?: string;
  bottom: string;
  shoes: string;
  hair: "low" | "afro" | "bun" | "gele" | "cap";
  hairColor: string;
  build?: "slim" | "regular" | "broad";
  height?: number;
};

export type Npc = {
  id: string;
  name: string;
  role: string;
  position: Vec2;
  facing: number;
  /** Where the player stands to talk. */
  talkSpot: Vec2;
  look: Look;
  /** The workplace this person offers. */
  workplaceId: string;
  /** Lines keyed by "leverId:optionId" when they depend on a system, or "default". */
  lines: Record<string, string[]>;
  /** Small talk once the working day has started. */
  chat: string[];
};

export type PlaceId = "home" | "stall" | "shop" | "market" | "office" | "centre";

const NPCS: readonly Npc[] = [
  {
    id: "bayo",
    name: "Uncle Bayo",
    role: "Runs the phone repair stall",
    position: [12.2, -11.0],
    facing: -0.6,
    talkSpot: [11.4, -9.2],
    look: { skin: "#7a4a2c", top: "#2f6db3", pattern: "#f4d35e", bottom: "#3b3b3b", shoes: "#2b211b", hair: "cap", hairColor: "#e8dcc0", build: "broad", height: 1.02 },
    workplaceId: "stall",
    lines: {
      "electricity:unreliable": ["Ah, my person! Phones dey pile up. Come help me today, {stallDayRate} for the day.", "Only pray NEPA no take light. My soldering iron no dey work without power."],
      "electricity:reliable": ["Ah, my person! Phones dey pile up. Come help me today, {stallDayRate} for the day.", "Since they fixed the feeder, light has been steady. Na small wonder!"],
      default: ["Come help me at the stall today. {stallDayRate} for the day."],
    },
    chat: ["How far! Go and rest small. Tomorrow na another day.", "That Tecno phone you fixed yesterday? The owner came back to say thank you."],
  },
  {
    id: "chidi",
    name: "Chidi",
    role: "Works at a kiosk in Computer Village, Ikeja",
    position: [23.4, 6.6],
    facing: -0.6,
    talkSpot: [21.2, 8.8],
    look: { skin: "#5b3720", top: "#c0392b", bottom: "#2c3e50", shoes: "#f2f2f2", hair: "afro", hairColor: "#16110f", build: "slim", height: 1.04 },
    workplaceId: "computerVillage",
    lines: {
      default: ["My oga for Computer Village needs a sharp repairer today. {computerVillageRate}!", "Only wahala na the road: Ikorodu Road to Ikeja fit hold you for hours. Leave early."],
    },
    chat: ["Computer Village was loud today, but money dey. Come tomorrow if you fit.", "You don chop? Mama Nkechi's suya stand is open till late."],
  },
  {
    id: "adaeze",
    name: "Mrs Adaeze",
    role: "Instructor, Ireti Skills Centre",
    position: [-13.4, 10.8],
    facing: 0.4,
    talkSpot: [-13.6, 8.4],
    look: { skin: "#6b4026", top: "#7b3fa0", pattern: "#f0a6ca", bottom: "#7b3fa0", shoes: "#3b2a20", hair: "gele", hairColor: "#e0a526", build: "regular", height: 0.98 },
    workplaceId: "course",
    lines: {
      default: ["Our inverter repair class runs this week. The fee is {courseFee}, once.", "Come for three sessions and you go up a level. Nobody can take a skill from you."],
    },
    chat: ["Our solar panels kept the class going all day. Light or no light!", "Good evening. Greet your mother for me."],
  },
];

export const WORLD = {
  // Wide enough to reach the church, the mosque and the buka.
  bounds: { minX: -42, maxX: 42, minZ: -32, maxZ: 30 },
  places: {
    home: {
      position: [-20, -14] as Vec2,
      door: [-20, -9.6] as Vec2,
      /** Gate in the compound wall; walks out of the house pass through it. */
      gate: [-20, -6.4] as Vec2,
      /** Spots inside the cutaway house, in world coordinates. */
      bed: [-23.2, -16.2] as Vec2,
      sofa: [-17.4, -13.2] as Vec2,
      table: [-21.5, -12.5] as Vec2,
      yard: [-15.5, -8.6] as Vec2,
      generator: [-15.2, -16.4] as Vec2,
    },
    stall: { position: [10, -12] as Vec2, workSpot: [10, -10.4] as Vec2, generator: [12.8, -12.8] as Vec2 },
    /** Your tailoring shop: the first unit in the row of shops east of the stall. */
    shop: { position: [18, -9] as Vec2, workSpot: [18, -7.0] as Vec2 },
    market: { boardSpot: [19, 4.4] as Vec2, stop: [21, 5.6] as Vec2 },
    centre: { position: [-18, 14] as Vec2, door: [-15.5, 9.8] as Vec2 },
  },
  npcs: NPCS,
  player: {
    start: [-20, -9.6] as Vec2,
    look: { skin: "#6a3f24", top: "#1f9e74", pattern: "#f2f0e8", bottom: "#2b3a55", shoes: "#e8e2d6", hair: "low", hairColor: "#16110f", build: "regular", height: 1 } satisfies Look,
  },
} as const;
