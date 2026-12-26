/**
 * The skills as a tree: a bough for each kind of work and a real logo for each
 * leaf. Pointing at a logo lights up its name in the list beside it, and
 * pointing at a name lights up its logo.
 *
 * @module home
 */

import { useMemo, type CSSProperties } from "react";
import { Database, HeartHandshake, Lightbulb, MousePointerClick, Webhook, type LucideIcon } from "lucide-react";
import type { SkillGroup } from "@/lib/homeContent";
import { TALL, hang, leafSize, logoFor, signFor, type Sign } from "@/lib/tech";

const SIGNS: Record<Sign, LucideIcon> = { data: Database, api: Webhook, people: HeartHandshake, test: MousePointerClick, idea: Lightbulb };

/** Which skill is lit: its group, and its place in the group. */
export interface Lit { group: number; i: number }
export const isLit = (lit: Lit | null, group: number, i: number) => lit?.group === group && lit.i === i;

export function SkillLogo({ name, icon }: { name: string; icon?: string | null }) {
  const src = icon || logoFor(name);
  if (src) return <img src={src} alt="" loading="lazy" decoding="async" />;
  const sign = signFor(name);
  if (sign) { const Icon = SIGNS[sign]; return <Icon aria-hidden="true" />; }
  return <b aria-hidden="true">{name.slice(0, 2)}</b>;
}

export function SkillTree({ groups, lit, onLight, onPick }: {
  groups: SkillGroup[]; lit: Lit | null; onLight: (l: Lit | null) => void; onPick: (l: Lit) => void;
}) {
  const leaves = useMemo(() => hang(groups.map((g) => g.rows.length)), [groups]);
  const size = leafSize(leaves.length);
  const middle = (g: number) => {
    const mine = leaves.filter((l) => l.group === g);
    return { x: mine.reduce((s, l) => s + l.x, 0) / mine.length, y: mine.reduce((s, l) => s + l.y, 0) / mine.length };
  };
  const now = lit && groups[lit.group]?.rows[lit.i];
  const foot = TALL + 0.1;
  const P = (v: number) => (v * 1000).toFixed(1);

  return (
    <div className="pf-tree" style={{ "--leaf": `${size}cqw` } as CSSProperties} onPointerLeave={(e) => { if (e.pointerType === "mouse") onLight(null); }}>
      <svg viewBox={`0 0 1000 ${P(TALL + 0.2)}`} aria-hidden="true">
        {leaves.map((l) => (
          <circle key={`${l.group}-${l.i}`} cx={P(l.x)} cy={P(l.y)} r={size * 8.6} className={`pf-bough pf-ground-${l.group % 5}`} data-lit={lit?.group === l.group || undefined} />
        ))}
        {groups.map((g, i) => {
          const m = middle(i);
          return (
            <g key={g.name} className="pf-twigs" data-lit={lit?.group === i || undefined}>
              <path className="pf-limb" d={`M500 ${P(foot)}C500 ${P(foot - 0.2)} ${P((0.5 + m.x) / 2)} ${P((foot + m.y) / 2)} ${P(m.x)} ${P(m.y)}`} />
              {leaves.filter((l) => l.group === i).map((l) => <path key={l.i} d={`M${P(m.x)} ${P(m.y)}Q${P((m.x + l.x) / 2)} ${P((m.y + l.y) / 2 + 0.015)} ${P(l.x)} ${P(l.y)}`} />)}
            </g>
          );
        })}
        <path className="pf-trunk" d={`M478 ${P(TALL - 0.06)}C484 ${P(TALL + 0.04)} 476 ${P(TALL + 0.12)} 428 ${P(TALL + 0.2)}L572 ${P(TALL + 0.2)}C524 ${P(TALL + 0.12)} 516 ${P(TALL + 0.04)} 522 ${P(TALL - 0.06)}Z`} />
      </svg>
      {leaves.map((l) => {
        const row = groups[l.group]!.rows[l.i]!;
        const on = isLit(lit, l.group, l.i);
        return (
          <button key={row.id} type="button" className="pf-leaf" title={row.skill_name} aria-label={`${row.skill_name}, ${groups[l.group]!.name}`} aria-pressed={on}
            data-dim={(lit && lit.group !== l.group) || undefined}
            style={{ left: `${l.x * 100}%`, top: `${(l.y / (TALL + 0.2)) * 100}%` }}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") onLight({ group: l.group, i: l.i }); }}
            onFocus={() => onLight({ group: l.group, i: l.i })}
            onClick={() => onPick({ group: l.group, i: l.i })}>
            <SkillLogo name={row.skill_name} icon={row.icon_url} />
          </button>
        );
      })}
      <p className="pf-tree-name" aria-live="polite">{now ? <><b>{now.skill_name}</b> <span>{groups[lit.group]!.name}</span></> : <span>Point at a logo to see its name</span>}</p>
    </div>
  );
}
