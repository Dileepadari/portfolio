/**
 * The projects page category filter.
 *
 * Every assertion about a false positive below describes something the old
 * filter actually did. It never read `project.category`: it substring matched
 * the selected tab against each tag and against the description, in both
 * directions. The visible symptom was tabs that looked empty while the data
 * behind them was complete, which is what prompted this.
 */

import { describe, expect, it } from "vitest";
import { categoriesInUse, matchesCategory, projectCategories } from "./projectCategories";

const project = (category: string | null, extra: Record<string, unknown> = {}) => ({
  category,
  ...extra,
});

describe("matchesCategory", () => {
  it("matches a project filed under that category", () => {
    expect(matchesCategory(project("iot"), "iot")).toBe(true);
  });

  it("does not match a project filed under another one", () => {
    expect(matchesCategory(project("web development"), "iot")).toBe(false);
  });

  it("puts everything under all", () => {
    expect(matchesCategory(project("iot"), "all")).toBe(true);
    expect(matchesCategory(project(null), "all")).toBe(true);
  });

  it("shows an uncategorised project only under all", () => {
    expect(matchesCategory(project(null), "web development")).toBe(false);
    expect(matchesCategory(project(""), "web development")).toBe(false);
  });

  it("ignores case on the stored value", () => {
    expect(matchesCategory(project("IoT"), "iot")).toBe(true);
  });

  // The two failure modes of the filter this replaced.

  it("does not file a project by what its description happens to mention", () => {
    // `description.includes("backend")` was enough to pull a project onto the
    // Backend tab, and most of these descriptions are a paragraph of prose.
    const p = project("web development", {
      description: "A React dashboard with a FastAPI backend and a Postgres database.",
    });
    expect(matchesCategory(p, "backend")).toBe(false);
  });

  it("does not file a project by a fragment of one of its tags", () => {
    // `selectedCategory.includes(tag)` matched any tag that was a substring of
    // the tab, so a tag of "ai" landed the project on AI / ML and "web" landed
    // it on Web Development.
    const withAi = project("creative coding", { tags: ["ai", "svg"] });
    expect(matchesCategory(withAi, "ai/ml")).toBe(false);

    const withWeb = project("iot", { tags: ["web", "esp32"] });
    expect(matchesCategory(withWeb, "web development")).toBe(false);
  });

  it("does not need a matching tag to find a correctly filed project", () => {
    // The reason the tabs looked empty: a project filed under `iot` appeared
    // there only if a tag or the prose also said "iot".
    const p = project("iot", {
      tags: ["Flask", "ESP32", "ThingSpeak"],
      description: "Six sensors publish over MQTT and each reading is judged.",
    });
    expect(matchesCategory(p, "iot")).toBe(true);
  });
});

describe("categoriesInUse", () => {
  it("returns all plus only the categories something is filed under", () => {
    const projects = [project("iot"), project("web development"), project("iot")];
    expect(categoriesInUse(projects)).toEqual(["all", "web development", "iot"]);
  });

  it("keeps the vocabulary's order rather than the data's", () => {
    // So the tab strip does not reshuffle when a project is recategorised.
    const projects = [project("ai/ml"), project("backend"), project("web development")];
    expect(categoriesInUse(projects)).toEqual([
      "all",
      "web development",
      "backend",
      "ai/ml",
    ]);
  });

  it("drops a category nothing uses", () => {
    // game development, hardware and extension development were all rendering
    // as tabs that could only ever say "no projects found".
    expect(categoriesInUse([project("iot")])).not.toContain("game development");
  });

  it("ignores a category not in the vocabulary", () => {
    // A stored value with no tab is still reachable under All; inventing a tab
    // for it would put a category in the filter that the editor cannot pick.
    expect(categoriesInUse([project("quantum computing")])).toEqual(["all"]);
  });

  it("survives an empty or uncategorised set", () => {
    expect(categoriesInUse([])).toEqual(["all"]);
    expect(categoriesInUse([project(null), project("")])).toEqual(["all"]);
  });

  it("only ever returns values the vocabulary knows", () => {
    const projects = projectCategories.map((c) => project(c));
    for (const c of categoriesInUse(projects)) {
      expect(projectCategories).toContain(c);
    }
  });
});
