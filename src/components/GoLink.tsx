/**
 * The one way this site says "there is more": a filled button with an arrow.
 *
 * Used wherever a section shows only part of what there is, so nobody has to
 * notice an underlined word to find the rest.
 *
 * @module app
 */

import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";

export function GoLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="pf-cta pf-go" to={to}>{children}<ArrowRight aria-hidden="true" /></Link>;
}

/** The same button when the rest opens in place. `open` says it already has. */
export function GoButton({ onClick, open, children }: { onClick: () => void; open?: boolean; children: ReactNode }) {
  const Icon = open ? ArrowUp : ArrowDown;
  return <button type="button" className="pf-cta pf-go" aria-expanded={open} onClick={onClick}>{children}<Icon aria-hidden="true" /></button>;
}
