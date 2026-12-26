/**
 * The page for an address that leads nowhere: the sheet missing from the set.
 *
 * @module app
 */

import { Link } from "react-router-dom";
import { GoLink } from "@/components/GoLink";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

export default function NotFound() {
  useDocumentMeta("Page not found | Dileep Adari");
  return (
    <main className="pf pf-projects pf-fill">
      <div className="pf-wrap pf-page pf-missing">
        <div className="pf-sheet pf-sheet-blank">
          <svg aria-hidden="true" viewBox="0 0 400 190">
            <path d="M120 45L70 115h70M125 90v55M200 45c-24 0-34 20-34 50s10 50 34 50s34-20 34-50s-10-50-34-50zM310 45l-50 70h70M315 90v55" />
            <path className="pf-measure" d="M66 168h268M66 162v12M334 162v12" />
          </svg>
          <div>
            <h1>This sheet is missing</h1>
            <p>There is no page at this address. It may have moved, or the link may have a typo.</p>
            <div className="pf-plan-links"><GoLink to="/">Go to the home page</GoLink><Link className="pf-btn" to="/projects">See the projects</Link></div>
          </div>
        </div>
      </div>
    </main>
  );
}
