/**
 * The category vocabulary, shared by the projects filter and the editor.
 *
 * One list, so a category can never be selectable in the editor but missing
 * from the filter that is supposed to find it.
 *
 * It also has to cover what is already stored. Seven projects carried
 * categories this list did not know - backend, systems programming, developer
 * tools, creative coding, ai/ml - and a value that is absent here has no tab on
 * the projects page and no option in the editor, so those projects were
 * reachable only under "All" and their category could not be re-picked once
 * changed. Add the value here before storing a new one.

 * "machine learning" was listed and used by nothing, while every model that
 * category describes is stored as "ai/ml" - two tabs, one of them always
 * empty. Only the value the data actually uses is listed.
 */
export const projectCategories = [
  "all",
  "web development",
  "backend",
  "mobile development",
  "extension development",
  "distributed systems",
  "systems programming",
  "developer tools",
  "hardware",
  "iot",
  "ai/ml",
  "creative coding",
  "game development"
];

/**
 * Does this project belong under `category`?
 *
 * It reads `project.category`, which sounds obvious and was not what the page
 * did. The filter used to ignore the column entirely and instead substring
 * match the selected tab against every tag and against the description, in
 * both directions:
 *
 *   tag.includes(category) || category.includes(tag) || description.includes(category)
 *
 * That is wrong twice over. A project filed under `iot` appeared on the IoT tab
 * only if some tag or its prose happened to contain the word, so most tabs
 * looked empty while the data behind them was complete - all 47 projects have a
 * category. And `category.includes(tag)` matches on any fragment, so a tag of
 * "ai" pulled a project onto "ai/ml" and the word "backend" anywhere in a
 * paragraph of description was enough to file it under Backend.
 *
 * Exact match on the stored value. The vocabulary above is the only thing that
 * decides what a category means, which is the point of having it.
 */
export function matchesCategory(
  project: { category?: string | null },
  category: string
): boolean {
  if (category === "all") return true;
  return (project.category ?? "").toLowerCase() === category.toLowerCase();
}

/**
 * The tabs worth rendering: "all", then every category something is filed
 * under, in the vocabulary's order.
 *
 * A tab that can only ever say "no projects found" is noise, and three of them
 * were showing - extension development, hardware and game development - because
 * the list is the editor's vocabulary rather than a description of the data.
 * The editor still offers all of them, so filing the first hardware project
 * makes its tab appear on its own.
 */
export function categoriesInUse(projects: Array<{ category?: string | null }>): string[] {
  const used = new Set(
    projects.map((p) => (p.category ?? "").toLowerCase()).filter(Boolean)
  );
  return projectCategories.filter((c) => c === "all" || used.has(c));
}

const SHORT_NAMES: Record<string, string> = {
  "web development": "Web", "mobile development": "Mobile", "extension development": "Extensions",
  "distributed systems": "Distributed systems", "systems programming": "Systems", "developer tools": "Developer tools",
  "game development": "Games", "creative coding": "Creative coding", iot: "IoT", "ai/ml": "AI and ML",
};

/** A category the way a person would write it. */
export function categoryLabel(category: string): string {
  return SHORT_NAMES[category.toLowerCase()] ?? category.charAt(0).toUpperCase() + category.slice(1);
}
