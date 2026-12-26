/**
 * The opening: the portrait, with a greeting for the time of day behind it.
 *
 * The words keep one order at every size: who, what, where to find them, and
 * then the one thing to press. On a phone they sit on a pane of glass over the
 * portrait. On a wide screen they stand beside it, with what A, D and K stand
 * for on the other side.
 *
 * @module home
 */

import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import portrait from "@/assets/dileep-cover-1000.webp";
import portraitSmall from "@/assets/dileep-cover-640.webp";
import { greeting } from "@/lib/greeting";

export function Cover({ name, line, github, linkedin, meanings, children }: {
  name: string;
  line: string;
  github?: string | null;
  linkedin?: string | null;
  meanings: { a: string; d: string; k: string };
  /** The owner's pencil. */
  children?: ReactNode;
}) {
  // Read once, so it does not change under someone who is reading.
  const [hello] = useState(() => greeting());
  const sides = [["Ask", meanings.a], ["Design", meanings.d], ["Keep", meanings.k]].filter(([, what]) => what);
  return (
    <section className="pf-cover" aria-label="Introduction">
      <p className={`pf-cover-word ${hello.includes(" ") ? "pf-cover-long" : ""}`}>{hello.split(" ").map((w) => <span key={w}>{w} </span>)}</p>
      <img className="pf-cover-me" src={portrait} srcSet={`${portraitSmall} 640w, ${portrait} 1000w`} sizes="(min-width: 860px) 44vw, 130vw"
        width="1000" height="983" alt={`A drawing of ${name}`} fetchPriority="high" decoding="async" />
      <div className="pf-wrap pf-cover-body">
        <div className="pf-cover-text">
          <h1>{name}</h1>
          <p>{line}</p>
          <div className="pf-cover-links">
            {github && <a className="pf-btn" href={github} target="_blank" rel="noopener noreferrer">GitHub</a>}
            {linkedin && <a className="pf-btn" href={linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
            <Link className="pf-cta" to="/contact">Write to me</Link>
          </div>
          {children}
        </div>
        {sides.length > 0 && (
          <dl className="pf-cover-sides">
            {sides.map(([word, what]) => <div key={word}><dt>{word}</dt><dd>{what}</dd></div>)}
          </dl>
        )}
      </div>
    </section>
  );
}
