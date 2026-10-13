/**
 * Seeded randomness. The same seed gives the same week, so a player's run can be replayed under
 * another world with identical luck ("common random numbers"). A more reliable feeder therefore
 * removes outages from the same draws rather than reshuffling which days are unlucky.
 */

/** mulberry32: small, fast, good enough for game events. Returns floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type DayDraws = {
  /** 0 to 99. An outage happens when the roll is below the chance in percent. */
  workRoll: number;
  workLength: number;
  eveningRoll: number;
  eveningLength: number;
};

/** Draws for one day. Drawn per day from the seed so they never depend on earlier choices. */
export function dayDraws(seed: number, day: number): DayDraws {
  const next = mulberry32((seed ^ Math.imul(day + 1, 0x9e3779b1)) >>> 0);
  return {
    workRoll: Math.floor(next() * 100),
    workLength: next(),
    eveningRoll: Math.floor(next() * 100),
    eveningLength: next(),
  };
}

/** Pick an outage length between min and max in whole hours (both inclusive). */
export function outageMinutes(length: number, min: number, max: number): number {
  const steps = Math.floor((max - min) / 60);
  return min + Math.min(steps, Math.floor(length * (steps + 1))) * 60;
}

