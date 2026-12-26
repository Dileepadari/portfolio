/**
 * The words and small rules behind the home page.
 *
 * Nothing here touches the network or the DOM, so every rule about what gets
 * written when the owner saves something can be tested on its own.
 *
 * @module home
 */

import type { Project, Skill } from "@/hooks/usePortfolioData";

/** The lines that have no table of their own. Kept in site_settings under `home`. */
export interface HomeText {
  line: string;
  about: string;
  a: string;
  d: string;
  k: string;
  /** One on each line, with who said it after a bar. One is picked for each visit. */
  quotes: string;
  letterTitle: string;
  letterLine: string;
  /** Project id to the name of its drawing, for the ones picked by hand. */
  drawings: Record<string, string>;
}

export const HOME_DEFAULTS: HomeText = {
  line: "Product engineer at Crustdata. Give me the problem, and I will find the side of me that fits it.",
  about:
    "I have been the person who builds it, the person who keeps it running, and the person who sits with users to see why it is not working for them. I like all three.",
  a: "I study how people work before I change it.",
  d: "I plan and build the parts people use.",
  k: "I keep it running when nobody is looking.",
  quotes: [
    "Simplicity is prerequisite for reliability. | Edsger W. Dijkstra",
    "The best way to predict the future is to invent it. | Alan Kay",
    "What I cannot create, I do not understand. | Richard Feynman",
    "Good design is as little design as possible. | Dieter Rams",
    "Controlling complexity is the essence of computer programming. | Brian Kernighan",
    "Talk is cheap. Show me the code. | Linus Torvalds",
    "Make it work, make it right, make it fast. | Kent Beck",
    "The details are not the details. They make the design. | Charles Eames",
    "Premature optimization is the root of all evil. | Donald Knuth",
  ].join("\n"),
  letterTitle: "What do you need taken on?",
  letterLine: "A job, a talk, or a problem nobody has claimed yet.",
  drawings: {},
};

export function homeText(saved: unknown): HomeText {
  const row = saved && typeof saved === "object" ? (saved as Partial<HomeText>) : {};
  return { ...HOME_DEFAULTS, ...row, drawings: { ...(row.drawings ?? {}) } };
}

/** One of the quotes, and who said it. Nothing when the list is empty. */
export function pickQuote(lines: string, chance = Math.random()): { text: string; who: string } | null {
  const all = lines.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter(([text]) => text);
  const one = all[Math.min(all.length - 1, Math.floor(chance * all.length))];
  return one ? { text: one[0]!, who: one[1] ?? "" } : null;
}

/** Some fields hold a little HTML (a <br />). This is the text without it. */
export function plainText(html: string | null | undefined): string {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(html.replace(/<br\s*\/?>/gi, " "), "text/html");
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

export function splitList(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && !seen.has(s.toLowerCase()) && !!seen.add(s.toLowerCase()));
}

