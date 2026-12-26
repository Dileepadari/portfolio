import { useLayoutEffect, useRef, useState } from "react";

/** How many columns a grid has right now, so a short list can stop at the end of a row. */
export function useColumns<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [columns, setColumns] = useState(fallback);
  // No list of what to watch: the grid is only there once its rows have loaded.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const count = () => setColumns(getComputedStyle(el).gridTemplateColumns.split(" ").filter((w) => w.endsWith("px")).length || fallback);
    count();
    const look = new ResizeObserver(count);
    look.observe(el);
    return () => look.disconnect();
  });
  return [ref, columns] as const;
}
