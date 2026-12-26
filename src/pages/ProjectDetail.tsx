/**
 * One project: /projects/:slug
 *
 * Two halves, deliberately separated. The upper half is for someone deciding
 * whether this project is interesting. The lower half is for someone who has
 * decided it is, and now wants to build or read it.
 *
 * **Every section is conditional on its own content.** A project with only a
 * title and a description renders a title and a description, not a page of
 * empty headings.
 *
 * @module projects
 */

import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Pencil } from "lucide-react";
import { GoButton, GoLink } from "@/components/GoLink";
import { LazyMarkdown } from "@/components/LazyMarkdown";
import { ProjectEditDialog } from "@/components/ProjectEditDialog";
import { ProjectGallery } from "@/components/ProjectGallery";
import { ThemedImage } from "@/components/ThemedImage";
import { IconButton } from "@/components/home/Editable";
import { ProjectDetailSkeleton } from "@/components/skeletons/pages";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useOwner } from "@/hooks/useOwner";
import { useProject } from "@/hooks/usePortfolioData";
import { plainText } from "@/lib/homeContent";
import { categoryLabel } from "@/lib/projectCategories";

/** The heading on the left, its content on the right. */
function Part({ title, note, wide, children }: { title: string; note?: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`pf-part ${wide ? "pf-part-wide" : ""}`}>
      <div><h2>{title}</h2>{note && <p>{note}</p>}</div>
      <div className="pf-part-body">{children}</div>
    </section>
  );
}

/** True when a list actually has entries. Guards every list-backed section. */
function hasItems<T>(value: T[] | undefined | null): value is T[] {
  return Array.isArray(value) && value.length > 0;
}

/** Features are plain text, except that `words like these` are code. */
const withCode = (text: string) => text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));

/** For comparing two pieces of prose that differ only in wrapping. */
const normalise = (value: string | undefined | null) => (value ?? "").replace(/\s+/g, " ").trim().toLowerCase();

/** True when a text column has something other than whitespace in it. */
const hasText = (value: string | undefined | null): value is string => typeof value === "string" && value.trim().length > 0;

