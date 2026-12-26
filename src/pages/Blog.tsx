/**
 * Every article, laid out like the front page of a paper: the newest one large,
 * the rest in columns below it.
 *
 * @module blog
 */

import { useDeferredValue, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { BlogPostForm, type PostDraft } from "@/components/BlogPostForm";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { Pick } from "@/components/Pick";
import { IconButton } from "@/components/home/Editable";
import { Article } from "@/components/home/sections";
import { PageSkeleton } from "@/components/skeletons/pages";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useOwner } from "@/hooks/useOwner";
import { addBlogPost, deleteBlogPost, updateBlogPost, useBlogPosts, usePersonalInfo, type BlogPost } from "@/hooks/usePortfolioData";
import { plainText } from "@/lib/homeContent";

export function Blog() {
  useDocumentMeta(
    "Writing | Dileep Adari",
    "Writing about engineering: testing, security, distributed systems and the things that break quietly."
  );
  const { data: posts, loading, error, refetch } = useBlogPosts();
  const { data: info } = usePersonalInfo();
  const { editing, done } = useOwner();
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("");
  const [form, setForm] = useState<BlogPost | "new" | null>(null);
  const [deleting, setDeleting] = useState<BlogPost | null>(null);
  const words = useDeferredValue(search).trim().toLowerCase();

  if (loading && !posts.length) return <PageSkeleton />;

  const all = posts.filter((p) => p.published || editing).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const tags = [...new Set(all.flatMap((p) => p.tags ?? []))].sort((a, b) => a.localeCompare(b));
  const found = all
    .filter((p) => !tag || p.tags?.includes(tag))
    .filter((p) => !words || [p.title, p.excerpt, ...(p.tags ?? [])].some((t) => t?.toLowerCase().includes(words)));
  const [lead, ...rest] = found;

  /** Throws on failure, so the form can keep what was typed and say why. */
  const save = async (draft: PostDraft) => {
    if (form && form !== "new") await updateBlogPost(form.id, draft);
    else await addBlogPost(draft);
    await refetch();
    setForm(null);
    done(`${draft.title} is saved.`);
  };

  const remove = async (post: BlogPost) => {
    setDeleting(null);
    try {
      await deleteBlogPost(post.id);
      await refetch();
      done(`${post.title} is deleted.`);
    } catch (e) {
      done(e instanceof Error ? e.message : "That article did not delete.");
    }
  };

  const show = (p: BlogPost, big?: boolean) => (
    <Article key={p.id} post={p} big={big} heading="h2">
      {editing && (
        <div className="pf-tools">
          <IconButton icon={Pencil} solid label={`Edit ${p.title}`} onClick={() => setForm(p)} />
          <IconButton icon={Trash2} danger label={`Delete ${p.title}`} onClick={() => setDeleting(p)} />
        </div>
      )}
    </Article>
  );

  return (
    <main className="pf">
      <div className="pf-wrap pf-page">
        <div className="pf-masthead">
          <div className="pf-title-row">
            <h1>Writing</h1>
            {editing && <IconButton icon={Plus} solid label="Write a new article" onClick={() => setForm("new")} />}
          </div>
          <b>Written by {plainText(info?.name) || "Dileep Kumar Adari"}</b>
        </div>

        {/* With a handful of articles there is nothing to search through. */}
        {all.length > 4 && (
          <div className="pf-filters pf-filters-two">
            <label className="pf-find"><Search aria-hidden="true" /><span className="sr-only">Find an article</span>
              <input type="search" placeholder="Find an article" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
            <Pick label="Subject" value={tag} onChange={setTag} options={[["", "Every subject"], ...tags.map((t) => [t, t] as const)]} />
          </div>
        )}

        {error && !posts.length ? (
          <p role="alert" className="pf-note">The articles did not load. <button type="button" className="pf-linklike" onClick={() => void refetch()}>Try again</button></p>
        ) : !lead ? (
          <p className="pf-note" role="status">
            {all.length ? <>Nothing matches that. <button type="button" className="pf-linklike" onClick={() => { setSearch(""); setTag(""); }}>Show everything</button></> : "Nothing is published here yet."}
          </p>
        ) : (
          <div className="pf-front">
            {show(lead, true)}
            {rest.length > 0 && <div className="pf-columns">{rest.map((p) => show(p))}</div>}
          </div>
        )}
      </div>
      {form && <BlogPostForm post={form === "new" ? undefined : form} onSave={save} onClose={() => setForm(null)} />}
      <ConfirmDelete what={deleting?.title} onCancel={() => setDeleting(null)} onConfirm={() => { if (deleting) void remove(deleting); }} />
    </main>
  );
}
