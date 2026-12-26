/**
 * The opening: the portrait, under a greeting for the time of day and a quote.
 *
 * Everything to read sits on one pane of glass that lies over the drawing, so the
 * two are one thing at every size. The words keep one order: who, what, where to
 * find them, and then the one thing to press. What A, D and K stand for joins
 * them when there is room.
 *
 * @module home
 */

import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import portrait from "@/assets/dileep-cover-1000.webp";
import portraitSmall from "@/assets/dileep-cover-640.webp";
import { CoverPrints } from "./CoverPrints";
import { greeting } from "@/lib/greeting";
import { pickQuote } from "@/lib/homeContent";

export function Cover({ name, line, github, linkedin, meanings, quotes, children }: {
  name: string;
  line: string;
  github?: string | null;
  linkedin?: string | null;
  meanings: { a: string; d: string; k: string };
  quotes: string;
  /** The owner's pencil. */
  children?: ReactNode;
}) {
  // Chosen once, so neither changes under someone who is reading.
  const [hello] = useState(() => greeting());
  const [chance] = useState(() => Math.random());
  const quote = useMemo(() => pickQuote(quotes, chance), [quotes, chance]);
  const sides = [["Ask", meanings.a], ["Design", meanings.d], ["Keep", meanings.k]].filter(([, what]) => what);
  return (
    <section className="pf-cover" aria-label="Introduction">
      <div className="pf-cover-top">
        <p className="pf-cover-word">{hello}</p>
        {quote && <blockquote>“{quote}”</blockquote>}
      </div>
      <CoverPrints />
      <img className="pf-cover-me" src={portrait} srcSet={`${portraitSmall} 640w, ${portrait} 1000w`} sizes="(min-width: 860px) 44vw, 130vw"
        width="1000" height="983" alt={`A drawing of ${name}`} fetchPriority="high" decoding="async" />
      <div className="pf-wrap pf-cover-body">
        <div className="pf-cover-card">
          <div className="pf-cover-who">
            <h1>{name}</h1>
            <p>{line}</p>
          </div>
          <div className="pf-cover-links">
            {github && <a className="pf-btn" href={github} target="_blank" rel="noopener noreferrer">GitHub</a>}
            {linkedin && <a className="pf-btn" href={linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
            <Link className="pf-cta" to="/contact">Write to me</Link>
          </div>
          {sides.length > 0 && (
            <dl className="pf-cover-sides">
              {sides.map(([word, what]) => <div key={word}><dt>{word}</dt><dd>{what}</dd></div>)}
            </dl>
          )}
          {children}
        </div>
      </div>
    </section>
  );
}