export function ProjectDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: project, loading, notFound, refetch } = useProject(slug);
  const { editing } = useOwner();
  const [open, setOpen] = useState(false);
  const [readme, setReadme] = useState(false);

  // A link to a project should preview as that project, not as the site.
  useDocumentMeta(
    project ? `${project.title} | Dileep Adari` : undefined,
    project?.tagline || project?.description
  );

  if (loading) return <ProjectDetailSkeleton />;

  if (notFound || !project) {
    return (
      <main className="pf pf-projects pf-fill">
        <div className="pf-wrap pf-page">
          <div className="pf-page-head"><div><h1>That project does not exist</h1><p>It may have been renamed. The full list is one press away.</p></div></div>
          <GoLink to="/projects">All projects</GoLink>
        </div>
      </main>
    );
  }

  const links = ([
    [project.live_url, "Live site"], [project.demo_url, "Demo"], [project.github_url, "Source"], [project.docs_url, "Docs"],
  ] as const).filter(([href]) => hasText(href));

  const block = ([
    ["Role", project.project_role || (project.is_contributed ? "Contributor" : null)],
    ["When", project.timeline],
    ["Kind", hasText(project.category) ? categoryLabel(project.category) : null],
    ["Made with", project.language],
    ["State", project.status],
    ["Stars", project.stars ? String(project.stars) : null],
    ["Forks", project.forks ? String(project.forks) : null],
  ] as const).filter(([, value]) => hasText(value));

  const cover = hasText(project.hero_url) || hasText(project.hero_url_light);
  const forDevelopers = hasItems(project.tech_stack) || hasText(project.architecture) || hasText(project.getting_started) || hasText(project.readme);

  return (
    <main className="pf">
      <header className="pf-projects">
        <div className="pf-wrap pf-page">
          <Link className="pf-back" to="/projects"><ArrowLeft aria-hidden="true" />All projects</Link>
          <div className={`pf-plan ${cover ? "pf-plan-pic" : ""}`}>
            <div className="pf-plan-text">
              <div className="pf-title-row">
                <h1>{plainText(project.title)}</h1>
                {/* The page you are reading is where you notice it is wrong. */}
                {editing && <IconButton icon={Pencil} solid label={`Edit ${project.title}`} onClick={() => setOpen(true)} />}
              </div>
              {hasText(project.tagline) && <p className="pf-plan-line">{project.tagline}</p>}
              {/* The tagline is sometimes the description word for word. */}
              {normalise(project.description) !== normalise(project.tagline) && <p>{plainText(project.description)}</p>}
              {links.length > 0 && (
                <div className="pf-plan-links">
                  {links.map(([href, label], i) => (
                    <a key={label} className={i === 0 ? "pf-cta" : "pf-btn"} href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                  ))}
                </div>
              )}
            </div>
            {cover && (
              <div className="pf-plan-cover">
                <ThemedImage data-zoom="" dark={project.hero_url} light={project.hero_url_light} alt={`${plainText(project.title)} cover`} eager />
              </div>
            )}
            {block.length > 0 && (
              <dl className="pf-title-block">
                {block.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
              </dl>
            )}
          </div>
        </div>
      </header>

      <div className="pf-wrap pf-parts">
        {hasItems(project.metrics) && (
          <dl className="pf-numbers">
            {project.metrics.map((m) => (
              <div key={m.label}><dt>{m.label}</dt><dd className={m.value.length > 10 ? "pf-number-long" : undefined}>{m.value}</dd></div>
            ))}
          </dl>
        )}
        {hasText(project.overview) && <Part title="Overview"><LazyMarkdown>{project.overview}</LazyMarkdown></Part>}
        {hasText(project.problem) && <Part title="The problem" note="Why this exists"><LazyMarkdown>{project.problem}</LazyMarkdown></Part>}
        {hasItems(project.features) && (
          <Part title="What it does" wide>
            <div className="pf-features">
              {project.features.map((f) => <article key={f.title}><h3>{f.title}</h3>{hasText(f.description) && <p>{withCode(f.description)}</p>}</article>)}
            </div>
          </Part>
        )}
        {hasItems(project.images) && (
          <Part title="Screenshots" note="Press one to see it full size" wide>
            <ProjectGallery images={project.images} imagesLight={project.images_light} title={plainText(project.title)} />
          </Part>
        )}
        {hasItems(project.tags) && !forDevelopers && <p className="pf-tags">{project.tags.join(", ")}</p>}
      </div>

      {forDevelopers && (
        <div className="pf-developers">
          <div className="pf-wrap pf-parts">
            <p className="pf-lead-line">For developers</p>
            {hasItems(project.tech_stack) && (
              <Part title="Tech stack" wide>
                <dl className="pf-stack">
                  {project.tech_stack.map((t) => <div key={t.name}><dt>{t.name}</dt>{hasText(t.role) && <dd>{t.role}</dd>}</div>)}
                </dl>
                {hasItems(project.tags) && <p className="pf-tags">Also: {project.tags.join(", ")}</p>}
              </Part>
            )}
            {hasText(project.architecture) && <Part title="Architecture"><LazyMarkdown>{project.architecture}</LazyMarkdown></Part>}
            {hasText(project.getting_started) && <Part title="Getting started"><LazyMarkdown>{project.getting_started}</LazyMarkdown></Part>}
            {hasText(project.readme) && (
              // The longest thing on the page by far, so it waits to be asked for.
              <Part title="README" note="The project's own notes, in full">
                {readme && <div className="pf-readme"><LazyMarkdown>{project.readme}</LazyMarkdown></div>}
                <GoButton open={readme} onClick={() => setReadme(!readme)}>{readme ? "Close the README" : "Read the README"}</GoButton>
              </Part>
            )}
          </div>
        </div>
      )}

      <div className="pf-wrap pf-page-end"><GoLink to="/projects">See all projects</GoLink></div>
      <ProjectEditDialog projectId={project.id} open={open} onOpenChange={setOpen} onSaved={refetch} />
    </main>
  );
}

export default ProjectDetail;
