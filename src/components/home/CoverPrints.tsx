/**
 * What fills the sides of the cover on a big screen: four of the owner's own
 * projects, as photo prints taped up around the portrait. Two on each side, the
 * right side a mirror of the left.
 *
 * Smaller screens have no room for them, so there they are not even fetched.
 *
 * @module home
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ThemedImage } from "@/components/ThemedImage";
import { useProjects } from "@/hooks/usePortfolioData";
import { homeProjects, plainText } from "@/lib/homeContent";

const ROOM = "(min-width: 1180px)";

function useRoom() {
  const [room, setRoom] = useState(() => window.matchMedia?.(ROOM).matches ?? false);
  useEffect(() => {
    const look = window.matchMedia?.(ROOM);
    if (!look) return;
    const tell = () => setRoom(look.matches);
    look.addEventListener("change", tell);
    return () => look.removeEventListener("change", tell);
  }, []);
  return room;
}

function Prints() {
  const { data } = useProjects();
  const works = homeProjects(data).filter((p) => p.slug && (p.image_url || p.images?.[0])).slice(0, 4);
  if (works.length < 4) return null; // an odd one out would look like a mistake
  return (
    <>
      {[works.slice(0, 2), works.slice(2)].map((pair, side) => (
        <div key={side} className={`pf-prints pf-prints-${side ? "right" : "left"}`}>
          {/* The same ink as the strokes in the drawing. */}
          <svg viewBox="0 0 120 80" aria-hidden="true"><path d="M8 20C38 2 78 8 104 46" /><path d="M106 22L105 48L80 44" /></svg>
          {pair.map((p) => (
            <Link key={p.id} to={`/projects/${p.slug}`} className="pf-print" title={plainText(p.title)}>
              <ThemedImage dark={p.image_url || p.images?.[0]} light={p.image_url_light || p.images_light?.[0]} alt="" eager />
              <span>{plainText(p.title).replace(/\s*\(.*\)$/, "")}</span>
            </Link>
          ))}
        </div>
      ))}
    </>
  );
}

export function CoverPrints() {
  return useRoom() ? <Prints /> : null;
}
