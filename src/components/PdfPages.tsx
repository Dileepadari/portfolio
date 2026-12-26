/**
 * Draws a PDF's pages one under the other.
 *
 * Drawn here rather than handed to the browser because phones do not show a PDF
 * inside a page, and GitHub, where the certificates are kept, refuses to be framed.
 * The library is large, so this file is only fetched when a PDF is opened.
 *
 * @module preview
 */

import { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** Past this many a phone runs out of memory. The rest is one press away, in the file itself. */
const MOST = 20;

export default function PdfPages({ src, name, onFail }: { src: string; name: string; onFail: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ ready: boolean; left: number }>({ ready: false, left: 0 });

  useEffect(() => {
    const el = box.current!;
    let gone = false;
    const loading = pdfjs.getDocument({ url: src });
    (async () => {
      const pdf = await loading.promise;
      const count = Math.min(pdf.numPages, MOST);
      for (let n = 1; n <= count && !gone; n++) {
        const page = await pdf.getPage(n);
        const plain = page.getViewport({ scale: 1 });
        // As wide as the window allows, but a single page also fits its height.
        const room = el.clientWidth, tall = el.parentElement!.clientHeight;
        const width = Math.min(room, 1000, pdf.numPages === 1 ? Math.max(tall * (plain.width / plain.height), 280) : 1000);
        // Sharp enough to stay readable when it is pressed to enlarge.
        const dots = Math.min(Math.max(width * (window.devicePixelRatio || 1), 1500), 2000);
        const view = page.getViewport({ scale: dots / plain.width });
        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(view.width);
        canvas.height = Math.floor(view.height);
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `${name}, page ${n} of ${pdf.numPages}`);
        const sheet = document.createElement("div");
        sheet.className = "pf-preview-page";
        sheet.style.setProperty("--width", `${Math.floor(width)}px`);
        sheet.append(canvas);
        await page.render({ canvas, viewport: view }).promise;
        for (const note of await page.getAnnotations()) {
          if (note.subtype !== "Link" || !note.url) continue;
          const [a, b, c, d, e, f] = view.transform as number[], [l, t, r, u] = note.rect as number[];
          const x1 = a! * l! + c! * t! + e!, y1 = b! * l! + d! * t! + f!, x2 = a! * r! + c! * u! + e!, y2 = b! * r! + d! * u! + f!;
          const link = document.createElement("a");
          Object.assign(link, { href: note.url, target: "_blank", rel: "noopener noreferrer" });
          link.setAttribute("aria-label", String(note.url).replace(/^(https?:\/\/|mailto:|tel:)/, ""));
          const share = (v: number, of: number) => `${(v / of) * 100}%`;
          Object.assign(link.style, { left: share(Math.min(x1, x2), view.width), top: share(Math.min(y1, y2), view.height), width: share(Math.abs(x2 - x1), view.width), height: share(Math.abs(y2 - y1), view.height) });
          sheet.append(link);
        }
        if (gone) return;
        el.append(sheet);
        if (n === 1) setState({ ready: true, left: pdf.numPages - count });
      }
    })().catch(() => { if (!gone) onFail(); });
    return () => { gone = true; void loading.destroy(); el.replaceChildren(); };
  }, [src, name, onFail]);

  return (
    <>
      {!state.ready && <p className="pf-preview-note" role="status">Opening the document…</p>}
      <div ref={box} className="pf-preview-pages" />
      {state.left > 0 && <p className="pf-preview-note">{state.left} more {state.left === 1 ? "page" : "pages"} in the file itself.</p>}
    </>
  );
}