export function joinWords(words: string[]): string {
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/* ---- order ---------------------------------------------------------- */

interface Ordered {
  id: string;
  order_index: number;
}

/**
 * The fewest writes that put rows in a new order.
 *
 * The numbers already in use are handed out again in the new order, so moving
 * one row past its neighbour writes two rows and leaves the rest alone. Where
 * two rows share a number the earlier one steps down by one, which keeps the
 * change to those rows instead of pushing everything after them along.
 */
export function orderWrites<T extends Ordered>(next: T[]): { id: string; order_index: number }[] {
  const used = next.map((r) => r.order_index).sort((a, b) => a - b);
  for (let i = used.length - 2; i >= 0; i--) used[i] = Math.min(used[i], used[i + 1] - 1);
  return next
    .map((r, i) => ({ id: r.id, order_index: used[i], was: r.order_index }))
    .filter((r) => r.order_index !== r.was)
    .map(({ id, order_index }) => ({ id, order_index }));
}

export function moved<T>(rows: T[], from: number, to: number): T[] {
  if (to < 0 || to >= rows.length || from === to) return rows;
  const next = [...rows];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** A number that sorts before everything already there. */
export function topOrder(rows: Ordered[]): number {
  return rows.length ? Math.min(...rows.map((r) => r.order_index)) - 1 : 0;
}

/* ---- skills --------------------------------------------------------- */

export interface SkillGroup {
  name: string;
  rows: Skill[];
}

export function groupSkills(skills: Skill[]): SkillGroup[] {
  const groups = new Map<string, Skill[]>();
  for (const s of [...skills].sort((a, b) => a.order_index - b.order_index)) {
    const rows = groups.get(s.category);
    if (rows) rows.push(s);
    else groups.set(s.category, [s]);
  }
  return [...groups].map(([name, rows]) => ({ name, rows }));
}

export interface SkillPlan {
  insert: Omit<Skill, "id">[];
  update: { id: string; patch: Partial<Skill>; before: Partial<Skill> }[];
  remove: Skill[];
}

/**
 * What saving one group of skills has to write.
 *
 * The group is edited as one comma list, but each skill is a row with its own
 * level and icon. A skill whose name is still in the list keeps its row, so
 * those are not lost by fixing a typo elsewhere in the list.
 */
export function planSkillGroup(rows: Skill[], name: string, list: string[], start: number): SkillPlan {
  const left = new Map(rows.map((r) => [r.skill_name.toLowerCase(), r]));
  const plan: SkillPlan = { insert: [], update: [], remove: [] };
  const slots = rows.map((r) => r.order_index).sort((a, b) => a - b);
  const last = slots.length ? slots[slots.length - 1] : start - 1;

  list.forEach((skill, i) => {
    const order_index = i < slots.length ? slots[i] : last + 1 + (i - slots.length);
    const row = left.get(skill.toLowerCase());
    if (!row) {
      plan.insert.push({ category: name, skill_name: skill, proficiency: 80, order_index });
      return;
    }
    left.delete(skill.toLowerCase());
    const next: Partial<Skill> = { category: name, skill_name: skill, order_index };
    const keys = (Object.keys(next) as (keyof Skill)[]).filter((k) => next[k] !== row[k]);
    if (keys.length) {
      plan.update.push({
        id: row.id,
        patch: Object.fromEntries(keys.map((k) => [k, next[k]])),
        before: Object.fromEntries(keys.map((k) => [k, row[k]])),
      });
    }
  });
  plan.remove = [...left.values()];
  return plan;
}

/* ---- projects ------------------------------------------------------- */

export const DRAWING_NAMES = [
  "Linked boxes", "Database", "Queue", "Network", "Building", "Website", "Phone", "Machine",
] as const;
export type DrawingName = (typeof DRAWING_NAMES)[number];

const DRAWING_HINTS: [RegExp, DrawingName][] = [
  [/workflow|graph/i, "Linked boxes"],
  [/\bdb\b|database|sql|storage engine/i, "Database"],
  [/queue|order|rabbitmq/i, "Queue"],
  [/campus|placement|school|college|library/i, "Building"],
];

const DRAWING_BY_CATEGORY: Record<string, DrawingName> = {
  "distributed systems": "Network",
  "systems programming": "Machine",
  "mobile development": "Phone",
  iot: "Machine",
  backend: "Queue",
  "ai/ml": "Linked boxes",
};

/** The drawing picked by hand, or the one that best fits what the project is. */
export function drawingFor(p: Pick<Project, "id" | "title" | "category" | "tagline">, picked: Record<string, string>): DrawingName {
  const own = picked[p.id] as DrawingName;
  if (DRAWING_NAMES.includes(own)) return own;
  const hintIn = (text: string) => DRAWING_HINTS.find(([re]) => re.test(text.replace(/([a-z])([A-Z])/g, "$1 $2")));
  const hint = hintIn(p.title) ?? hintIn(p.tagline ?? "");
  return hint?.[1] ?? DRAWING_BY_CATEGORY[(p.category ?? "").toLowerCase()] ?? "Website";
}

/**
 * The projects on the home page: the featured ones, topped up in order so the
 * grid is always full once the blank sheet is added.
 */
export function homeProjects(all: Project[]): Project[] {
  const sorted = [...all].sort((a, b) => a.order_index - b.order_index);
  const featured = sorted.filter((p) => p.featured);
  const size = featured.length > 5 ? 8 : 5;
  return [...featured, ...sorted.filter((p) => !p.featured)].slice(0, size);
}

export function slugFrom(title: string): string {
  return title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/* ---- writing -------------------------------------------------------- */

/** Where an article can be read, in words: "Medium", "Joomla magazine". */
export function sourceName(link: string | null | undefined): string {
  if (!link) return "On this site";
  try {
    const host = new URL(link).hostname.replace(/^www\./, "");
    if (host === "magazine.joomla.org") return "Joomla magazine";
    if (host.endsWith("medium.com")) return "Medium";
    return host;
  } catch {
    return "On this site";
  }
}

export function monthYear(date: string | null | undefined): string {
  if (!date) return "";
  const d = new Date(date);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}
