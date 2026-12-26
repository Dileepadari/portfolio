/**
 * The sections of the home page. Each looks like what it is about, reads its
 * rows from the database, and can be edited in place by the owner.
 *
 * A section with nothing in it is left out for visitors.
 *
 * @module home
 */

import { Suspense, lazy, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, MailCheck, MailPlus, Pencil, PenLine, Star, StarOff } from "lucide-react";
import { GoButton, GoLink } from "@/components/GoLink";
import { Pick } from "@/components/Pick";
import { AddNew, Editable, IconButton, type Field, type Values } from "./Editable";
import { Clamp } from "./Clamp";
import { DRAWINGS, GRASS, GROUND, ROSETTE, groundEdge } from "./drawings";
import { SkillTree, isLit, type Lit } from "./SkillTree";
import { ProjectPicture } from "@/components/ProjectPicture";
import { useColumns } from "@/hooks/useColumns";
import { useOwner } from "@/hooks/useOwner";
import { useRows } from "@/hooks/useRows";
import { useContactMessages } from "@/hooks/useManagement";
import {
  useAchievements, useBlogPosts, useCourses, useEducation, useExperience, useProjects, useSkills,
  type Achievement, type BlogPost, type Course, type Education, type Experience, type PersonalInfo, type Project,
} from "@/hooks/usePortfolioData";
import { adminApi } from "@/lib/adminApi";
import {
  DRAWING_NAMES, drawingFor, groupSkills, homeProjects, monthYear, moved, orderWrites, planSkillGroup, plainText,
  slugFrom, sourceName, splitList, type HomeText, type SkillGroup, type SkillPlan,
} from "@/lib/homeContent";
import { dialHref, isOwnSite, webAddress } from "@/lib/utils";
import logoMark from "@/assets/logo-mark.png";

const ProjectEditDialog = lazy(() =>
  import("@/components/ProjectEditDialog").then((m) => ({ default: m.ProjectEditDialog })),
);

const str = (v: Values, key: string) => String(v[key] ?? "").trim();
const lines = (text: string) => text.split("\n").map((s) => s.trim()).filter(Boolean);
const orNull = (text: string) => text || null;

interface Loaded { loading: boolean; error: string | null; refetch: () => void }

/** What stands in a section while it loads, or when it could not. */
function Waiting({ from }: { from: Loaded }) {
  if (from.error) {
    return (
      <p className="pf-wrap pf-waiting" role="alert">
        This part did not load. <button type="button" className="pf-linklike" onClick={() => from.refetch()}>Try again</button>
      </p>
    );
  }
  return <div className="pf-wrap pf-waiting" aria-busy="true"><span className="pf-bone" /><span className="pf-bone" /></div>;
}

function Section({ id, title, intro, tools, className = "", children }: {
  id: string; title: string; intro?: ReactNode; tools?: ReactNode; className?: string; children: ReactNode;
}) {
  return (
    <section id={id} className={`pf-section ${className}`} aria-labelledby={`${id}-title`}>
      <div className="pf-wrap pf-section-head">
        <div className="pf-title-row"><h2 id={`${id}-title`}>{title}</h2>{tools}</div>
        {intro && <p>{intro}</p>}
      </div>
      {children}
    </section>
  );
}

/* ---- experience ----------------------------------------------------- */

const JOB_FIELDS: Field[] = [
  { key: "company", label: "Company", required: true },
  { key: "company_url", label: "Company website", hint: "Its logo is fetched from here when you save" },
  { key: "title", label: "Role", required: true },
  { key: "duration", label: "Dates", required: true, hint: "Such as June 2025 - Present" },
  { key: "location", label: "Place" },
  { key: "description", label: "What you did, one point per line. The first line shows on the page.", kind: "long", rows: 5 },
  { key: "technologies", label: "Tools, with commas between", kind: "long", rows: 2 },
  { key: "company_logo_url", label: "Logo. Leave it empty to use the one from the website.", kind: "image" },
];
const jobRow = (v: Values) => ({
  company: str(v, "company"), title: str(v, "title"), duration: str(v, "duration"), location: orNull(str(v, "location")),
  description: lines(str(v, "description")), technologies: splitList(str(v, "technologies")),
  company_url: orNull(webAddress(str(v, "company_url"))), company_logo_url: orNull(str(v, "company_logo_url")),
}) as Partial<Experience>;

