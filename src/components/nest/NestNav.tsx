import CaseNav, { type CaseSection } from "../CaseNav";

// The sections the nest nav items scroll to, by the id of their element on
// the page. Concept jumps to the visual direction block, as in the prototype.
export const NEST_SECTIONS: CaseSection[] = [
  { label: "Overview", id: "nest-overview" },
  { label: "Challenge", id: "nest-challenge" },
  { label: "Concept", id: "nest-concept" },
  { label: "Design", id: "nest-design" },
  { label: "System", id: "nest-system" },
  { label: "Final Product", id: "nest-final" },
];

// The nest case study's nav: the same nav as every case study.
export default function NestNav() {
  return <CaseNav sections={NEST_SECTIONS} />;
}
