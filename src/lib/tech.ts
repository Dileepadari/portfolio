/**
 * Which logo belongs to a skill, and where each one hangs on the tree.
 *
 * The logos are files in `assets/tech`, from Devicon (MIT) and Simple Icons
 * (CC0). They are trademarks of their owners and are shown as they come.
 *
 * @module home
 */

const FILES = import.meta.glob<string>("../assets/tech/*.svg", { eager: true, query: "?url&no-inline", import: "default" });
export const LOGOS = Object.fromEntries(Object.entries(FILES).map(([path, url]) => [path.split("/").pop()!.replace(".svg", ""), url]));

/** Said another way in a list than in the file's name. First match wins, so the narrow ones come first. */
export const NAMES: [RegExp, string][] = [
  [/github action/i, "githubactions"], [/github/i, "github"], [/^git\b/i, "git"], [/type ?script|^ts$/i, "typescript"], [/java ?script|^js$/i, "javascript"],
  [/c\+\+/i, "cplusplus"], [/c#|c ?sharp/i, "csharp"], [/f#/i, "fsharp"], [/objective.?c/i, "objectivec"], [/^c( programming| language)?$/i, "c"],
  [/^go(lang)?\b|\bgolang\b/i, "go"], [/^r( programming| language)?$/i, "r"], [/power ?shell/i, "powershell"], [/bash|shell script|^shell/i, "bash"], [/web ?assembly/i, "wasm"],
  [/\bnext\b|next\.?js/i, "nextjs"], [/nuxt/i, "nuxtjs"], [/nest\.?js/i, "nestjs"], [/\bvue\b|vue\.?js/i, "vuejs"], [/react native/i, "reactnative"], [/react router/i, "reactrouter"], [/solid\.?js/i, "solidjs"],
  [/three\.?js/i, "threejs"], [/\bd3\b/i, "d3js"], [/chart\.?js/i, "chartjs"], [/tailwind/i, "tailwindcss"], [/scss/i, "sass"], [/html/i, "html5"], [/\bcss/i, "css3"],
  [/shadcn/i, "shadcnui"], [/radix/i, "radixui"], [/material ?ui|^mui$/i, "materialui"], [/ant design|^antd$/i, "antdesign"], [/chakra/i, "chakraui"],
  [/fast ?api/i, "fastapi"], [/node\b|node\.?js/i, "nodejs"], [/express/i, "express"], [/deno/i, "denojs"], [/socket\.?io/i, "socketio"],
  [/\.net core/i, "dotnetcore"], [/\.net\b|dot ?net/i, "dot-net"], [/^spring\b/i, "spring"], [/ruby on rails/i, "rails"], [/apollo/i, "apollographql"], [/open ?api/i, "openapi"],
  [/postgres/i, "postgresql"], [/sql server|ms ?sql|t-sql/i, "microsoftsqlserver"], [/my ?sql/i, "mysql"], [/sqlite/i, "sqlite"], [/mongoose/i, "mongoose"], [/mongo/i, "mongodb"], [/dynamo/i, "dynamodb"], [/elastic/i, "elasticsearch"],
  [/kafka/i, "apachekafka"], [/spark/i, "apachespark"], [/airflow/i, "apacheairflow"], [/cassandra/i, "cassandra"], [/hadoop/i, "hadoop"], [/maven/i, "maven"], [/tomcat/i, "tomcat"], [/apache/i, "apache"],
  [/cloudflare workers/i, "cloudflareworkers"], [/\baws\b|amazon/i, "amazonwebservices"], [/google cloud|\bgcp\b/i, "googlecloud"], [/kubernetes|\bk8s\b/i, "kubernetes"], [/argo/i, "argocd"], [/traefik/i, "traefikproxy"],
  [/dynatrace/i, "dynatrace"], [/telemetry/i, "opentelemetry"], [/scikit|sklearn/i, "scikitlearn"], [/hugging ?face/i, "huggingface"], [/cypress/i, "cypressio"],
  [/vs ?code|visual studio code/i, "vscode"], [/visual studio/i, "visualstudio"], [/visual basic|vb\.net/i, "visualbasic"], [/android studio/i, "androidstudio"], [/jetpack/i, "jetpackcompose"], [/unreal/i, "unrealengine"],
  [/graph ?ql/i, "graphql"], [/rabbit/i, "rabbitmq"], [/after effects/i, "aftereffects"], [/premiere/i, "premierepro"], [/adobe xd/i, "xd"], [/windows/i, "windows11"], [/arch linux/i, "archlinux"], [/red ?hat/i, "redhat"], [/raspberry/i, "raspberrypi"],
];
/** These are everyday words too ("data processing"), so they only count when they are the whole name. */
const ALONE = new Set(["less", "crystal", "unity", "vault", "helm", "consul", "ghost", "sketch", "phoenix", "remix", "ember", "ionic", "spring", "go", "swift", "express", "apple", "railway", "composer", "expo", "slack", "notion", "eclipse", "oracle"]);

export function logoFor(name: string): string | undefined {
  const whole = LOGOS[name.toLowerCase().replace(/[^a-z0-9]+/g, "")];
  if (whole && !/[+#]/.test(name)) return whole;
  const said = NAMES.find(([re]) => re.test(name))?.[1];
  if (said && LOGOS[said]) return LOGOS[said];
  const words = name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const file = words.find((w) => w.length > 1 && !ALONE.has(w) && LOGOS[w]);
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
