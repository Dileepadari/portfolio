/**
 * Choosing one thing from a list, in the site's own look.
 *
 * A browser's own dropdown cannot be styled once it is open, so nothing on the
 * site uses one directly.
 *
 * @module ui
 */

import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";

export type Option = readonly [value: string, label: string];

/** The list underneath does not allow an empty value, so "" goes by this name inside it. */
const NONE = "__none";

export function Pick({ label, value, onChange, options, more, id, className }: {
  /** Read out for the box. Leave it out when a visible label already wraps it. */
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly Option[];
  /** A second group with its own heading. */
  more?: { title: string; options: readonly Option[] };
  id?: string;
  className?: string;
}) {
  const row = ([v, text]: Option) => <SelectItem key={v} value={v || NONE}>{text}</SelectItem>;
  return (
    <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? "" : v)}>
      <SelectTrigger id={id} aria-label={label} title={label} className={className}><SelectValue /></SelectTrigger>
      <SelectContent>
        {options.map(row)}
        {!!more?.options.length && <SelectGroup><SelectLabel>{more.title}</SelectLabel>{more.options.map(row)}</SelectGroup>}
      </SelectContent>
    </Select>
  );
}
