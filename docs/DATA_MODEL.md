# Data Model

Use migrations and explicit schemas. IDs should be stable, records versioned, and user-owned data access controlled on the server.

## Core entities
- `PlayerProfile`: id, created_at, display_name_optional, preferences, schema_version.
- `PlayerSave`: id, player_id, save_version, scenario_id, scenario_version, state_json, updated_at.
- `Scenario`: id, slug, title, description, status, current_version_id.
- `ScenarioVersion`: id, scenario_id, version, parameters_json, assumptions_json, evidence_refs_json, published_at.
- `ScenarioRun`: id, player_id_nullable, scenario_version_id, seed, start_state_json, final_state_json, summary_json, created_at.
- `RunEvent`: id, run_id, sequence_number, event_type, event_payload_json, created_at. Use sparingly; avoid unnecessary high-volume event storage.
- `EvidenceSource`: id, title, publisher, url, publication_date, accessed_at, methodology_note, confidence_note.
- `FeedbackReport`: id, player_id_nullable, scenario_version_id, category, message, status, created_at.
- `AdminAuditEvent`: id, actor_id, action, target_type, target_id, timestamp, metadata_json.

## Design rules
- Use UUIDs or similarly non-guessable identifiers where appropriate.
- Never trust a `player_id` supplied by the client as proof of ownership.
- Keep public scenario content separate from private player saves.
- Version scenario rules; old saves should either migrate safely or open with their original compatible version.
- Keep simulation state schema-validated and size-limited.
- Avoid storing real political affiliation, vote intention or sensitive personal information.
- Define retention and deletion behavior before launch.
- Use database constraints and transactions for multi-record updates.
- Add indexes based on measured query patterns, not speculation.

## Example simulation state
```ts
type SimulationState = {
  schemaVersion: number;
  day: number;
  moneyKobo: number; // integer currency unit avoids floating-point rounding
  skills: Record<string, number>;
  household: {
    monthlyObligationsKobo: number;
    dependantsCount: number;
  };
  services: {
    electricityReliability: number;
    transportReliability: number;
  };
  outcomes: {
    incomeKobo: number;
    commuteMinutes: number;
    outageWorkMinutesLost: number;
  };
};
```

## Data integrity
Use integer minor currency units internally. Validate bounds. Reject NaN, Infinity, negative durations where invalid, unknown action IDs and incompatible scenario versions.
