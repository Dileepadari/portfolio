import { describe, expect, it } from "vitest";
import { LETTERS, surfaceCells } from "./solid";

/** Which cells of each letter some part of the solid covers, seen from its side. */
function coverage(n: number) {
  const cells = surfaceCells(n);
  const seen = [new Set<number>(), new Set<number>(), new Set<number>()];
  for (let i = 0; i < cells.length; i += 7) {
    const [x, y, u] = [cells[i], cells[i + 1], cells[i + 2]];
    seen[0].add(x * n + y);
    seen[1].add(u * n + y);
    seen[2].add(x * n + u);
  }
  return seen.map((s, l) => {
    let want = 0;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (LETTERS[l]((a + 0.5) / n, (b + 0.5) / n)) want++;
    return s.size / want;
  });
}

describe("the ADK solid", () => {
  it("still reads as D, A and K from its three sides", () => {
    for (const share of coverage(60)) {
      expect(share).toBeGreaterThan(0.985);
      expect(share).toBeLessThanOrEqual(1);
    }
  });
});
