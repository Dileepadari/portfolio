/**
 * Opens images and documents over the page instead of in a new tab.
 *
 * It listens once for the whole site, so every link to a file gets it, also the
 * ones inside an article, and links stay plain links: opening one in a new tab
 * with the keyboard or a right click works as always. Pictures marked
 * `data-zoom`, and large ones inside an article, open too.
 *
 * @module preview
 */

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Download, ExternalLink, X, ZoomIn, ZoomOut } from "lucide-react";
import { fileName, previewOf, type Shown } from "@/lib/preview";

const PdfPages = lazy(() => import("./PdfPages"));

/** Smaller than this is a badge or an icon, with nothing more to see. */
const WORTH = 400;

function clicked(e: MouseEvent): Shown | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !(e.target instanceof Element)) return null;
  const link = e.target.closest<HTMLAnchorElement>("a[href]");
  if (link) {
    if (link.hasAttribute("download") || link.hasAttribute("data-out")) return null;
    const img = link.querySelector("img");
    return previewOf(link.href, link.dataset.name || link.textContent?.trim() || img?.alt || "");
  }
  const img = e.target.closest<HTMLImageElement>("img[data-zoom], .markdown-content img");
  if (!img || img.closest("button, summary") || (!img.hasAttribute("data-zoom") && img.naturalWidth < WORTH)) return null;
  const src = img.currentSrc || img.src;
  return { kind: "image", src, href: src, name: img.alt };
}

async function save({ src, href }: Shown) {
  try {
    const got = await fetch(src);
    if (!got.ok) throw new Error(String(got.status));
    const url = URL.createObjectURL(await got.blob());
    Object.assign(document.createElement("a"), { href: url, download: fileName(src) }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } catch {
    window.open(href, "_blank", "noopener"); // The other site does not let us read it, so it opens there.
  }
}

export function Preview() {
  const [shown, setShown] = useState<Shown | null>(null);
  const [failed, setFailed] = useState(false);
  const [big, setBig] = useState(false);
  const from = useRef<HTMLElement | null>(null);
  const fail = useCallback(() => setFailed(true), []);
  // Opening adds a step to the history, so the phone's back button closes the preview and not the page.
  const close = useCallback(() => window.history.back(), []);

  useEffect(() => {
    const open = (e: MouseEvent) => {
      const file = clicked(e);
      if (!file) return;
      e.preventDefault();
      from.current = (e.target as Element).closest("a");
      window.history.pushState(window.history.state, "");
      setFailed(false);
      setBig(false);
      setShown(file);
    };
    const back = () => setShown(null);
    document.addEventListener("click", open);
    window.addEventListener("popstate", back);
    return () => { document.removeEventListener("click", open); window.removeEventListener("popstate", back); };
  }, []);

  if (!shown) return null;
  const name = shown.name || fileName(shown.src);
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) close(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="pf-preview-back" />
        <Dialog.Content className="pf pf-preview" aria-describedby={undefined} tabIndex={-1}
          onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}
          onCloseAutoFocus={(e) => { e.preventDefault(); from.current?.focus({ preventScroll: true }); }}>
          <header>
            <Dialog.Title>{name}</Dialog.Title>
            {shown.kind !== "frame" && !failed && <button type="button" className="pf-icon pf-preview-zoom" aria-pressed={big} aria-label={big ? "Make it smaller" : "Make it bigger"} title={big ? "Make it smaller" : "Make it bigger"} onClick={() => setBig(!big)}>{big ? <ZoomOut aria-hidden="true" /> : <ZoomIn aria-hidden="true" />}</button>}
            {shown.kind !== "frame" && <button type="button" className="pf-icon" aria-label="Download" title="Download" onClick={() => void save(shown)}><Download aria-hidden="true" /></button>}
            <a className="pf-icon" href={shown.href} target="_blank" rel="noopener noreferrer" data-out aria-label="Open in a new tab" title="Open in a new tab"><ExternalLink aria-hidden="true" /></a>
            <Dialog.Close className="pf-icon pf-icon-solid" aria-label="Close" title="Close"><X aria-hidden="true" /></Dialog.Close>
          </header>
          <div className="pf-preview-body" data-kind={shown.kind} data-big={big || undefined} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
            {failed ? (
              <div className="pf-preview-note">
                <p>This file can't be shown here.</p>
                <a className="pf-cta" href={shown.href} target="_blank" rel="noopener noreferrer" data-out>Open it in a new tab</a>
              </div>
            ) : shown.kind === "image" ? <img src={shown.src} alt={name} onError={fail} />
              : shown.kind === "frame" ? <iframe src={shown.src} title={name} />
              : <Suspense fallback={<p className="pf-preview-note" role="status">Opening the document…</p>}><PdfPages src={shown.src} name={name} onFail={fail} /></Suspense>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
