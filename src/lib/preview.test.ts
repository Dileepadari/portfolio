import { describe, expect, it } from "vitest";
import { fileName, previewOf } from "./preview";

describe("what opens on the page itself", () => {
  const kind = (href: string) => previewOf(href)?.kind ?? null;
  it("shows images and PDFs, whatever follows the name", () => {
    expect(["https://a.dev/x.PNG", "https://a.dev/x.webp?v=2", "/assets/portfolio.pdf", "https://a.dev/c.pdf#page=2"].map(kind)).toEqual(["image", "image", "pdf", "pdf"]);
  });
  it("leaves pages alone", () => {
    expect(["https://codeforces.com/profile/someone", "/contact", "mailto:a@b.dev", "javascript:alert(1)//x.pdf", "https://a.dev/?file=x.pdf", "https://a.dev/x.docx"].map(kind)).toEqual(Array(6).fill(null));
  });
  it("gets the file behind GitHub's and Google's own pages", () => {
    expect(previewOf("https://github.com/me/site/blob/main/certs/one.pdf")).toMatchObject({ kind: "pdf", src: "https://raw.githubusercontent.com/me/site/main/certs/one.pdf" });
    expect(previewOf("https://drive.google.com/file/d/abc_1-2/view?usp=sharing")).toMatchObject({ kind: "frame", src: "https://drive.google.com/file/d/abc_1-2/preview" });
  });
  it("names the saved file", () => { expect(fileName("https://a.dev/f/My%20paper.pdf?x=1")).toBe("My paper.pdf"); });
});
