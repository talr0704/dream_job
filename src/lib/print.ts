import { resumeDocument, fitPaper } from "../../shared/render.js";
export class A4OverflowError extends Error {
  constructor() {
    super("Resume exceeds one A4 page. Shorten the resume before exporting.");
    this.name = "A4OverflowError";
  }
}
export async function printResume(profile: any) {
  // Keep real anchors and selectable HTML text; the selected browser/print
  // destination controls the final PDF annotations. Instructions precede export.
  // No server receives the document.
  const win = window.open("", "_blank");
  if (!win) throw Error("Allow a print window to export your PDF.");
  try {
    win.document.open();
    win.document.write(resumeDocument(profile));
    win.document.close();
    // document.close() starts loading the new document. fonts.ready alone can
    // refer to an unfinished document; wait for that document's load first.
    if (win.document.readyState !== "complete")
      await new Promise<void>((resolve) =>
        win.addEventListener("load", () => resolve(), { once: true }),
      );
    await win.document.fonts.ready;
    if (fitPaper(win.document).overflow) throw new A4OverflowError();
    win.focus();
    win.print();
  } catch (e) {
    win.close();
    throw e;
  }
}
