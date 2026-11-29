import React from "react";
import {
  type ResumeContent,
  type ProfessionalProfile,
} from "../../shared/contracts";
import { baseContent } from "../../shared/tailoring";
function DraftStatus({ text, original }: { text?: string; original: string }) {
  if (text === undefined)
    return <span className="draft-status draft-status--omitted">Omitted</span>;
  if (text === original)
    return (
      <span className="draft-status draft-status--unchanged">Unchanged</span>
    );
  return (
    <span className="draft-status draft-status--changed">Changed wording</span>
  );
}

export function TailoringReview({
  profile,
  content,
  update,
  reviewed,
  approve,
  busy,
  warnings,
}: {
  profile: ProfessionalProfile;
  content: ResumeContent;
  update: (c: ResumeContent) => void;
  reviewed: boolean;
  approve: (checked: boolean) => void;
  busy: boolean;
  warnings: string[];
}) {
  const baseline = baseContent(profile);
  const change = (fn: (c: ResumeContent) => void) => {
    const c = structuredClone(content);
    fn(c);
    update(c);
  };
  return (
    <section
      className="panel resume-editor"
      aria-label="Review tailored resume"
    >
      <h2>Review your draft</h2>
      {warnings.length > 0 && (
        <details>
          <summary>AI notes ({warnings.length})</summary>
          <ul>
            {warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </details>
      )}
      {content.headline && (
        <details open>
          <summary>
            Headline{" "}
            <DraftStatus
              text={content.headline.text}
              original={profile.headline}
            />
          </summary>
          <label className="form-field">
            Tailored headline
            <textarea
              value={content.headline.text}
              onChange={(e) =>
                change((c) => {
                  c.headline!.text = e.target.value;
                })
              }
            />
          </label>
        </details>
      )}
      <details open>
        <summary>
          Summary{" "}
          <DraftStatus text={content.summary} original={profile.summary} />
        </summary>
        <label className="form-field">
          Tailored summary
          <textarea
            value={content.summary}
            onChange={(e) =>
              change((c) => {
                c.summary = e.target.value;
              })
            }
          />
        </label>
      </details>
      <details>
        <summary>Skills</summary>
        <div className="draft-options">
          {profile.skills.map((s) => (
            <label className="check" key={s.id}>
              <input
                type="checkbox"
                checked={content.skillIds.includes(s.id)}
                disabled={
                  busy ||
                  (content.skillIds.length === 1 &&
                    content.skillIds.includes(s.id))
                }
                onChange={(e) =>
                  change((c) => {
                    c.skillIds = e.target.checked
                      ? [...c.skillIds, s.id]
                      : c.skillIds.filter((id) => id !== s.id);
                  })
                }
              />
              {s.text}
            </label>
          ))}
        </div>
      </details>
      {profile.experience.map((e, i) => {
        const selected = content.experience.find(
          (v) => v.experienceId === e.id,
        );
        return (
          <details key={e.id}>
            <summary>
              {e.title} · {e.employer}
            </summary>
            <label className="check">
              <input
                type="checkbox"
                checked={!!selected}
                disabled={busy}
                onChange={(event) =>
                  change((c) => {
                    c.experience = event.target.checked
                      ? [
                          ...c.experience,
                          baseline.experience.find(
                            (v) => v.experienceId === e.id,
                          )!,
                        ]
                      : c.experience.filter((v) => v.experienceId !== e.id);
                  })
                }
              />
              Include experience {i + 1}
            </label>
            {e.achievements.map((a, k) => {
              const bullet = selected?.bullets.find((b) =>
                b.sourceAchievementIds.includes(a.id),
              );
              return (
                <details className="draft-bullet" key={a.id}>
                  <summary>
                    <span>
                      Achievement {i + 1}.{k + 1}
                    </span>{" "}
                    <DraftStatus text={bullet?.text} original={a.text} />
                  </summary>
                  <label className="check">
                    <input
                      type="checkbox"
                      disabled={!selected || busy}
                      checked={!!bullet}
                      onChange={(event) =>
                        change((c) => {
                          const row = c.experience.find(
                            (v) => v.experienceId === e.id,
                          )!;
                          row.bullets = event.target.checked
                            ? [
                                ...row.bullets,
                                { sourceAchievementIds: [a.id], text: a.text },
                              ]
                            : row.bullets.filter(
                                (b) => !b.sourceAchievementIds.includes(a.id),
                              );
                        })
                      }
                    />
                    Include achievement {i + 1}.{k + 1}
                  </label>
                  {bullet && (
                    <label className="form-field">
                      Experience {i + 1} bullet {k + 1}
                      <textarea
                        value={bullet.text}
                        onChange={(event) =>
                          change((c) => {
                            c.experience
                              .find((v) => v.experienceId === e.id)!
                              .bullets.find((b) =>
                                b.sourceAchievementIds.includes(a.id),
                              )!.text = event.target.value;
                          })
                        }
                      />
                    </label>
                  )}
                </details>
              );
            })}
          </details>
        );
      })}
      {profile.projects.map((p) => {
        const selected = content.projects.find((v) => v.projectId === p.id);
        const original = baseline.projects.find((v) => v.projectId === p.id)!;
        return (
          <details key={p.id}>
            <summary>
              {p.name}{" "}
              <DraftStatus
                text={selected?.description}
                original={original.description}
              />
            </summary>
            <label className="check">
              <input
                type="checkbox"
                checked={!!selected}
                disabled={busy}
                onChange={(event) =>
                  change((c) => {
                    c.projects = event.target.checked
                      ? [...c.projects, original]
                      : c.projects.filter((v) => v.projectId !== p.id);
                  })
                }
              />
              Include project {p.name}
            </label>
            {selected && (
              <label className="form-field">
                Tailored project {p.name}
                <textarea
                  value={selected.description}
                  onChange={(event) =>
                    change((c) => {
                      c.projects.find(
                        (v) => v.projectId === p.id,
                      )!.description = event.target.value;
                    })
                  }
                />
              </label>
            )}
          </details>
        );
      })}
      <label className="check">
        <input
          type="checkbox"
          disabled={busy}
          checked={reviewed}
          onChange={(e) => approve(e.target.checked)}
        />
        I reviewed this tailored resume against the approved profile.
      </label>
    </section>
  );
}