/** The row to save, with the logo from the company's own site when none was given. */
async function jobWithLogo(v: Values, before?: Experience) {
  const row = jobRow(v);
  const moved = !!before && before.company_url !== row.company_url && before.company_logo_url === row.company_logo_url;
  if (row.company_url && (!row.company_logo_url || moved)) {
    // Not finding one is no reason not to save the rest.
    row.company_logo_url = await adminApi.siteLogo(row.company_url).catch(() => null);
  }
  return row;
}

const SHOWN_JOBS = 6;

function Layer({ job, n, children }: { job: Experience; n: number; children: ReactNode }) {
  const points = (job.description ?? []).map(plainText).filter(Boolean);
  const tools = job.technologies ?? [];
  const name = plainText(job.company);
  return (
    <article className={`pf-layer pf-ground-${n % 6}`}>
      <svg aria-hidden="true" className="pf-layer-fill">
        <defs>
          <pattern id={`ground-${n}`} width="180" height="120" patternUnits="userSpaceOnUse">
            <path d={GROUND[n % 6]} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#ground-${n})`} />
      </svg>
      <svg aria-hidden="true" className="pf-layer-edge" viewBox="0 0 1440 40" preserveAspectRatio="none">
        <path d={groundEdge(n)} />
        {n === 0 && <path d={GRASS} />}
      </svg>
      <div className="pf-wrap pf-layer-body">
        <div className="pf-layer-who">
          {job.company_logo_url && <img src={job.company_logo_url} alt="" loading="lazy" decoding="async" 
            // A logo that is one long word gets a tile, so it takes up as much room as the square ones.
            onLoad={(e) => { const i = e.currentTarget; i.toggleAttribute("data-wide", i.naturalWidth > i.naturalHeight * 1.6); }}
            onError={(e) => { e.currentTarget.hidden = true; }} />}
          <div>
            <h3>{job.company_url ? <a href={job.company_url} target="_blank" rel="noopener noreferrer">{name}</a> : name}</h3>
            <p className="pf-when">{plainText(job.duration)}</p>
          </div>
        </div>
        <div className="pf-layer-text">
          <b>{plainText(job.title)}</b>
          <Clamp
            text={points[0] ?? ""} lines={2} about={name}
            more={points.length > 1 || tools.length > 0 ? (
              <>
                <ul>{points.map((p) => <li key={p}>{p}</li>)}</ul>
                {tools.length > 0 && <p className="pf-layer-tools">{tools.join(", ")}</p>}
              </>
            ) : undefined}
          />
        </div>
        <div className="pf-full">{children}</div>
      </div>
    </article>
  );
}

export function ExperienceSection() {
  const { editing } = useOwner();
  const from = useExperience();
  const rows = from.data;
  const save = useRows<Experience>("experience", rows, from.refetch);
  const [all, setAll] = useState(false);
  if (!rows.length && !editing && !from.loading && !from.error) return null;
  const shown = all || editing || rows.length <= SHOWN_JOBS + 1 ? rows : rows.slice(0, SHOWN_JOBS);
  return (
    <Section
      id="experience" title="Experience" className="pf-experience"
      intro={rows.length > 1 ? "Every layer rests on the one below it. The newest is on top." : undefined}
      tools={<AddNew label="Add a layer" fields={JOB_FIELDS} onSave={async (v) => save.insert(await jobWithLogo(v), `${str(v, "company")} is added.`)} />}
    >
      {!rows.length && (from.loading || from.error) ? <Waiting from={from} /> : shown.map((job, i) => (
        <Layer key={job.id} job={job} n={i}>
          <Editable
            name={job.company} fields={JOB_FIELDS}
            values={{ ...job, location: job.location ?? "", company_url: job.company_url ?? "", company_logo_url: job.company_logo_url ?? "", description: (job.description ?? []).join("\n"), technologies: (job.technologies ?? []).join(", ") } as unknown as Values}
            onSave={async (v) => save.update(job, await jobWithLogo(v, job), `${str(v, "company")} is saved.`)}
            onRemove={() => save.remove(job, `${job.company} is deleted.`)}
            onUp={i > 0 ? () => save.move(i, i - 1, `${job.company} moved up.`) : undefined}
            onDown={i < rows.length - 1 ? () => save.move(i, i + 1, `${job.company} moved down.`) : undefined}
          />
        </Layer>
      ))}
      {!editing && rows.length > SHOWN_JOBS + 1 && (
        <div className="pf-dig">
          <GoButton open={all} onClick={() => setAll(!all)}>{all ? "Show fewer layers" : `Dig deeper, ${rows.length - SHOWN_JOBS} more jobs`}</GoButton>
        </div>
      )}
    </Section>
  );
}

