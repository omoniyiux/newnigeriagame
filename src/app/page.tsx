import { notFound } from "next/navigation";
import { GameRoot } from "@/game/GameRoot";
import { latestScenario } from "@/scenarios/registry";

export default function Home() {
  // Scenario data is validated in the registry and passed to the client as plain data.
  const scenario = latestScenario("ikorodu-life");
  if (!scenario) notFound();
  return (
    <main className="game-page">
      <GameRoot scenario={scenario} />
    </main>
  );
}
