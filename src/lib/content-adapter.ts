import {
  type ProfessionalProfile,
  type ResumeContent,
} from "../../shared/contracts";
import { validateContent } from "../../shared/tailoring";
import { toJournal } from "./adapter";
export function contentToJournal(p: ProfessionalProfile, raw: ResumeContent) {
  return draftToJournal(p, validateContent(raw, p));
}

// Draft text may be empty while editing. Persisted and exported content is validated separately.
export function draftToJournal(p: ProfessionalProfile, c: ResumeContent) {
  const j = toJournal(p);
  return {
    ...j,
    headline: c.headline?.text ?? j.headline,
    summary: c.summary,
    skills: c.skillIds.map((id) => p.skills.find((s) => s.id === id)!.text),
    employment: c.experience.map((e) => ({
      ...j.employment.find((v: any) => v.id === e.experienceId),
      bullets: e.bullets.map((b) => b.text).filter((text) => text.trim()),
    })),
    projects: c.projects.map((v) => ({
      ...j.projects.find((s: any) => s.id === v.projectId),
      description: v.description,
    })),
  };
}
