import React from "react";
import { PixelButton } from "./World.jsx";
import { StepIllustration } from "./ResumeSteps.jsx";
export function Match({
  profile,
  job,
  setJob,
  result,
  error,
  onSignIn,
  generate,
  analyze,
  busy,
  canUse,
  go,
}) {
  const generating = busy === "Tailoring your resume…";
  const tooShort = job.trim().length < 40;
  const disabled = !!busy || !canUse || !profile.confirmed || tooShort;
  return (
    <div className="match-layout">
      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault();
          if (!disabled) generate();
        }}
      >
        <h2>Paste the job description</h2>
        <label className="form-field">
          Job description
          <textarea
            id="job"
            value={job}
            maxLength={18000}
            rows={10}
            readOnly={generating}
            aria-describedby="job-length"
            placeholder="Paste the job description here…"
            onChange={(e) => setJob(e.target.value)}
          />
        </label>
        <p className="muted" id="job-length">
          {job.length.toLocaleString()} / 18,000 characters
          {tooShort && " · Enter at least 40 characters to continue"}
        </p>
        {!profile.confirmed && (
          <p className="note">
            Approve and save your profile before generating a resume.{" "}
            <button
              type="button"
              className="edit"
              onClick={() => go("profile")}
            >
              Open My Profile
            </button>
          </p>
        )}
        <div className="match-actions">
          <PixelButton type="submit" disabled={disabled}>
            {generating ? "Creating your resume…" : "✦ Generate resume"}
          </PixelButton>
          <PixelButton
            type="button"
            disabled={disabled}
            className="secondary"
            onClick={analyze}
          >
            Analyze fit (optional)
          </PixelButton>
        </div>
        {busy && (
          <div className="match-progress" role="status">
            {generating && <StepIllustration kind="review" />}
            <p>
              {generating
                ? "Creating your tailored draft. This can take up to a minute."
                : busy}
            </p>
          </div>
        )}
        {error && (
          <div className="error match-error" role="alert">
            <strong>{error}</strong>
            <p>Your job description is still here. You can retry.</p>
            {onSignIn && (
              <button type="button" className="edit" onClick={onSignIn}>
                Open Cloudflare Access sign-in
              </button>
            )}
          </div>
        )}
      </form>
      {result && <Analysis result={result} />}
    </div>
  );
}
export function Analysis({ result }) {
  return (
    <section className="panel analysis" aria-label="Job match analysis">
      <h2>{result.jobTitle}</h2>
      <p className="muted">
        This optional estimate reflects the profile used for this analysis. It
        does not approve resume claims or block tailoring.
      </p>
      <div className="score-line">
        <strong>
          {result.demo ? "—" : result.score}
          <span> / 100</span>
        </strong>
        <span>
          {result.demo ? "Demo · fit not assessed" : "Estimated match"}
        </span>
      </div>
      <div
        className="pixel-progress"
        role={result.demo ? undefined : "progressbar"}
        aria-label="Estimated job fit"
        aria-valuemin={result.demo ? undefined : 0}
        aria-valuemax={result.demo ? undefined : 100}
        aria-valuenow={result.demo ? undefined : result.score}
      >
        <span style={{ width: (result.demo ? 0 : result.score) + "%" }} />
      </div>
      <p className="muted">
        Mandatory requirements weigh 3× preferred requirements. Met earns full
        credit; partial earns half. Missing earns zero.
      </p>
      {[
        ["Matching skills", result.relevantSkills],
        ["Key strengths", result.strengths],
        ["Potential gaps", result.gaps],
        ["Resume emphasis", result.recommendations],
      ].map(([title, items]) => (
        <div key={title}>
          <h3>{title}</h3>
          <ul>
            {items.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      ))}
      <h3>Experience alignment</h3>
      <p>{result.experienceAlignment}</p>
      <h3>Requirements & evidence</h3>
      {result.requirements.map((r, i) => (
        <div className={"requirement " + r.status} key={i}>
          <b>
            {r.status.toUpperCase()} · {r.mandatory ? "Mandatory" : "Preferred"}
          </b>
          <p>{r.requirement}</p>
          <p>{r.evidence || "No supporting evidence in your profile."}</p>
        </div>
      ))}
    </section>
  );
}
