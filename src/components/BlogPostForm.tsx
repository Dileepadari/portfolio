/**
 * Writing or changing an article, in a pop-up form.
 *
 * An article is either written here or lives on another site, in which case the
 * link is enough and the text can stay empty.
 *
 * @module blog
 */

import { useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ImageUploadField } from "@/components/ImageUploadField";
import type { BlogPost } from "@/hooks/usePortfolioData";
import { slugFrom, splitList } from "@/lib/homeContent";
import { preventAccidentalDialogClose } from "@/lib/utils";

export type PostDraft = Omit<BlogPost, "id" | "created_at" | "updated_at">;

export function BlogPostForm({ post, onSave, onClose }: { post?: BlogPost; onSave: (draft: PostDraft) => Promise<void>; onClose: () => void }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [link, setLink] = useState(post?.external_link ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [image, setImage] = useState(post?.image_url ?? "");
  const [tags, setTags] = useState((post?.tags ?? []).join(", "));
  const [published, setPublished] = useState(post?.published ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const address = slug.trim() || slugFrom(title);
    if (!title.trim() || !address) return setError("Give it a title first.");
    if (!link.trim() && !content.trim()) return setError("Write the article, or add the link to it.");
    setBusy(true);
    setError("");
    try {
      await onSave({
        title: title.trim(),
        slug: address,
        content: content.trim() || "External content",
        // Null, not undefined: an emptied field has to be written as empty.
        excerpt: (excerpt.trim() || null) as string,
        external_link: (link.trim() || null) as string,
        image_url: (image.trim() || null) as string,
        tags: splitList(tags),
        published,
        order_index: post?.order_index ?? 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not save. Try again.");
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto" {...preventAccidentalDialogClose}>
        <DialogHeader><DialogTitle>{post ? "Edit the article" : "Write an article"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} noValidate>
          <div className="pf-form-grid">
            <label className="pf-field pf-field-wide"><span className="pf-label">Title</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></label>
            <label className="pf-field pf-field-wide"><span className="pf-label">What it is about</span>
              <textarea rows={3} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} /></label>
            <label className="pf-field"><span className="pf-label">Link, if it is on another site</span>
              <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" /></label>
            <label className="pf-field"><span className="pf-label">Address on this site</span>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder={slugFrom(title)} /></label>
            {!link.trim() && (
              <label className="pf-field pf-field-wide"><span className="pf-label">The article, in Markdown</span>
                <textarea rows={12} value={content} onChange={(e) => setContent(e.target.value)} /></label>
            )}
            <label className="pf-field pf-field-wide"><span className="pf-label">Subjects, with commas between</span>
              <input value={tags} onChange={(e) => setTags(e.target.value)} /></label>
            <div className="pf-field pf-field-wide"><span className="pf-label">Picture</span>
              <ImageUploadField value={image} onChange={setImage} fileType="images" /></div>
            <label className="pf-field pf-check"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /><span>Visitors can see it</span></label>
          </div>
          <p role="alert" className="pf-form-error">{error}</p>
          <div className="pf-tools">
            <button type="submit" className="pf-btn pf-btn-solid" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
            <button type="button" className="pf-btn" onClick={onClose} disabled={busy}>Cancel</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
