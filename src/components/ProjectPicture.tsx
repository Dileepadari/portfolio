/**
 * The top of a project sheet: its screenshot, or a line drawing when there is
 * none or it does not load.
 *
 * @module projects
 */

import { useState } from "react";
import { ThemedImage } from "@/components/ThemedImage";
import { DRAWINGS } from "@/components/home/drawings";
import type { Project } from "@/hooks/usePortfolioData";
import { drawingFor } from "@/lib/homeContent";

export function ProjectPicture({ project: p, drawings }: { project: Project; drawings: Record<string, string> }) {
  const [failed, setFailed] = useState(false);
  const dark = p.image_url || p.images?.[0];
  const light = p.image_url_light || p.images_light?.[0];
  if (failed || !(dark || light)) {
    const [shape, measure] = DRAWINGS[drawingFor(p, drawings)];
    return <svg aria-hidden="true" viewBox="0 0 400 190"><path d={shape} /><path className="pf-measure" d={measure} /></svg>;
  }
  return <ThemedImage className="pf-sheet-pic" dark={dark} light={light} alt=""
    // A banner loses its ends when it is cut to the frame, so it is shown whole.
    onLoad={(e) => { const i = e.currentTarget; i.toggleAttribute("data-wide", i.naturalWidth > i.naturalHeight * 2.15); }}
    onError={() => setFailed(true)} />;
}
