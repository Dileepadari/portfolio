/**
 * Which logo belongs to a skill, and where each one hangs on the tree.
 *
 * The logos are files in `assets/tech`, from Devicon (MIT) and Simple Icons
 * (CC0). They are trademarks of their owners and are shown as they come.
 *
 * @module home
 */

const FILES = import.meta.glob<string>("../assets/tech/*.svg", { eager: true, query: "?url&no-inline", import: "default" });
const LOGOS = Object.fromEntries(Object.entries(FILES).map(([path, url]) => [path.split("/").pop()!.replace(".svg", ""), url]));

/** Said another way in a list than in the file's name. First match wins. */
const NAMES: [RegExp, string][] = [
  [/github/i, "githubactions"], [/^git\b/i, "git"], [/type ?script/i, "typescript"], [/java ?script/i, "javascript"], [/c\+\+/i, "cplusplus"], [/^c$/i, "c"],
  [/bash|shell script|^shell/i, "bash"], [/next/i, "nextjs"], [/vue/i, "vuejs"], [/tailwind/i, "tailwindcss"], [/html/i, "html5"], [/css/i, "css3"],
  [/shadcn/i, "shadcnui"], [/radix/i, "radixui"], [/fast ?api/i, "fastapi"], [/node/i, "nodejs"], [/express/i, "express"], [/deno/i, "denojs"],
  [/postgres/i, "postgresql"], [/my ?sql/i, "mysql"], [/sqlite/i, "sqlite"], [/mongo/i, "mongodb"], [/dynatrace/i, "dynatrace"], [/telemetry/i, "opentelemetry"],
  [/vs ?code|visual studio code/i, "vscode"], [/apache/i, "apache"], [/graph ?ql/i, "graphql"], [/rabbit/i, "rabbitmq"],
];

export function logoFor(name: string): string | undefined {
  const said = NAMES.find(([re]) => re.test(name))?.[1];
  if (said && LOGOS[said]) return LOGOS[said];
  const words = name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const file = words.find((w) => w.length > 1 && LOGOS[w]);
  return file ? LOGOS[file] : undefined;
}

/** What a skill that is not a product is drawn as. */
export type Sign = "data" | "api" | "people" | "test" | "idea";
export function signFor(name: string): Sign | undefined {
  if (/\bsql\b|database/i.test(name)) return "data";
  if (/\bapis?\b|rest\b/i.test(name)) return "api";
  if (/human|people|user.?cent/i.test(name)) return "people";
  if (/usab|test|research|hci/i.test(name)) return "test";
  if (/think|design|idea/i.test(name)) return "idea";
  return undefined;
}

/** How tall the crown is for its width. */
export const TALL = 0.94;
/** A logo's size in hundredths of the width: big enough to press, small enough not to touch the next. */
export const leafSize = (n: number) => Math.min(13.5, 68 / Math.sqrt(Math.max(1, n)));

export interface Leaf { x: number; y: number; group: number; i: number }

/**
 * Hangs the logos in a round crown, each group on a bough of its own.
 *
 * The places are a sunflower's, which fills a circle evenly however many there
 * are. Walking round from the trunk hands each group the places next to each
 * other. Everything is in shares of the crown's width, so it fits any screen.
 */
export function hang(sizes: number[], tall = TALL): Leaf[] {
  const n = sizes.reduce((a, b) => a + b, 0);
  const turn = Math.PI * (3 - Math.sqrt(5));
  const places = Array.from({ length: n }, (_, k) => {
    const r = n === 1 ? 0 : Math.sqrt((k + 0.6) / n);
    return { x: Math.cos(k * turn) * r, y: Math.sin(k * turn) * r };
  });
  // From straight down, up the left side, over the top and down the right.
  const round = (p: { x: number; y: number }) => (Math.atan2(p.y, p.x) - Math.PI / 2 + Math.PI * 4) % (Math.PI * 2);
  places.sort((a, b) => round(a) - round(b));
  const leaves: Leaf[] = [];
  let at = 0;
  sizes.forEach((size, group) => {
    for (let i = 0; i < size; i++) {
      const p = places[at++]!;
      leaves.push({ x: 0.5 + p.x * 0.44, y: (0.5 + p.y * 0.44) * tall, group, i });
    }
  });
  return leaves;
}
