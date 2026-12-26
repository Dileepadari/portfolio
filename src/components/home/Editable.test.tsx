import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AddNew, Editable } from "./Editable";

const owner = vi.hoisted(() => ({ editing: true, done: vi.fn() }));
vi.mock("@/hooks/useOwner", () => ({ useOwner: () => owner }));

const fields = [{ key: "company", label: "Company", required: true }, { key: "role", label: "Role" }];
const values = { company: "Crustdata", role: "Engineer" };

beforeEach(() => { owner.editing = true; });

describe("Editable", () => {
  it("shows nothing to visitors", () => {
    owner.editing = false;
    const { container } = render(<><Editable name="Crustdata" fields={fields} values={values} onSave={vi.fn()} /><AddNew label="Add" fields={fields} onSave={vi.fn()} /></>);
    expect(container).toBeEmptyDOMElement();
  });

  it("saves what was typed, trimmed, and closes", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<Editable name="Crustdata" fields={fields} values={values} onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit Crustdata" }));
    const role = screen.getByLabelText("Role");
    await userEvent.clear(role);
    await userEvent.type(role, " Lead ");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith({ company: "Crustdata", role: "Lead" });
    await waitFor(() => expect(screen.queryByLabelText("Role")).toBeNull());
  });

  it("will not save without a required field", async () => {
    const onSave = vi.fn();
    render(<AddNew label="Add a layer" fields={fields} onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: "Add a layer" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("alert")).toHaveTextContent('Fill in "Company" first.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it("keeps the form and what was typed when saving fails", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("Email must be an email address."));
    render(<Editable name="Crustdata" fields={fields} values={values} onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit Crustdata" }));
    await userEvent.type(screen.getByLabelText("Role"), "!");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Email must be an email address."));
    expect(screen.getByLabelText("Role")).toHaveValue("Engineer!");
  });

  it("asks before deleting", async () => {
    const onRemove = vi.fn().mockResolvedValue(undefined);
    render(<Editable name="Crustdata" fields={fields} values={values} onSave={vi.fn()} onRemove={onRemove} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit Crustdata" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onRemove).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Press Delete again");
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
