import type { Vec2 } from "@/scenarios/ikorodu-life/street";

/** Road lanes on the 3D street (z). With a bus lane, buses use the outer lane. */
export const LANES = { eastGeneral: 1.3, eastBus: 2.25, westGeneral: -1.3, westBus: -2.25 } as const;
export const BUS_PARKED: Vec2 = [24.5, LANES.eastGeneral];

export type Activity = "idle" | "walk" | "work" | "sit" | "sleep" | "fan";

/** Game minutes per real second while you roam your street in the evening. */
export const ROAM_RATE = 8;
