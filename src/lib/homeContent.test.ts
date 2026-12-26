import { describe, expect, it } from "vitest";
import type { Project, Skill } from "@/hooks/usePortfolioData";
import {
  HOME_DEFAULTS, drawingFor, groupSkills, homeProjects, homeText, monthYear, moved, orderWrites, pickQuote, planSkillGroup,
  plainText, slugFrom, sourceName, splitList, topOrder,
} from "./homeContent";

const row = (id: string, order_index: number) => ({ id, order_index });
const skill = (id: string, skill_name: string, order_index: number, category = "Languages"): Skill => ({ id, skill_name, category, proficiency: 95, order_index });
const project = (id: string, order_index: number, featured = false, title = id) => ({ id, title, order_index, featured, category: "backend" }) as Project;

describe("orderWrites", () => {
  it("writes only the two rows that swapped", () => {
    const rows = [row("a", 1), row("b", 4), row("c", 9)];
    expect(orderWrites(moved(rows, 0, 1))).toEqual([row("b", 1), row("a", 4)]);
  });

  it("writes nothing when the order did not change", () => {
    expect(orderWrites([row("a", 0), row("b", 1)])).toEqual([]);
  });

  it("settles a shared number without renumbering everything after it", () => {
    const rows = [row("a", 0), row("b", 0), row("c", 1), row("d", 2)];
    const writes = orderWrites(moved(rows, 0, 1));
    expect(writes).toEqual([row("b", -1)]);
  });

  it("leaves the list alone when a move would fall off the end", () => {
    const rows = [row("a", 0), row("b", 1)];
    expect(moved(rows, 0, -1)).toBe(rows);
    expect(moved(rows, 1, 2)).toBe(rows);
  });

  it("puts new rows first", () => {
    expect(topOrder([row("a", 3), row("b", 7)])).toBe(2);
    expect(topOrder([])).toBe(0);
  });
});

describe("planSkillGroup", () => {
  const rows = [skill("1", "Python", 1), skill("2", "Rust", 2), skill("3", "PHP", 3)];

  it("keeps the row of a skill that is still listed", () => {
    const plan = planSkillGroup(rows, "Languages", ["Python", "Go", "PHP"], 10);
    expect(plan.insert.map((s) => s.skill_name)).toEqual(["Go"]);
    expect(plan.remove.map((s) => s.id)).toEqual(["2"]);
    expect(plan.update).toEqual([]);
  });

  it("renames a group by changing only the category", () => {
    const plan = planSkillGroup(rows, "Code", ["Python", "Rust", "PHP"], 10);
    expect(plan.insert).toEqual([]);
    expect(plan.remove).toEqual([]);
    expect(plan.update.map((u) => u.patch)).toEqual([{ category: "Code" }, { category: "Code" }, { category: "Code" }]);
    expect(plan.update[0].before).toEqual({ category: "Languages" });
  });

  it("numbers a new group from where the others end", () => {
    expect(planSkillGroup([], "Design", ["Figma", "Research"], 50).insert.map((s) => s.order_index)).toEqual([50, 51]);
  });

  it("groups by the first skill of each kind", () => {
    const mixed = [skill("9", "React", 5, "Front end"), ...rows];
    expect(groupSkills(mixed).map((g) => g.name)).toEqual(["Languages", "Front end"]);
  });
});

describe("home projects", () => {
  it("shows the featured ones first and fills the row", () => {
    const all = Array.from({ length: 9 }, (_, i) => project(`p${i}`, i, i === 4 || i === 7));
    expect(homeProjects(all).map((p) => p.id)).toEqual(["p4", "p7", "p0", "p1", "p2"]);
  });

  it("makes room for a second row when many are featured", () => {
    expect(homeProjects(Array.from({ length: 12 }, (_, i) => project(`p${i}`, i, true)))).toHaveLength(8);
  });

  it("picks a drawing from the name, unless one was chosen", () => {
    expect(drawingFor(project("a", 0, false, "RookDB"), {})).toBe("Database");
    expect(drawingFor(project("a", 0, false, "RookDB"), { a: "Phone" })).toBe("Phone");
    expect(drawingFor(project("a", 0, false, "RookDB"), { a: "Nonsense" })).toBe("Database");
  });
});

describe("words", () => {
  it("uses the defaults until something is saved, and survives a bad value", () => {
    expect(homeText(undefined)).toEqual(HOME_DEFAULTS);
    expect(homeText("oops")).toEqual(HOME_DEFAULTS);
    expect(homeText({ line: "Hi" }).line).toBe("Hi");
  });

  it("picks a quote, with or without a name, and copes with none", () => {
    const lines = "One. | Ada\n\n  Two.  \n";
    expect([0, 0.99, 1].map((c) => pickQuote(lines, c))).toEqual([{ text: "One.", who: "Ada" }, { text: "Two.", who: "" }, { text: "Two.", who: "" }]);
    expect(pickQuote(" \n")).toBeNull();
    expect(HOME_DEFAULTS.quotes.split("\n").every((q) => /^[^|]+ \| [^|]+$/.test(q))).toBe(true);
  });

  it("reads the text out of saved HTML", () => {
    expect(plainText("One<br />two <b>three</b>")).toBe("One two three");
    expect(plainText(null)).toBe("");
  });

  it("splits a list without repeats or blanks", () => {
    expect(splitList("Go, , go,Rust ,")).toEqual(["Go", "Rust"]);
  });

  it("names where an article lives", () => {
    expect(sourceName("https://magazine.joomla.org/x")).toBe("Joomla magazine");
    expect(sourceName("https://medium.com/p/1")).toBe("Medium");
    expect(sourceName(null)).toBe("On this site");
    expect(sourceName("not a link")).toBe("On this site");
  });

  it("writes dates and slugs plainly", () => {
    expect(monthYear("2025-09-21T12:00:00Z")).toBe("September 2025");
    expect(monthYear("nonsense")).toBe("");
    expect(slugFrom("Joomla! Workflow Editor")).toBe("joomla-workflow-editor");
  });
});
