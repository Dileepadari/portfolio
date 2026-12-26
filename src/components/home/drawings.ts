/**
 * Line drawings for the project sheets, blades for the skills tool, and the
 * textures of the ground. All plain SVG paths.
 *
 * @module home
 */
import type { DrawingName } from "@/lib/homeContent";

/** The drawing, then its measuring line. Drawn in a 400 by 190 box. */
export const DRAWINGS: Record<DrawingName, [string, string]> = {
  "Linked boxes": ["M50 40h80v40H50zM160 110h80v40h-80zM270 40h80v40h-80zM130 60h140M90 80v50h70M240 130h70V80", "M50 22h80M50 16v12M130 16v12"],
  Database: ["M130 50a70 18 0 1 0 140 0a70 18 0 1 0 -140 0v90a70 18 0 0 0 140 0V50M130 80a70 18 0 0 0 140 0M130 110a70 18 0 0 0 140 0", "M300 50v90M294 50h12M294 140h12"],
  Queue: ["M60 70h60v50H60zM170 25h60v40h-60zM170 75h60v40h-60zM170 125h60v40h-60zM280 70h60v50h-60zM120 95h50M120 95l50-50M120 95l50 50M230 45l50 50M230 95h50M230 145l50-50", "M60 140h60M60 134v12M120 134v12"],
  Network: ["M170 25h60v40h-60zM50 120h60v40H50zM170 120h60v40h-60zM290 120h60v40h-60zM200 65v55M200 92H80v28M200 92h120v28", "M50 176h300M50 170v12M350 170v12"],
  Building: ["M110 160V90l90-50l90 50v70zM180 160v-40h40v40M130 100h30v24h-30zM240 100h30v24h-30zM200 40V16h26v12h-26", "M110 176h180M110 170v12M290 170v12"],
  Website: ["M90 30h220v130H90zM90 58h220M104 44h.1M118 44h.1M132 44h.1M110 78h80v62h-80zM210 82h80M210 102h80M210 122h50", "M328 30v130M322 30h12M322 160h12"],
  Phone: ["M160 20h80a10 10 0 0 1 10 10v130a10 10 0 0 1 -10 10h-80a10 10 0 0 1 -10 -10V30a10 10 0 0 1 10 -10zM150 44h100M150 142h100M194 156h12", "M272 20v150M266 20h12M266 170h12"],
  Machine: ["M140 50h120v90H140zM165 72h70v46h-70zM160 50V28M200 50V28M240 50V28M160 140v22M200 140v22M240 140v22M140 75h-24M140 115h-24M260 75h24M260 115h24", "M140 178h120M140 172v12M260 172v12"],
};

/** Each blade and the line engraved on it, pointing up from its hinge. */
export const BLADES: [string, string][] = [
  ["M-24 0V-250Q-20 -296 24 -310V0z", "M-10 -40V-236"],
  ["M-20 0V-226H-44V-300H44V-226H20V0z", "M-26 -284V-262M-9 -284V-262M9 -284V-262M26 -284V-262"],
  ["M-20 0V-226L-30 -262V-316H30V-262L20 -226V0z", "M0 -60V-210"],
  ["M-20 0V-214C-60 -236 -58 -300 -24 -318V-268H24V-318C58 -300 60 -236 20 -214V0z", "M0 -50V-190"],
  ["M-20 0V-290L20 -314V0z", "M20 -40l-14 8M20 -70l-14 8M20 -100l-14 8M20 -130l-14 8M20 -160l-14 8M20 -190l-14 8M20 -220l-14 8M20 -250l-14 8"],
  ["M-14 0V-196C-50 -204 -56 -262 -14 -282C28 -300 58 -262 44 -230L22 -238C28 -258 8 -268 -6 -258C-26 -246 -20 -222 14 -218V0z", "M0 -40V-180"],
];

/** Repeating marks for each kind of ground, in a 180 by 120 tile. */
export const GROUND = [
  "M20 34v-16M62 52v-20M104 30v-14M150 48v-22M36 100v-22M84 112v-16M126 94v-20M168 110v-14",
  "M0 20h70M94 20h86M34 60h100M156 60h24M0 60h12M0 100h54M78 100h102",
  "M22 30a16 10 0 1 0 32 0a16 10 0 1 0 -32 0M104 22a11 8 0 1 0 22 0a11 8 0 1 0 -22 0M70 82a20 13 0 1 0 40 0a20 13 0 1 0 -40 0M146 84a9 7 0 1 0 18 0a9 7 0 1 0 -18 0",
  "M20 24h.1M66 12h.1M112 34h.1M158 18h.1M40 62h.1M88 70h.1M136 64h.1M16 98h.1M64 106h.1M112 100h.1M162 94h.1",
  "M10 20l26 18l-8 22l24 16M96 10l14 24l28 4M120 80l-18 14l10 20M150 60l20 12",
  "M50 58a4 4 0 0 1 8 0a9 9 0 0 1 -18 0a14 14 0 0 1 28 0a20 20 0 0 1 -39 5M140 100l10-24l10 24M150 76v28",
];

/** The wavy top of layer `n`, across a 1440 by 40 box. */
export function groundEdge(n: number): string {
  let d = "M0 41";
  for (let x = 0; x <= 1440; x += 16) {
    d += `L${x} ${(16 + 9 * Math.sin(x / 170 + n * 1.9) + 5 * Math.sin(x / 67 + n * 2.7)).toFixed(1)}`;
  }
  return `${d}L1440 41z`;
}

export const GRASS = Array.from({ length: 120 }, (_, i) => {
  const x = i * 12 + ((i * 7) % 5);
  const y = 24 + 9 * Math.sin(x / 170) + 5 * Math.sin(x / 67);
  return `M${x} ${y.toFixed(1)}l${4 + (i % 3)} ${-14 - ((i * 5) % 9)}l5 ${15 + ((i * 5) % 9)}z`;
}).join("");

export const ROSETTE = `${Array.from({ length: 48 }, (_, i) => {
  const a = (i * Math.PI) / 24;
  const r = i % 2 ? 54 : 62;
  return `${i ? "L" : "M"}${(85 + r * Math.cos(a)).toFixed(1)} ${(126 + r * Math.sin(a)).toFixed(1)}`;
}).join("")}z`;
