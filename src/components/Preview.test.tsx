import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Preview } from "./Preview";

vi.mock("./PdfPages", () => ({ default: ({ name }: { name: string }) => <p>pages of {name}</p> }));
afterEach(cleanup);

describe("the preview", () => {
  const show = () => render(<><a href="https://a.dev/c.pdf" data-name="My certificate">See certificate</a><a href="https://a.dev/page">A page</a><Preview /></>);

  it("opens a document over the page, and goes back to the link when closed", async () => {
    show();
    const link = screen.getByText("See certificate");
    expect(fireEvent.click(link)).toBe(false); // the browser does not follow it
    expect(await screen.findByText("pages of My certificate")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Close"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(link));
  });
  it("stays out of the way of pages, and of opening in a new tab", () => {
    show();
    expect(fireEvent.click(screen.getByText("See certificate"), { metaKey: true })).toBe(true);
    screen.getByText("A page").addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(screen.getByText("A page"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
