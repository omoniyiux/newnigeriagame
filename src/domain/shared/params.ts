import { z } from "zod";

/**
 * Labelled parameters and evidence records (CONTENT_AND_EVIDENCE.md). Every number in a
 * scenario carries a provenance label; `evidence_based` values must cite an evidence record.
 */

export const idSchema = z.string().regex(/^[a-z][a-zA-Z0-9_-]{0,63}$/, "ids are short lowercase-first identifiers");
export const nonNegativeInt = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);

export const provenanceSchema = z.enum(["evidence_based", "design_assumption", "fictional", "uncertain"]);

export const unitSchema = z.enum([
  "kobo",
  "kobo_per_day",
  "kobo_per_trip",
  "kobo_per_hour",
  "minutes",
  "clock_minutes",
  "days",
  "skill_levels",
  "sessions",
  "energy",
  "energy_per_hour",
  "percent",
]);

const evidenceRule = {
  check: (p: { provenance: string; evidenceRefIds: string[] }) => p.provenance !== "evidence_based" || p.evidenceRefIds.length > 0,
  params: { message: "evidence_based values must cite at least one evidence record", path: ["evidenceRefIds"] },
};

export const systemSchema = z.enum(["employment", "transport", "electricity", "training", "household"]);

export const parameterSchema = z
  .object({
    id: idSchema,
    label: z.string().min(1),
    value: nonNegativeInt,
    unit: unitSchema,
    system: systemSchema,
    provenance: provenanceSchema,
    note: z.string().min(1),
    evidenceRefIds: z.array(idSchema).default([]),
  })
  .strict()
  .refine(evidenceRule.check, evidenceRule.params);

export const parameterOverrideSchema = z
  .object({
    value: nonNegativeInt,
    provenance: provenanceSchema,
    note: z.string().min(1),
    evidenceRefIds: z.array(idSchema).default([]),
  })
  .strict()
  .refine(evidenceRule.check, evidenceRule.params);

export const evidenceSchema = z
  .object({
    id: idSchema,
    title: z.string().min(1),
    publisher: z.string().min(1),
    url: z.string().url(),
    published: z.string().min(1),
    accessed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    geography: z.string().min(1),
    claim: z.string().min(1),
    method: z.string().min(1),
    uncertainty: z.string().min(1),
  })
  .strict();

export type Provenance = z.infer<typeof provenanceSchema>;
export type Unit = z.infer<typeof unitSchema>;
export type SystemName = z.infer<typeof systemSchema>;
export type Parameter = z.infer<typeof parameterSchema>;
export type EvidenceRecord = z.infer<typeof evidenceSchema>;

/** A parameter after the world's overrides; `variesBySystem` when any lever option changes it. */
export type ResolvedParameter = Parameter & { variesBySystem: boolean };

export type DomainError = { code: string; message: string };
export type Result<T> = { ok: true; value: T } | { ok: false; error: DomainError };
