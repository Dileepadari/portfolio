import { describe, expect, it } from "vitest";
import { TALL, hang, leafSize, logoFor, signFor } from "./tech";
import { webAddress } from "./utils";

describe("the skill tree", () => {
  it("finds a logo however the skill is written", () => {
    const file = (n: string) => logoFor(n)?.split("/").pop()?.split(/[.?-]/)[0];
    expect(["Java Script", "C", "C++", "Next.js", "Git & GitHub Actions", "Dynatrace & OpenTelemetry", "Deno / Edge Functions", "Arduino / IoT Sensors", "Joomla! CMS", "PM2"].map(file))
      .toEqual(["javascript", "c", "cplusplus", "nextjs", "githubactions", "dynatrace", "denojs", "arduino", "joomla", "pm2"]);
  });
  it("does not make up a logo for what is not a product", () => {
    for (const [name, sign] of [["SQL", "data"], ["REST APIs", "api"], ["Human-Centered Design (HCD)", "people"], ["Usability Testing & HCI", "test"], ["Design Thinking", "idea"]]) {
      expect(logoFor(name!)).toBeUndefined();
      expect(signFor(name!)).toBe(sign);
    }
  });
  it("hangs every leaf once, inside the crown, with room around it", () => {
    for (const sizes of [[1], [3, 2], [9, 8, 8, 7, 7, 6, 4], Array(12).fill(6)]) {
      const leaves = hang(sizes), n = leaves.length;
      expect(n).toBe(sizes.reduce((a: number, b: number) => a + b, 0));
      const size = leafSize(n) / 100;
      leaves.forEach((a, i) => {
        expect(a.x > 0 && a.x < 1 && a.y > 0 && a.y < TALL).toBe(true);
        for (const b of leaves.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(size * 0.93);
      });
    }
  });
});

describe("a company's address", () => {
  it("is made whole, or dropped", () => {
    expect(["crustdata.com", " https://www.chubb.com/in ", "", "not one", "javascript:alert(1)"].map(webAddress)).toEqual(["https://crustdata.com/", "https://www.chubb.com/in", "", "", ""]);
  });
});
