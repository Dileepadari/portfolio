/**
 * Editing something where it stands: a row of small buttons, and a form that
 * opens in the same place.
 *
 * @module home
 */

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, type LucideIcon } from "lucide-react";
import { ImageUploadField } from "@/components/ImageUploadField";
import { useOwner } from "@/hooks/useOwner";

export type Values = Record<string, string | boolean>;

export interface Field {
  key: string;
  label: string;
  kind?: "text" | "long" | "date" | "check" | "pick" | "image" | "file";
  options?: readonly string[];
  required?: boolean;
  hint?: string;
  rows?: number;
}

/** A small round button with a picture. Its name shows on hover and is read out. */
export function IconButton({ icon: Icon, label, solid, danger, onClick, disabled }: {
  icon: LucideIcon; label: string; solid?: boolean; danger?: boolean; onClick?: () => void; disabled?: boolean;
}) {
  return (
    <button type="button" className={`pf-icon ${solid ? "pf-icon-solid" : ""} ${danger ? "pf-icon-danger" : ""}`}
      aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      <Icon aria-hidden="true" />
    </button>
  );
}

interface FormProps {
  fields: Field[];
  values: Values;
  onSave: (v: Values) => Promise<void>;
  onClose: () => void;
  onRemove?: () => Promise<void>;
}

const message = (e: unknown) => (e instanceof Error ? e.message : "That did not save. Try again.");

function EditForm({ fields, values, onSave, onClose, onRemove }: FormProps) {
  const id = useId();
  const [v, setV] = useState<Values>(values);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [error, setError] = useState("");
  const set = (key: string, value: string | boolean) => setV((old) => ({ ...old, [key]: value }));

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await work();
      onClose();
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const empty = fields.find((f) => f.required && !String(v[f.key] ?? "").trim());
    if (empty) { setError(`Fill in "${empty.label}" first.`); return; }
    const clean = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === "string" ? x.trim() : x]));
    void run(() => onSave(clean));
  };

  const remove = () => {
    if (!sure) {
      setSure(true);
      setError("This takes it off your site. Press Delete again if you are sure.");
      return;
    }
    if (onRemove) void run(onRemove);
  };

  return (
    <form className="pf-form" onSubmit={submit} noValidate onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <div className="pf-form-grid">
        {fields.map((f, i) => {
          const fid = `${id}-${f.key}`;
          const text = String(v[f.key] ?? "");
          if (f.kind === "image" || f.kind === "file") {
            return (
              <div key={f.key} className="pf-field pf-field-wide">
                <span className="pf-label">{f.label}</span>
                <ImageUploadField value={text} onChange={(url) => set(f.key, url)} fileType={f.kind === "image" ? "images" : "documents"} />
              </div>
            );
          }
          if (f.kind === "check") {
            return (
              <label key={f.key} className="pf-field pf-check">
                <input type="checkbox" checked={!!v[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
                <span>{f.label}</span>
              </label>
            );
          }
          return (
            <div key={f.key} className={`pf-field ${f.kind === "long" ? "pf-field-wide" : ""}`}>
              <label className="pf-label" htmlFor={fid}>{f.label}</label>
              {f.kind === "long" ? (
                <textarea id={fid} rows={f.rows ?? 3} value={text} autoFocus={i === 0} onChange={(e) => set(f.key, e.target.value)} />
              ) : f.kind === "pick" ? (
                <select id={fid} value={text} onChange={(e) => set(f.key, e.target.value)}>
                  {f.options?.map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : (
                <input id={fid} type={f.kind === "date" ? "date" : "text"} value={text} autoFocus={i === 0} onChange={(e) => set(f.key, e.target.value)} />
              )}
              {f.hint && <small>{f.hint}</small>}
            </div>
          );
        })}
      </div>
      <p role="alert" className="pf-form-error">{error}</p>
      <div className="pf-tools">
        <button type="submit" className="pf-btn pf-btn-solid" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
        <button type="button" className="pf-btn" onClick={onClose} disabled={busy}>Cancel</button>
        {onRemove && (sure
          ? <button type="button" className="pf-btn pf-btn-danger" onClick={remove} disabled={busy}>Delete</button>
          : <span className="pf-push"><IconButton icon={Trash2} label="Delete" danger onClick={remove} disabled={busy} /></span>)}
      </div>
    </form>
  );
}

interface EditableProps {
  /** Names the buttons: "Edit Crustdata". */
  name: string;
  fields: Field[];
  values: Values;
  onSave: (v: Values) => Promise<void>;
  onRemove?: () => Promise<void>;
  onUp?: () => Promise<void>;
  onDown?: () => Promise<void>;
  children?: ReactNode;
}

/** Nothing at all for visitors. */
export function Editable({ name, onUp, onDown, children, ...form }: EditableProps) {
  const { editing, done } = useOwner();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!editing) return null;
  if (open) return <EditForm {...form} onClose={() => setOpen(false)} />;

  const move = (work?: () => Promise<void>) => async () => {
    if (!work) return;
    setBusy(true);
    try { await work(); } catch (e) { done(message(e)); } finally { setBusy(false); }
  };
  return (
    <div className="pf-tools">
      <IconButton icon={Pencil} solid label={`Edit ${name}`} onClick={() => setOpen(true)} />
      {(onUp || onDown) && (
        <>
          <IconButton icon={ArrowUp} label={`Move ${name} up`} disabled={!onUp || busy} onClick={move(onUp)} />
          <IconButton icon={ArrowDown} label={`Move ${name} down`} disabled={!onDown || busy} onClick={move(onDown)} />
        </>
      )}
      {children}
    </div>
  );
}

/** An "Add" button that opens an empty form in its place. */
export function AddNew({ label, fields, values = {}, onSave }: { label: string; fields: Field[]; values?: Values; onSave: (v: Values) => Promise<void> }) {
  const { editing } = useOwner();
  const [open, setOpen] = useState(false);
  if (!editing) return null;
  return open
    ? <EditForm fields={fields} values={values} onSave={onSave} onClose={() => setOpen(false)} />
    : <div className="pf-tools pf-add"><IconButton icon={Plus} solid label={label} onClick={() => setOpen(true)} /></div>;
}
