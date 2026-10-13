import type { Provenance } from "@/domain/life";

const LABELS: Record<Provenance, string> = {
  evidence_based: "Evidence-based",
  design_assumption: "Design assumption",
  fictional: "Fictional",
  uncertain: "Uncertain",
};

/** Text label first; colour is only a secondary cue. */
export function ProvenanceTag({ provenance }: { provenance: Provenance }) {
  return <span className={`tag ${provenance}`}>{LABELS[provenance]}</span>;
}
