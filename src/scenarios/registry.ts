import { parseLifeScenario, type LifeScenario } from "@/domain/life";
import { ikoroduLifeV1 } from "./ikorodu-life/v1";

/**
 * Published scenario versions. Old versions stay here so saves made with them still open.
 * Every entry is validated at load; an invalid scenario fails loudly instead of reaching players.
 */
const SCENARIOS: readonly LifeScenario[] = [ikoroduLifeV1].map((source) => {
  const result = parseLifeScenario(source);
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
});

export function getScenario(id: string, version: number): LifeScenario | undefined {
  return SCENARIOS.find((s) => s.id === id && s.version === version);
}

/** The newest published version of a scenario; new games always start on it. */
export function latestScenario(id: string): LifeScenario | undefined {
  return SCENARIOS.filter((s) => s.id === id).sort((a, b) => b.version - a.version)[0];
}
