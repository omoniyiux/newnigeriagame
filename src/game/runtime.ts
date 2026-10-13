import { createContext, useContext, type RefObject } from "react";
import type { Activity } from "./pose";

/**
 * Mutable per-frame game data shared between the 3D scene and the HUD. Kept outside React
 * state so 60fps movement does not re-render the interface; the HUD samples it a few times a second.
 */
export type Runtime = {
  player: { x: number; z: number; heading: number; visible: boolean; activity: Activity };
  bus: { x: number; z: number; visible: boolean; heading: number };
  /** Where a click asked the player to walk, and what to interact with on arrival. */
  target: { x: number; z: number } | null;
  pending: Interaction | null;
  /** Clock minute of the day being shown. */
  clock: number;
  /** Index of the script being played. */
  scriptIndex: number;
  speed: number;
  paused: boolean;
  /** Is the street feeder supplying power right now, and where is a generator running? */
  grid: boolean;
  genAt: "home" | "stall" | null;
  caption: string;
  bubble: string | null;
  /** Set when the clock stopped for a decision or a milestone; cleared on resume. */
  stopped: "bedtime" | null;
  /** The evening power cut has been announced. */
  homeCutAnnounced: boolean;
};

export type Interaction = { kind: "npc"; id: string } | { kind: "spot"; id: "bed" | "generator" | "sofa" | "shop" | "busStop" | "church" | "mosque" | "buka" };

export function createRuntime(start: readonly [number, number]): Runtime {
  return {
    player: { x: start[0], z: start[1], heading: 0, visible: true, activity: "idle" },
    bus: { x: 24.5, z: 1.3, visible: true, heading: 0 },
    target: null,
    pending: null,
    clock: 17.5 * 60,
    scriptIndex: 0,
    speed: 2,
    paused: false,
    grid: true,
    genAt: null,
    caption: "",
    bubble: null,
    stopped: null,
    homeCutAnnounced: false,
  };
}

export const RuntimeContext = createContext<RefObject<Runtime> | null>(null);

export function useRuntimeRef(): RefObject<Runtime> {
  const ref = useContext(RuntimeContext);
  if (!ref) throw new Error("useRuntimeRef must be used inside RuntimeContext");
  return ref;
}
