import React from "react";

const steps = [
  ["profile", "Set up your profile", "Import a resume or add your experience."],
  [
    "job",
    "Add a job description",
    "Paste a job posting to tailor your resume.",
  ],
  [
    "review",
    "Review the draft",
    "Check changes against your approved profile.",
  ],
  ["export", "Save as PDF", "Export your reviewed resume."],
];

export function StepIllustration({ kind }) {
  return (
    <span className={`step-art step-art--${kind}`} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

export function ResumeSteps({ current, completed, detailed = false }) {
  return (
    <ol className="resume-steps" aria-label="Resume creation steps">
      {steps.map(([id, title, description], index) => (
        <li key={id} aria-current={current === index ? "step" : undefined}>
          <StepIllustration kind={id} />
          <div>
            <span className="step-title">
              {index + 1}. {title}
            </span>
            {completed > index && (
              <span className="step-done">
                {" "}
                ✓ <span className="step-sr">Complete</span>
              </span>
            )}
            {detailed && (
              <span className="step-description">{description}</span>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
