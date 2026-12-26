/**
 * Every project, on the same squared paper as the home page section.
 *
 * The owner adds, edits, features and deletes projects from here too, since
 * changing a project from the sheet you are looking at beats a separate table.
 *
 * @module projects
 */

import { useDeferredValue, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Github, Pencil, Plus, Search, Star, StarOff, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { GoButton } from "@/components/GoLink";
import { IconButton } from "@/components/home/Editable";
import { Pick } from "@/components/Pick";
import { ProjectEditDialog, ProjectEditForm } from "@/components/ProjectEditDialog";
import { ProjectPicture } from "@/components/ProjectPicture";
import { ProjectsSkeleton } from "@/components/skeletons/pages";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useOwner } from "@/hooks/useOwner";
import { useProjects, useSiteSettings, type Project } from "@/hooks/usePortfolioData";
import { useRows } from "@/hooks/useRows";
import { adminApi } from "@/lib/adminApi";
import { homeText, plainText } from "@/lib/homeContent";
import { categoriesInUse, categoryLabel, matchesCategory } from "@/lib/projectCategories";
import { preventAccidentalDialogClose } from "@/lib/utils";

const PAGE_SIZE = 12;

const SORTS: Record<string, (a: Project, b: Project) => number> = {
  featured: (a, b) => Number(b.featured) - Number(a.featured) || a.order_index - b.order_index,
  updated: (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
  name: (a, b) => a.title.localeCompare(b.title),
};

const NEW_PROJECT: Project = {
  id: "", title: "", description: "", github_url: "", live_url: "", image_url: "", images: [], featured: false,
  order_index: 0, created_at: "", updated_at: "", is_contributed: false, stars: 0, forks: 0, language: "",
  language_color: "", tags: [], category: "",
};

export function Projects() {
  useDocumentMeta(
    "Projects | Dileep Adari",
    "Open source projects and repositories: distributed systems, IoT, web applications and the tooling around them."
  );
  const { data: projects, loading, error, refetch } = useProjects();
  const { settings } = useSiteSettings();
  const { editing, done } = useOwner();
  const save = useRows<Project>("projects", projects, refetch);
  const drawings = homeText(settings.home).drawings;

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [show, setShow] = useState("all");
  const [sort, setSort] = useState("featured");
  const [count, setCount] = useState(PAGE_SIZE);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const words = useDeferredValue(search).trim().toLowerCase();
  const end = useRef<HTMLDivElement>(null);

  // More sheets come in as the end of the list gets near. Watching again after
  // each batch is what keeps it going on a screen tall enough to show them all.
  useEffect(() => {
    if (!end.current || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver(([at]) => { if (at.isIntersecting) setCount((n) => n + PAGE_SIZE); }, { rootMargin: "500px" });
    watch.observe(end.current);
    return () => watch.disconnect();
  }, [count, projects.length, words, category, show]);

  if (loading && !projects.length) return <ProjectsSkeleton />;

  const languages = [...new Set(projects.map((p) => p.language).filter((l): l is string => !!l))].sort();
  const found = projects
    .filter((p) => !words || [p.title, p.tagline, p.description, p.language, ...(p.tags ?? [])].some((t) => t?.toLowerCase().includes(words)))
    .filter((p) => matchesCategory(p, category))
    .filter((p) =>
      show === "mine" ? !p.is_contributed
      : show === "contributed" ? p.is_contributed
      : show === "live" ? !!p.live_url
      : show === "all" || p.language === show)
    .sort(SORTS[sort]);
  const shown = found.slice(0, count);
  const contributed = projects.filter((p) => p.is_contributed).length;
  const live = projects.filter((p) => p.live_url).length;

  /** Any change of filter starts again from the first page. */
  const pick = (set: (v: string) => void) => (v: string) => { set(v); setCount(PAGE_SIZE); };
  const clear = () => { setSearch(""); setCategory("all"); setShow("all"); setCount(PAGE_SIZE); };

  const add = async (project: Partial<Project>) => {
    try {
      await adminApi.insert("projects", project);
      await refetch();
      setAdding(false);
      done(`${project.title} is added.`);
    } catch (e) {
      done(e instanceof Error ? e.message : "That project did not save.");
    }
  };

  const remove = async (project: Project) => {
    setDeleting(null);
    try {
      await adminApi.remove("projects", project.id);
      await refetch();
      done(`${project.title} is deleted.`);
    } catch (e) {
      done(e instanceof Error ? e.message : "That project did not delete.");
    }
  };

  return (
    <main className="pf pf-projects pf-fill">
      <div className="pf-wrap pf-page">
        <div className="pf-page-head">
          <div>
            <div className="pf-title-row">
              <h1>Projects</h1>
              {editing && <IconButton icon={Plus} solid label="Add a project" onClick={() => setAdding(true)} />}
            </div>
            {projects.length > 0 && (
              <p>
                All {projects.length} drawings in the set.
                {live > 0 && ` ${live} of them ${live === 1 ? "is" : "are"} live`}
                {live > 0 && (contributed > 0 ? `, and ${contributed} ${contributed === 1 ? "is" : "are"} my part in someone else's work.` : ".")}
              </p>
            )}
          </div>
        </div>

        {projects.length > 0 && (
          <div className="pf-filters">
            <label className="pf-find"><Search aria-hidden="true" /><span className="sr-only">Find a project</span>
              <input type="search" placeholder="Find a project" value={search} onChange={(e) => pick(setSearch)(e.target.value)} /></label>
            <Pick label="Kind of project" value={category} onChange={pick(setCategory)}
              options={categoriesInUse(projects).map((c) => [c, c === "all" ? "Every kind" : categoryLabel(c)] as const)} />
            <Pick label="Which projects" value={show} onChange={pick(setShow)}
              options={[["all", "Everything"], ["mine", "Made by me"], ...(contributed ? [["contributed", "Contributions"] as const] : []), ...(live ? [["live", "Live now"] as const] : [])]}
              more={{ title: "Made with", options: languages.map((l) => [l, l] as const) }} />
            <Pick label="Order" value={sort} onChange={pick(setSort)} options={[["featured", "Best first"], ["updated", "Newest first"], ["name", "A to Z"]]} />
          </div>
        )}

        {error && !projects.length ? (
          <p role="alert" className="pf-note">The projects did not load. <button type="button" className="pf-linklike" onClick={() => void refetch()}>Try again</button></p>
        ) : !projects.length ? (
          <p className="pf-note">There are no projects here yet.</p>
        ) : !found.length ? (
          <p className="pf-note" role="status">Nothing matches that. <button type="button" className="pf-linklike" onClick={clear}>Show everything</button></p>
        ) : (
          <div className="pf-sheets">
            {shown.map((p) => (
              <article key={p.id} className="pf-sheet pf-sheet-link">
                <ProjectPicture project={p} drawings={drawings} />
                <div>
                  <h2><Link to={p.slug ? `/projects/${p.slug}` : "/projects"}>{plainText(p.title)}</Link></h2>
                  <p className="pf-clamp-3">{plainText(p.tagline || p.description)}</p>
                  <div className="pf-sheet-foot">
                    <b className="pf-made">{[p.language, p.is_contributed && "contribution"].filter(Boolean).join(", ")}</b>
                    {p.featured && <Star className="pf-star" aria-label="Featured" />}
                    {p.live_url && <a className="pf-icon" href={p.live_url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.title}, live`} title="Live site"><ExternalLink aria-hidden="true" /></a>}
                    {p.github_url && <a className="pf-icon" href={p.github_url} target="_blank" rel="noopener noreferrer" aria-label={`Source code of ${p.title}`} title="Source code"><Github aria-hidden="true" /></a>}
                  </div>
                  {editing && (
                    <div className="pf-tools">
                      <IconButton icon={Pencil} solid label={`Edit ${p.title}`} onClick={() => setEditingId(p.id)} />
                      <IconButton icon={p.featured ? StarOff : Star} label={p.featured ? `Stop featuring ${p.title}` : `Feature ${p.title}`}
                        onClick={() => { save.update(p, { featured: !p.featured }, p.featured ? `${p.title} is no longer featured.` : `${p.title} is featured.`).catch((e: Error) => done(e.message)); }} />
                      <span className="pf-push"><IconButton icon={Trash2} danger label={`Delete ${p.title}`} onClick={() => setDeleting(p)} /></span>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {found.length > PAGE_SIZE && (
          <div className="pf-go-row">
            {shown.length < found.length && <div ref={end}><GoButton onClick={() => setCount(count + PAGE_SIZE)}>Show more</GoButton></div>}
            <span role="status">{shown.length < found.length ? `${shown.length} of ${found.length}` : `That is all ${found.length}`}</span>
          </div>
        )}
      </div>

      {adding && (
        <Dialog open onOpenChange={setAdding}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" {...preventAccidentalDialogClose}>
            <DialogHeader><DialogTitle>Add a project</DialogTitle></DialogHeader>
            <ProjectEditForm project={NEW_PROJECT} onSave={(data) => void add(data)} onCancel={() => setAdding(false)} />
          </DialogContent>
        </Dialog>
      )}
      <ProjectEditDialog projectId={editingId} open={!!editingId} onOpenChange={(open) => { if (!open) setEditingId(null); }} onSaved={refetch} />
      <ConfirmDelete what={deleting?.title} onCancel={() => setDeleting(null)} onConfirm={() => { if (deleting) void remove(deleting); }} />
    </main>
  );
}
