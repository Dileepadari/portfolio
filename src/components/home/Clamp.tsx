/**
 * Text cut to a few lines, with a way to read the rest.
 *
 * The button only appears when something really is cut off at this width. There
 * is no hover on a phone, so a tooltip alone would lose the text there.
 *
 * @module home
 */

import { useEffect, useRef, useState, type ReactNode } from "react";

export function Clamp({ text, lines, about, more }: {
  text: string;
  lines: 2 | 3;
  /** What the text is about, for screen readers. */
  about: string;
  /** Shown instead of the text once opened, when there is more than the text. */
  more?: ReactNode;
}) {
  const box = useRef<HTMLParagraphElement>(null);
  const [cut, setCut] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const look = new ResizeObserver(() => setCut(el.scrollHeight > el.clientHeight + 1));
    look.observe(el);
    return () => look.disconnect();
  }, [open, text]);

  return (
    <>
      {open ? more ?? <p>{text}</p> : text && <p ref={box} className={lines === 2 ? "pf-clamp-2" : "pf-clamp-3"}>{text}</p>}
      {(open || cut || more) && (
        <button type="button" className="pf-linklike" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Show less" : "Read more"}<span className="sr-only"> about {about}</span>
        </button>
      )}
    </>
  );
}
