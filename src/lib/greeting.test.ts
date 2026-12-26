import { expect, it } from "vitest";
import { greeting } from "./greeting";

it("greets by the time of day", () => {
  expect([0, 4, 5, 11, 12, 16, 17, 21, 22, 23].map(greeting)).toEqual([
    "Still up?", "Still up?", "Good morning", "Good morning", "Good afternoon", "Good afternoon", "Good evening", "Good evening", "Still up?", "Still up?",
  ]);
});
