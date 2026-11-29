import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import {
  resumeDocument,
  renderResume,
  fitPaper,
  exceedsPageLimit,
} from "../../shared/render.js";
import { PixelButton, Field } from "./World.jsx";
export function ResumePreview({ resume, twoPages, onLayout }) {
  const [actualSize, setActualSize] = useState(false);
  const frame = useRef(),
    viewport = useRef();
  const [initialDocument] = useState(() =>
    resumeDocument(resume, {
      pages: twoPages ? "two" : "one",
    }),
  );
  const markup = useMemo(
    () => renderResume(resume, { pages: twoPages ? "two" : "one" }),
    [resume, twoPages],
  );
  function renderDraft() {
    const doc = frame.current?.contentDocument;
    if (!doc?.querySelector(".paper")) return;
    // Keep the frame mounted so a keystroke does not reload the preview.
    doc.body.innerHTML = markup;
    void measure();
  }
  useLayoutEffect(renderDraft, [markup]);
  async function measure() {
    const iframe = frame.current;
    const doc = iframe?.contentDocument;
    const paper = doc?.querySelector(".paper");
    if (!paper) return;
    await doc.fonts.ready;
    // Ignore font/load callbacks from documents replaced by a newer edit.
    if (
      frame.current !== iframe ||
      iframe.contentDocument !== doc ||
      !paper.isConnected ||
      !viewport.current?.clientWidth
    )
      return;
    const layout = fitPaper(doc);
    const height = Math.ceil(paper.getBoundingClientRect().height + 2);
    const width = actualSize
      ? 794
      : Math.max(1, Math.min(794, viewport.current.clientWidth - 32));
    const scale = width / 794;
    iframe.style.height = height + "px";
    iframe.style.transform = "scale(" + scale + ")";
    iframe.parentElement.style.width = width + "px";
    iframe.parentElement.style.height = height * scale + "px";
    onLayout(layout);
  }
  useEffect(() => {
    let pendingFrame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = requestAnimationFrame(measure);
    });
    observer.observe(viewport.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(pendingFrame);
    };
  }, [actualSize, markup]);
  return (
    <>
      <div className="zoom-controls">
        <button
          className="edit"
          aria-pressed={!actualSize}
          onClick={() => setActualSize(false)}
        >
          Fit page
        </button>
        <button
          className="edit"
          aria-pressed={actualSize}
          onClick={() => setActualSize(true)}
        >
          Actual size
        </button>
      </div>
      <div className="paper-viewport" ref={viewport}>
        <div className="paper-stage">
          <iframe
            title="Resume preview"
            ref={frame}
            srcDoc={initialDocument}
            onLoad={renderDraft}
          />
        </div>
      </div>
    </>
  );
}
function ResumeEditor({ resume, setResume }) {
  function update(k, v) {
    setResume((r) => ({ ...r, [k]: v }));
  }
  return (
    <div className="resume-editor">
      <Field
        label="Headline"
        value={resume.headline}
        onChange={(v) => update("headline", v)}
      />
      <Field
        label="Summary"
        value={resume.summary}
        multiline
        onChange={(v) => update("summary", v)}
      />
      <Field
        label="Skills — one per line"
        value={resume.skills.join("\n")}
        multiline
        onChange={(v) => update("skills", v.split("\n"))}
      />
      {resume.employment.map((j, i) => (
        <fieldset key={j.id}>
          <legend>{j.title}</legend>
          {j.bullets.map((b, k) => (
            <Field
              key={k}
              label={`Experience ${i + 1} bullet ${k + 1}`}
              value={b}
              multiline
              onChange={(v) =>
                setResume((r) => ({
                  ...r,
                  employment: r.employment.map((x, n) =>
                    n === i
                      ? {
                          ...x,
                          bullets: x.bullets.map((s, m) => (m === k ? v : s)),
                        }
                      : x,
                  ),
                }))
              }
            />
          ))}
        </fieldset>
      ))}
      {resume.projects.map((p, i) => (
        <Field
          key={p.id}
          label={p.name}
          value={p.description}
          multiline
          onChange={(v) =>
            setResume((r) => ({
              ...r,
              projects: r.projects.map((x, n) =>
                n === i ? { ...x, description: v } : x,
              ),
            }))
          }
        />
      ))}
      <p>
        Manual edits are not independently fact checked. Review every statement
        before exporting.
      </p>
    </div>
  );
}
export function Builder({
  resume,
  setResume,
  twoPages,
  setTwoPages,
  busy,
  canUse,
  download,
  onSaveVersion,
  sourceJob,
  concise,
  onRefine,
  onLayoutValidated = () => {},
  requiresReview = false,
  reviewed = false,
  reviewPanel = /** @type {import("react").ReactNode} */ (null),
  go,
}) {
  const [instructions, setInstructions] = useState("");
  const [pane, setPane] = useState("edit");
  const paneControls = useRef(null);
  function showPane(next) {
    setPane(next);
    paneControls.current?.scrollIntoView({ block: "nearest" });
  }
  const [editing, setEditing] = useState(false),
    [measurement, setMeasurement] = useState(null),
    [title, setTitle] = useState(""),
    [folder, setFolder] = useState("");
  // A layout belongs to an exact resume object and page selection, never the
  // preceding iframe document while a new srcDoc is loading.
  const layout =
    measurement?.resume === resume && measurement?.twoPages === twoPages
      ? measurement.layout
      : null;
  function measured(next) {
    setMeasurement({ resume, twoPages, layout: next });
    if (!exceedsPageLimit(next, twoPages)) onLayoutValidated();
  }
  return (
    <>
      <div
        className="builder-pane-controls"
        ref={paneControls}
        aria-label="Resume workspace"
      >
        <button
          type="button"
          className="edit"
          aria-pressed={pane === "edit"}
          onClick={() => showPane("edit")}
        >
          Edit resume
        </button>
        <button
          type="button"
          className="edit"
          aria-pressed={pane === "preview"}
          onClick={() => showPane("preview")}
        >
          Live preview
        </button>
      </div>
      <div className="builder-grid" data-pane={pane}>
        <aside
          className="builder-tools panel"
          aria-label="Resume editing and export"
        >
          {reviewPanel}
          {!requiresReview && (
            <>
              <h2>Resume editor</h2>
              <PixelButton onClick={() => setEditing(!editing)}>
                {editing ? "Done editing" : "Edit resume"}
              </PixelButton>
              {editing && (
                <ResumeEditor resume={resume} setResume={setResume} />
              )}
            </>
          )}
          {!resume.confirmed && (
            <p className="note">
              Approve your profile before exporting.{" "}
              <button className="edit" onClick={() => go("profile")}>
                Open My Profile
              </button>
            </p>
          )}
          <section className="builder-tool-group">
            <h3>Export</h3>
            {requiresReview && (
              <p className="note" aria-live="polite">
                {reviewed
                  ? "Reviewed · Ready to export."
                  : "Review changes before exporting."}
                {reviewed && (
                  <>
                    {" "}
                    <a
                      href="#resume-export"
                      onClick={(event) => {
                        event.preventDefault();
                        const exportButton =
                          document.getElementById("resume-export");
                        exportButton?.scrollIntoView({ block: "center" });
                        exportButton?.focus({ preventScroll: true });
                      }}
                    >
                      Go to PDF export ↓
                    </a>
                  </>
                )}
              </p>
            )}
            {layout?.overflow && (
              <div className="note overflow-note">
                Spacing is at its compact limit. Shorten the text or explicitly
                allow two pages. Content is never clipped.
                {sourceJob && (
                  <PixelButton disabled={!canUse || !!busy} onClick={concise}>
                    Create concise version
                  </PixelButton>
                )}
              </div>
            )}
            <div className="export-bar">
              <label className="check">
                <input
                  type="checkbox"
                  checked={twoPages}
                  onChange={(e) => setTwoPages(e.target.checked)}
                />
                Allow two pages
              </label>
              <PixelButton
                disabled={
                  !!busy ||
                  !canUse ||
                  !resume.confirmed ||
                  (requiresReview && !reviewed)
                }
                id="resume-export"
                onClick={() => download(resume, twoPages)}
              >
                {busy === "Rendering PDF…" ? busy : "Print / Save as PDF"}
              </PixelButton>
            </div>
            <p className="export-note">
              Choose your browser’s built-in “Save as PDF”, A4, no headers or
              footers, and background graphics. Check links in the saved file;
              print preview may not activate them. Missing URLs are never added.
            </p>
          </section>
          <section className="builder-tool-group">
            <h3>Refine with AI</h3>
            {sourceJob && (
              <details>
                <summary>Associated job description</summary>
                <p className="source-job">{sourceJob}</p>
              </details>
            )}
            <Field
              label="Requested resume edits"
              value={instructions}
              multiline
              onChange={setInstructions}
            />
            <PixelButton
              disabled={!!busy || instructions.trim().length < 3}
              onClick={() => onRefine(instructions)}
            >
              Refine with AI
            </PixelButton>
          </section>
          <section className="builder-tool-group">
            <h3>Save a draft copy</h3>
            <Field
              label="Resume version name"
              value={title}
              placeholder="e.g. Frontend developer · Acme"
              maxLength={120}
              onChange={setTitle}
            />
            <Field
              label="Collection"
              value={folder}
              placeholder="e.g. Applications"
              maxLength={80}
              onChange={setFolder}
            />
            <PixelButton
              disabled={!!busy || !canUse || !resume.confirmed || !title.trim()}
              onClick={() => onSaveVersion(title, folder)}
            >
              ▣ Save draft copy
            </PixelButton>
            <p className="muted">
              Every save creates an independent snapshot. Profile changes never
              overwrite your saved versions.
            </p>
          </section>
          <button className="edit" onClick={() => go("match")}>
            Back to Job Match
          </button>
        </aside>
        <section className="resume-workspace" aria-label="Live resume preview">
          <div className="preview-toolbar">
            <h2>Live resume preview</h2>
            <span className={layout?.overflow ? "warning-label" : "fit-label"}>
              {layout
                ? layout.overflow
                  ? "Exceeds one A4 page"
                  : `A4 fit · ${layout.density} spacing`
                : "Measuring layout…"}
            </span>
          </div>
          <ResumePreview
            resume={resume}
            twoPages={twoPages}
            onLayout={measured}
          />
        </section>
      </div>
    </>
  );
}