/* ---- skills --------------------------------------------------------- */

const SKILL_FIELDS: Field[] = [
  { key: "name", label: "Kind of job", required: true },
  { key: "list", label: "Skills, with commas between", kind: "long", required: true },
];

async function writeSkills(plan: SkillPlan) {
  const added: string[] = [];
  for (const row of plan.insert) {
    const saved = await adminApi.insert<{ id: string }>("skills", row);
    if (saved?.id) added.push(saved.id);
  }
  for (const u of plan.update) await adminApi.update("skills", u.id, u.patch);
  for (const row of plan.remove) await adminApi.remove("skills", row.id);
  return async () => {
    for (const id of added) await adminApi.remove("skills", id);
    for (const u of plan.update) await adminApi.update("skills", u.id, u.before);
    for (const row of plan.remove) {
      const { category, skill_name, proficiency, icon_url, order_index } = row;
      await adminApi.insert("skills", { category, skill_name, proficiency, icon_url, order_index });
    }
  };
}

export function SkillsSection() {
  const { editing, done } = useOwner();
  const from = useSkills();
  const groups = useMemo(() => groupSkills(from.data), [from.data]);
  // Pressed stays lit. Pointed at is lit for as long as it is pointed at.
  const [picked, setPicked] = useState<Lit | null>(null);
  const [over, setOver] = useState<Lit | null>(null);
  const lit = over ?? picked;
  const pick = (l: Lit) => setPicked((old) => (isLit(old, l.group, l.i) ? null : l));
  if (!groups.length && !editing && !from.loading && !from.error) return null;

  const apply = async (plan: SkillPlan, note: string) => {
    let back: () => Promise<void>;
    try { back = await writeSkills(plan); } finally { await from.refetch(); }
    done(note, async () => { await back(); await from.refetch(); });
  };
  const end = Math.max(-1, ...from.data.map((s) => s.order_index)) + 1;
  const taken = (name: string, self?: string) => {
    if (name !== self && groups.some((g) => g.name.toLowerCase() === name.toLowerCase())) throw new Error(`There is already a group called ${name}.`);
  };
  // Moving a group hands its rows and its neighbour's the same numbers in the new order.
  const move = async (i: number, to: number) => {
    const next = moved(groups, i, to).flatMap((g) => g.rows);
    const writes = orderWrites(next);
    const before = writes.map((w) => ({ id: w.id, order_index: from.data.find((s) => s.id === w.id)!.order_index }));
    const put = async (all: typeof writes) => {
      for (const w of all) await adminApi.update("skills", w.id, { order_index: w.order_index });
      await from.refetch();
    };
    await put(writes);
    done(`${groups[i].name} moved ${to < i ? "up" : "down"}.`, () => put(before));
  };

  return (
    <Section
      id="skills" title="Skills" className="pf-skills"
      intro={groups.length > 1 ? "One tree, a bough for each kind of work." : undefined}
      tools={<AddNew label="Add a group" fields={SKILL_FIELDS} onSave={async (v) => {
        taken(str(v, "name"));
        await apply(planSkillGroup([], str(v, "name"), splitList(str(v, "list")), end), `${str(v, "name")} is added.`);
      }} />}
    >
      {!groups.length ? (from.loading || from.error) && <Waiting from={from} /> : (
        <div className={`pf-wrap pf-skills-body ${editing ? "pf-skills-editing" : ""}`}>
          <SkillTree groups={groups} lit={lit} onLight={setOver} onPick={pick} />
          <ul className="pf-skill-list">
            {groups.map((g, i) => (
              <li key={g.name}>
                <div data-lit={lit?.group === i || undefined}>
                  <h3>{g.name}</h3>
                  <p>
                    {g.rows.map((r, k) => (
                      <button key={r.id} type="button" aria-pressed={isLit(lit, i, k)}
                        onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver({ group: i, i: k }); }} onPointerLeave={() => setOver(null)}
                        onClick={() => pick({ group: i, i: k })}>{r.skill_name}</button>
                    ))}
                  </p>
                </div>
                <Editable
                  name={g.name} fields={SKILL_FIELDS} values={{ name: g.name, list: g.rows.map((r) => r.skill_name).join(", ") }}
                  onSave={async (v) => {
                    taken(str(v, "name"), g.name);
                    await apply(planSkillGroup(g.rows, str(v, "name"), splitList(str(v, "list")), end), `${str(v, "name")} is saved.`);
                  }}
                  onRemove={() => apply({ insert: [], update: [], remove: g.rows }, `${g.name} is deleted.`)}
                  onUp={i > 0 ? () => move(i, i - 1) : undefined}
                  onDown={i < groups.length - 1 ? () => move(i, i + 1) : undefined}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

/* ---- projects ------------------------------------------------------- */

const PROJECT_FIELDS: Field[] = [
  { key: "title", label: "Name", required: true },
  { key: "language", label: "Made with" },
  { key: "description", label: "What it does", kind: "long", required: true },
];

export function ProjectsSection({ drawings, saveDrawings }: { drawings: Record<string, string>; saveDrawings: (d: Record<string, string>, note: string) => Promise<void> }) {
  const { editing, done } = useOwner();
  const from = useProjects();
  const save = useRows<Project>("projects", from.data, from.refetch);
  const [editingId, setEditingId] = useState<string | null>(null);
  const shown = homeProjects(from.data);
  if (!shown.length && !editing && !from.loading && !from.error) return null;

  const act = (work: () => Promise<void>) => () => { work().catch((e: Error) => done(e.message)); };
  const at = (p: Project) => from.data.indexOf(p);

  return (
    <Section
      id="projects" title="Projects" className="pf-projects"
      intro={shown.length > 0 && "A few from the set, and room for the next one."}
      tools={<AddNew label="Add a project" fields={PROJECT_FIELDS} onSave={(v) => save.insert(
        { title: str(v, "title"), slug: slugFrom(str(v, "title")), description: str(v, "description"), language: orNull(str(v, "language")), featured: true },
        `${str(v, "title")} is added. Press Edit for its pictures and full story.`)} />}
    >
      {!shown.length && (from.loading || from.error) ? <Waiting from={from} /> : (
        <div className="pf-wrap pf-sheets">
          {shown.map((p, i) => {
            const pic = drawingFor(p, drawings);
            const before = shown[i - 1], after = shown[i + 1];
            return (
              <article key={p.id} className="pf-sheet">
                <ProjectPicture project={p} drawings={drawings} />
                <div>
                  <h3><Link to={p.slug ? `/projects/${p.slug}` : "/projects"}>{plainText(p.title)}</Link></h3>
                  <p className="pf-clamp-3">{plainText(p.tagline || p.description)}</p>
                  {p.language && <b className="pf-made">{p.language}</b>}
                  {editing && (
                    <div className="pf-tools">
                      <IconButton icon={Pencil} solid label={`Edit ${p.title}`} onClick={() => setEditingId(p.id)} />
                      <IconButton icon={ArrowLeft} label={`Move ${p.title} back`} disabled={!before || before.featured !== p.featured} onClick={act(() => save.move(at(p), at(before), `${p.title} moved back.`))} />
                      <IconButton icon={ArrowRight} label={`Move ${p.title} forward`} disabled={!after || after.featured !== p.featured} onClick={act(() => save.move(at(p), at(after), `${p.title} moved forward.`))} />
                      <IconButton icon={p.featured ? StarOff : Star} label={p.featured ? `Stop featuring ${p.title}` : `Feature ${p.title}`} onClick={act(() => save.update(p, { featured: !p.featured }, p.featured ? `${p.title} is no longer featured.` : `${p.title} is featured.`))} />
                      {!(p.image_url || p.images?.length) && <Pick className="pf-pick" label={`Drawing for ${p.title}`} value={pic} options={DRAWING_NAMES.map((d) => [d, d] as const)}
                        onChange={(d) => act(() => saveDrawings({ ...drawings, [p.id]: d }, `${p.title} has a new drawing.`))()} />}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
          <div className="pf-sheet pf-sheet-blank">
            <svg aria-hidden="true" viewBox="0 0 400 190"><path className="pf-measure" d="M200 75v40M180 95h40" /></svg>
            <div><h3>The next one</h3><p>This sheet is always blank.</p><Link className="pf-made" to="/contact">Yours, maybe</Link></div>
          </div>
        </div>
      )}
      {from.data.length > 0 && <div className="pf-wrap pf-go-row pf-go-right"><GoLink to="/projects">See all {from.data.length} projects</GoLink></div>}
      {editingId && (
        <Suspense fallback={null}>
          <ProjectEditDialog projectId={editingId} open onOpenChange={(o) => { if (!o) setEditingId(null); }} onSaved={() => { void from.refetch(); }} />
        </Suspense>
      )}
    </Section>
  );
}

/* ---- education ------------------------------------------------------ */

const SCHOOL_FIELDS: Field[] = [
  { key: "institution", label: "School", required: true },
  { key: "degree", label: "What you studied", required: true },
  { key: "duration", label: "Dates", required: true },
  { key: "gpa", label: "Score", hint: "Leave empty to hide it" },
  { key: "location", label: "Place" },
  { key: "description", label: "Notes", kind: "long" },
];
const schoolRow = (v: Values) => ({
  institution: str(v, "institution"), degree: str(v, "degree"), duration: str(v, "duration"),
  gpa: orNull(str(v, "gpa")), location: orNull(str(v, "location")), description: orNull(str(v, "description")),
}) as Partial<Education>;

const COURSE_FIELDS: Field[] = [
  { key: "name", label: "Course", required: true },
  { key: "institution", label: "Where" },
  { key: "completion_date", label: "Finished on", kind: "date" },
  { key: "is_favorite", label: "One of my favourites", kind: "check" },
  { key: "description", label: "What it covered", kind: "long" },
  { key: "certificate_url", label: "Certificate", kind: "file" },
];
const courseRow = (v: Values) => ({
  name: str(v, "name"), institution: orNull(str(v, "institution")), completion_date: orNull(str(v, "completion_date")),
  is_favorite: !!v.is_favorite, description: orNull(str(v, "description")), certificate_url: orNull(str(v, "certificate_url")),
}) as Partial<Course>;

function Courses() {
  const { editing } = useOwner();
  const from = useCourses();
  const save = useRows<Course>("courses", from.data, from.refetch);
  const [all, setAll] = useState(false);
  const favourites = from.data.filter((c) => c.is_favorite);
  const some = favourites.length ? favourites : from.data.slice(0, 8);
  if (!from.data.length && !editing) return null;
  if (editing) {
    return (
      <div className="pf-courses">
        <div className="pf-title-row">
          <h3>Courses</h3>
          <AddNew label="Add a course" fields={COURSE_FIELDS} onSave={(v) => save.insert(courseRow(v), `${str(v, "name")} is added.`)} />
        </div>
        {from.data.map((c, i) => (
          <div key={c.id} className="pf-course">
            <p><b>{c.name}</b>{c.is_favorite && " (favourite)"}</p>
            <Editable
              name={c.name} fields={COURSE_FIELDS}
              values={{ name: c.name, institution: c.institution ?? "", completion_date: c.completion_date ?? "", is_favorite: c.is_favorite, description: c.description ?? "", certificate_url: c.certificate_url ?? "" }}
              onSave={(v) => save.update(c, courseRow(v), `${str(v, "name")} is saved.`)}
              onRemove={() => save.remove(c, `${c.name} is deleted.`)}
              onUp={i > 0 ? () => save.move(i, i - 1, `${c.name} moved up.`) : undefined}
              onDown={i < from.data.length - 1 ? () => save.move(i, i + 1, `${c.name} moved down.`) : undefined}
            />
          </div>
        ))}
      </div>
    );
  }
  const shown = all ? from.data : some;
  return (
    <div className="pf-courses">
      <h3>Courses</h3>
      <p>
        {shown.map((c, i) => (
          <span key={c.id}>
            {i > 0 && ", "}
            {c.certificate_url ? <a href={c.certificate_url} target="_blank" rel="noopener noreferrer">{c.name}</a> : <span title={c.description || undefined}>{c.name}</span>}
          </span>
        ))}.
        {from.data.length > some.length && (
          <> <button type="button" className="pf-linklike" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `See all ${from.data.length}`}</button></>
        )}
      </p>
    </div>
  );
}

export function EducationSection() {
  const { editing } = useOwner();
  const from = useEducation();
  const rows = from.data;
  const save = useRows<Education>("education", rows, from.refetch);
  if (!rows.length && !editing && !from.loading && !from.error) return null;
  return (
    <Section
      id="education" title="Education" className="pf-education"
      tools={<AddNew label="Add a school" fields={SCHOOL_FIELDS} onSave={(v) => save.insert(schoolRow(v), `${str(v, "institution")} is added.`)} />}
    >
      {!rows.length && (from.loading || from.error) ? <Waiting from={from} /> : (
        <div className="pf-wrap">
          {rows.map((e, i) => (
            <article key={e.id} className="pf-school">
              <h3>{plainText(e.institution)}</h3>
              <div className="pf-school-text">
                <b>{plainText(e.degree)}</b>
                {e.description && <p>{plainText(e.description)}</p>}
              </div>
              <p className="pf-when">{plainText(e.duration)}{e.gpa && <><br />{plainText(e.gpa)}</>}</p>
              <div className="pf-full">
                <Editable
                  name={e.institution} fields={SCHOOL_FIELDS}
                  values={{ institution: e.institution, degree: e.degree, duration: e.duration, gpa: e.gpa ?? "", location: e.location ?? "", description: e.description ?? "" }}
                  onSave={(v) => save.update(e, schoolRow(v), `${str(v, "institution")} is saved.`)}
                  onRemove={() => save.remove(e, `${e.institution} is deleted.`)}
                  onUp={i > 0 ? () => save.move(i, i - 1, `${e.institution} moved up.`) : undefined}
                  onDown={i < rows.length - 1 ? () => save.move(i, i + 1, `${e.institution} moved down.`) : undefined}
                />
              </div>
            </article>
          ))}
          <Courses />
        </div>
      )}
    </Section>
  );
}

/* ---- achievements --------------------------------------------------- */

const WIN_FIELDS: Field[] = [
  { key: "title", label: "Title", required: true },
  { key: "date_achieved", label: "Date", kind: "date", hint: "Only the year shows on the medal" },
  { key: "description", label: "What it was for", kind: "long" },
  { key: "certificate_url", label: "Certificate", kind: "file" },
];
const winRow = (v: Values) => ({
  title: str(v, "title"), date_achieved: orNull(str(v, "date_achieved")),
  description: orNull(str(v, "description")), certificate_url: orNull(str(v, "certificate_url")),
}) as Partial<Achievement>;

/** How many to start with: whole rows only, so a row left half empty never looks like the end of the list. */
const firstWins = (columns: number) => (columns === 1 ? 3 : columns === 2 ? 4 : columns);

export function AchievementsSection() {
  const { editing } = useOwner();
  const from = useAchievements();
  const rows = from.data;
  const save = useRows<Achievement>("achievements", rows, from.refetch);
  const [all, setAll] = useState(false);
  const [grid, columns] = useColumns<HTMLDivElement>(4);
  if (!rows.length && !editing && !from.loading && !from.error) return null;
  const first = firstWins(columns);
  const shown = all || editing ? rows : rows.slice(0, first);
  return (
    <Section
      id="achievements" title="Achievements" className="pf-wins"
      tools={<AddNew label="Add a medal" fields={WIN_FIELDS} onSave={(v) => save.insert(winRow(v), `${str(v, "title")} is added.`)} />}
    >
      {!rows.length && (from.loading || from.error) ? <Waiting from={from} /> : (
        <div className="pf-wrap">
          <div className="pf-medals" ref={grid}>
            {shown.map((w, i) => {
              const title = plainText(w.title);
              const text = plainText(w.description);
              return (
                <article key={w.id} className={`pf-medal pf-medal-${i % 3}`}>
                  <svg aria-hidden="true" viewBox="0 0 170 190">
                    <path className="pf-ribbon" d="M44 0h34l24 82H68zM126 0H92L68 82h34z" />
                    <path className="pf-ribbon-edge" d="M44 0h12l24 82H68zM126 0h-12L90 82h12z" />
                    <path className="pf-rim" d={ROSETTE} /><circle cx="85" cy="126" r="44" />
                    <text x="85" y="136" textAnchor="middle">{w.date_achieved ? w.date_achieved.slice(0, 4) : "ADK"}</text>
                  </svg>
                  <div>
                    <h3>{title}</h3>
                    <Clamp text={text} lines={3} about={title} />
                    {w.certificate_url && <a href={w.certificate_url} data-name={title} target="_blank" rel="noopener noreferrer">See certificate<span className="sr-only"> for {title}</span></a>}
                  </div>
                  <Editable
                    name={title} fields={WIN_FIELDS}
                    values={{ title: w.title, date_achieved: w.date_achieved ?? "", description: w.description ?? "", certificate_url: w.certificate_url ?? "" }}
                    onSave={(v) => save.update(w, winRow(v), `${str(v, "title")} is saved.`)}
                    onRemove={() => save.remove(w, `${title} is deleted.`)}
                    onUp={i > 0 ? () => save.move(i, i - 1, `${title} moved up.`) : undefined}
                    onDown={i < rows.length - 1 ? () => save.move(i, i + 1, `${title} moved down.`) : undefined}
                  />
                </article>
              );
            })}
          </div>
          {!editing && rows.length > first && (
            <div className="pf-go-row pf-go-right"><GoButton open={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show ${rows.length - first} more ${rows.length - first === 1 ? "achievement" : "achievements"}`}</GoButton></div>
          )}
        </div>
      )}
    </Section>
  );
}

/* ---- writing -------------------------------------------------------- */

const POST_FIELDS: Field[] = [
  { key: "title", label: "Title", required: true },
  { key: "external_link", label: "Link, if it is on another site" },
  { key: "excerpt", label: "What it is about", kind: "long" },
  { key: "published", label: "Visitors can see it", kind: "check" },
];

export function Article({ post, big, heading: Heading = "h3", children }: { post: BlogPost; big?: boolean; heading?: "h2" | "h3"; children?: ReactNode }) {
  const title = plainText(post.title);
  const inside = (
    <>
      <Heading className={big ? "pf-lead-title" : "pf-post-title"}>{title}</Heading>
      {post.excerpt && <p className="pf-clamp-3">{plainText(post.excerpt)}</p>}
      <b className="pf-made">{[sourceName(post.external_link), monthYear(post.created_at)].filter(Boolean).join(", ")}{!post.published && " (draft, only you see this)"}</b>
    </>
  );
  return (
    <article className={big ? "pf-lead" : "pf-post"}>
      {post.external_link
        ? <a className="pf-post-link" href={post.external_link} target="_blank" rel="noopener noreferrer">{inside}</a>
        : <Link className="pf-post-link" to={`/blog/${post.slug}`}>{inside}</Link>}
      {children}
    </article>
  );
}

const SHOWN_POSTS = 4;

export function WritingSection({ author }: { author: string }) {
  const { editing } = useOwner();
  const from = useBlogPosts();
  const save = useRows<BlogPost>("blog_posts", from.data, from.refetch);
  const rows = [...from.data].filter((p) => p.published || editing)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (!rows.length && !editing && !from.loading && !from.error) return null;
  const [lead, ...rest] = rows.slice(0, SHOWN_POSTS);
  const tools = (p: BlogPost) => (
    <Editable
      name={p.title} fields={POST_FIELDS}
      values={{ title: p.title, external_link: p.external_link ?? "", excerpt: p.excerpt ?? "", published: p.published }}
      onSave={(v) => save.update(p, { title: str(v, "title"), external_link: orNull(str(v, "external_link")) as string, excerpt: orNull(str(v, "excerpt")) as string, published: !!v.published }, `${str(v, "title")} is saved.`)}
      onRemove={() => save.remove(p, `${p.title} is deleted.`)}
    />
  );
  return (
    <section id="writing" className="pf-section pf-writing" aria-labelledby="writing-title">
      <div className="pf-wrap">
        <div className="pf-masthead"><h2 id="writing-title">Writing</h2><b>Written by {author}</b></div>
        {editing && <div className="pf-tools"><Link className="pf-icon pf-icon-solid" to="/blog" aria-label="Write a new article" title="Write a new article"><PenLine aria-hidden="true" /></Link></div>}
        {!lead ? (from.loading || from.error) && <Waiting from={from} /> : (
          <div className={`pf-paper ${rest.length ? "" : "pf-paper-one"}`}>
            <Article post={lead} big>{tools(lead)}</Article>
            {rest.length > 0 && <div className="pf-column">{rest.map((p) => <Article key={p.id} post={p}>{tools(p)}</Article>)}</div>}
          </div>
        )}
        {rows.length > 0 && <div className="pf-go-row pf-go-right"><GoLink to="/blog">{rows.length > SHOWN_POSTS ? `See all ${rows.length} articles` : "Open the writing page"}</GoLink></div>}
      </div>
    </section>
  );
}

/* ---- the letter ----------------------------------------------------- */

const CONTACT_FIELDS: Field[] = [
  { key: "email", label: "Email" }, { key: "phone", label: "Phone" }, { key: "location", label: "Place" }, { key: "website", label: "Website" },
  { key: "linkedin", label: "LinkedIn" }, { key: "github", label: "GitHub" }, { key: "medium", label: "Medium" }, { key: "codeforces", label: "Codeforces" },
  { key: "instagram", label: "Instagram" }, { key: "youtube", label: "YouTube" }, { key: "twitter", label: "Twitter" },
  { key: "resume_url", label: "Résumé (PDF)", kind: "file" },
];
const LETTER_FIELDS: Field[] = [
  { key: "letterTitle", label: "Question on the letter", required: true },
  { key: "letterLine", label: "Line below it", kind: "long", rows: 2 },
];
const SOCIAL = [["linkedin", "LinkedIn"], ["github", "GitHub"], ["medium", "Medium"], ["codeforces", "Codeforces"], ["instagram", "Instagram"], ["youtube", "YouTube"], ["twitter", "Twitter"]] as const;

/** Every way to reach Dileep, for the foot of a letter. */
export function AddressLines({ info }: { info: PersonalInfo }) {
  return (
    <>
      {info.email && <a href={`mailto:${info.email}`}>{info.email}</a>}
      {dialHref(info.phone) && <a href={dialHref(info.phone)}>{info.phone}</a>}
      {info.website && !isOwnSite(info.website) && <a href={info.website} target="_blank" rel="noopener noreferrer">{info.website.replace(/^https?:\/\/|\/$/g, "")}</a>}
      {info.location && <span>{info.location}</span>}
      <span className="pf-social">
        {SOCIAL.filter(([k]) => /^https?:\/\//.test(info[k] ?? "")).map(([k, label]) => <a key={k} href={info[k]} target="_blank" rel="noopener noreferrer">{label}</a>)}
      </span>
    </>
  );
}

function Inbox() {
  const { data, loading, error, updateMessage } = useContactMessages();
  const { done } = useOwner();
  const shown = data.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  const unread = data.filter((m) => m.status === "unread").length;
  return (
    <div className="pf-inbox">
      <h3>Letters you have received{unread > 0 && `, ${unread} new`}</h3>
      {loading ? <p>Opening the letterbox...</p> : error ? <p role="alert">Your letters did not load: {error}</p> : !shown.length ? <p>Nothing yet. Messages from your contact form will show here.</p> : shown.map((m) => (
        <div key={m.id} className="pf-letter-row">
          <div><b>{m.name}</b>{m.status === "unread" && <b className="pf-made"> New</b>}<br /><span className="pf-clamp-2">{m.subject}: {m.message}</span></div>
          <IconButton icon={m.status === "unread" ? MailCheck : MailPlus} label={m.status === "unread" ? "Mark as read" : "Mark as new"}
            onClick={() => { updateMessage(m.id, { status: m.status === "unread" ? "read" : "unread" }).catch((e: Error) => done(e.message)); }} />
        </div>
      ))}
      <GoLink to="/contact">Open all letters and requests</GoLink>
    </div>
  );
}

export function LetterSection({ info, text, saveInfo, saveText }: {
  info: PersonalInfo; text: HomeText;
  saveInfo: (patch: Partial<PersonalInfo>, note: string) => Promise<void>;
  saveText: (patch: Partial<HomeText>, note: string) => Promise<void>;
}) {
  const { editing } = useOwner();
  const contact = Object.fromEntries(CONTACT_FIELDS.map((f) => [f.key, info[f.key as keyof PersonalInfo] ?? ""])) as Values;
  return (
    <section id="contact" className="pf-section pf-contact" aria-labelledby="contact-title">
      <div className="pf-wrap">
        <div className="pf-envelope pf-home-letter">
          <div className="pf-envelope-inside">
            <div className="pf-envelope-text">
              <h2 id="contact-title">{text.letterTitle}</h2>
              {text.letterLine && <p>{text.letterLine}</p>}
              <Link className="pf-cta" to="/contact">Write to me</Link>
              <Editable name="the letter" fields={LETTER_FIELDS} values={{ letterTitle: text.letterTitle, letterLine: text.letterLine }}
                onSave={(v) => saveText({ letterTitle: str(v, "letterTitle"), letterLine: str(v, "letterLine") }, "The letter is saved.")} />
            </div>
            <div className="pf-stamp"><img src={logoMark} alt="" /></div>
            <address className="pf-address">
              <AddressLines info={info} />
              <Editable name="contact details" fields={CONTACT_FIELDS} values={contact}
                onSave={(v) => saveInfo(Object.fromEntries(CONTACT_FIELDS.map((f) => [f.key, orNull(str(v, f.key))])) as Partial<PersonalInfo>, "Contact details are saved.")} />
            </address>
          </div>
        </div>
        {editing && <Inbox />}
      </div>
    </section>
  );
}
