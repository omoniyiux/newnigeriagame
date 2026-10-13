# Simulation Engine

## Purpose
The simulation engine is the game's rules layer. It must be testable without rendering the UI and must not depend on browser APIs, React state or network calls.

## Core contract
Given a valid starting state, a versioned scenario, a player action and a random seed, return a validated next state plus an explainable list of effects.

```ts
type SimulationAction = {
  type: string;
  payload: Record<string, unknown>;
};

type Effect = {
  variable: string;
  before: number | string;
  after: number | string;
  explanation: string;
  cause: "player_choice" | "policy" | "service" | "external_event";
  evidenceRefIds?: string[];
};

type TransitionResult = {
  nextState: SimulationState;
  effects: Effect[];
  events: SimulationEvent[];
};
```

## Requirements
- Pure functions for state transitions.
- Deterministic seeded randomness.
- Scenario and engine versioning.
- Validated action types and payloads.
- No hidden political bonus or penalty.
- Explainable causal links.
- Unit tests for each rule.
- Simulation speed independent from UI frame rate.
- Separate model parameters from code where safe.
- No claim of real-world predictive validity unless independently validated.

## Compare mode
When comparing scenarios:
1. Create one canonical starting state.
2. Clone it into each scenario.
3. Hold constant the random seed when comparing stochastic events, where methodologically appropriate.
4. Record scenario version, assumptions and player decisions.
5. Compare outcomes using clear units.
6. Decompose differences by cause where possible.
7. Show limitations and uncertainty.

## Calibration
Do not invent real-world statistics just to make the game feel realistic. For each parameter, store:
- Value or range
- Unit
- Source and date
- Geographic scope
- Methodology note
- Confidence/uncertainty
- Whether it is factual input, design assumption or fictional event

## Balance and fairness
- Do not collapse all outcomes into one opaque score.
- Show who benefits, who pays and over what time horizon.
- Model unintended consequences.
- Include implementation quality and external conditions.
- Allow reforms to fail or produce mixed results.
