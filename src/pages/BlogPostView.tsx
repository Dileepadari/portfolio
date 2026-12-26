/**
 * One article, addressed by slug, plus its likes and comment thread.
 *
 * Likes are attributed to a generated visitor id rather than an account,
 * because the site has no public sign-up and asking a reader to register in
 * order to like an article would mean nobody ever does.
 *
 * @module blog
 */

import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, Heart, Link2, Reply, Trash2 } from "lucide-react";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { GoLink } from "@/components/GoLink";
import { Markdown } from "@/components/Markdown";
import { IconButton } from "@/components/home/Editable";
import { PageSkeleton } from "@/components/skeletons/pages";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
import { useAuth } from "@/hooks/useAuth";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import {
  addBlogComment, adminDeleteBlogComment, deleteBlogComment, useBlogComments, useBlogLike, useBlogPosts,
  type BlogComment,
} from "@/hooks/usePortfolioData";
import { plainText, sourceName } from "@/lib/homeContent";
import { getVisitorId, ownsComment } from "@/lib/visitor";

const fullDate = (date: string) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const minutes = (text: string) => Math.max(1, Math.ceil(text.split(/\s+/).length / 200));

export function BlogPostView() {
  const { slug } = useParams<{ slug: string }>();
  const { data: posts, loading, error, refetch } = useBlogPosts();
  const post = posts.find((p) => p.slug === slug && p.published);
  const outside = post?.external_link;
  const { toast } = useToast();
  const { isLiked, likeCount, toggleLike, loading: likeLoading } = useBlogLike(post && !outside ? post.id : "");

  // A shared link should preview as the article, not as the site.
  useDocumentMeta(post ? `${plainText(post.title)} | Dileep Adari` : undefined, post?.excerpt ?? undefined);

  if (loading && !posts.length) return <PageSkeleton />;

  const back = <Link className="pf-back" to="/blog"><ArrowLeft aria-hidden="true" />All writing</Link>;

  if (!post) {
    return (
      <main className="pf"><div className="pf-wrap pf-page">
        <div className="pf-page-head"><div>
          <h1>{error ? "This article did not load" : "There is no article here"}</h1>
          <p>{error ? "Check your connection and try again." : "It may have been taken down, or the link may have a typo."}</p>
        </div></div>
        {error ? <button type="button" className="pf-cta" onClick={() => void refetch()}>Try again</button> : <GoLink to="/blog">All writing</GoLink>}
      </div></main>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({ title: "Link copied" });
    } catch {
      toast({ title: "The link did not copy", variant: "destructive" });
    }
  };

  return (
    <main className="pf">
      <article className="pf-wrap pf-page">
        {back}
        <header className="pf-story-head">
          <h1>{plainText(post.title)}</h1>
          {post.excerpt && <p>{plainText(post.excerpt)}</p>}
        </header>
        {post.image_url && <img data-zoom className="pf-story-pic" src={post.image_url} alt="" decoding="async" />}
        <div className="pf-story">
          <aside>
            <b>{fullDate(post.created_at)}</b>
            {!outside && <span>{minutes(post.content)} minute read</span>}
            {!!post.tags?.length && <span className="pf-tags">{post.tags.join(", ")}</span>}
            <div className="pf-tools">
              {!outside && (
                <button type="button" className="pf-btn pf-like" aria-pressed={isLiked} onClick={toggleLike} disabled={likeLoading} title={isLiked ? "Take back your like" : "Like this article"}>
                  <Heart aria-hidden="true" /><span className="sr-only">Like, </span>{likeCount}
                </button>
              )}
              <IconButton icon={Link2} label="Copy the link" onClick={() => void copy()} />
            </div>
          </aside>
          {outside ? (
            <div>
              <p>This one is published on another site.</p>
              <p className="pf-more"><a className="pf-cta pf-go" href={outside} target="_blank" rel="noopener noreferrer">Read it on {sourceName(outside)}<ExternalLink aria-hidden="true" /></a></p>
            </div>
          ) : <div><Markdown>{post.content}</Markdown></div>}
        </div>
      </article>
      {!outside && <Comments postId={post.id} />}
    </main>
  );
}

function Comments({ postId }: { postId: string }) {
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const { data: comments, loading, refetch } = useBlogComments(postId);
  const [name, setName] = useState(user?.username || "");
  const [email, setEmail] = useState("");
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<BlogComment | null>(null);

  const send = async (content: string, parent?: string) => {
    if (!content.trim()) return;
    if (!name.trim()) { toast({ title: "Add your name first", variant: "destructive" }); return; }
    setBusy(true);
    try {
      await addBlogComment({
        blog_post_id: postId, parent_comment_id: parent, author_name: name.trim(), author_email: email.trim() || undefined,
        content: content.trim(), visitor_id: getVisitorId(), is_approved: true,
      });
      if (parent) { setReply(""); setReplyTo(null); } else setText("");
      refetch();
    } catch {
      toast({ title: "Your comment did not post. Try again.", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (comment: BlogComment) => {
    setDeleting(null);
    try {
      // The owner can remove any comment, a visitor only their own. The server
      // checks either way; this only picks the right door.
      await (isAdmin ? adminDeleteBlogComment(comment.id) : deleteBlogComment(comment.id));
      refetch();
    } catch {
      toast({ title: "That comment did not delete", variant: "destructive" });
    }
  };

  const show = (c: BlogComment) => (
    <li key={c.id}>
      <div className="pf-letter-row">
        <div><b>{c.author_name}</b> <span className="pf-quiet">{fullDate(c.created_at)}</span><p>{c.content}</p></div>
        <span className="pf-row-acts">
          <IconButton icon={Reply} label={`Reply to ${c.author_name}`} onClick={() => setReplyTo(replyTo === c.id ? null : c.id)} />
          {/* The public read never returns a visitor id, because that is what the
              delete rule trusts. This asks what this browser itself posted. */}
          {(isAdmin || ownsComment(c.id)) && <IconButton icon={Trash2} danger label={`Delete the comment by ${c.author_name}`} onClick={() => setDeleting(c)} />}
        </span>
      </div>
      {replyTo === c.id && (
        <form className="pf-reply" onSubmit={(e) => { e.preventDefault(); void send(reply, c.id); }}>
          {!name.trim() && <label className="pf-field"><span className="pf-label">Your name</span><input onBlur={(e) => setName(e.target.value)} /></label>}
          <label className="pf-field"><span className="pf-label">Your reply</span><textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} /></label>
          <div className="pf-tools"><button type="submit" className="pf-btn pf-btn-solid" disabled={busy}>{busy ? "Posting..." : "Post the reply"}</button><button type="button" className="pf-btn" onClick={() => setReplyTo(null)}>Cancel</button></div>
        </form>
      )}
      {!!c.replies?.length && <ul className="pf-replies">{c.replies.map(show)}</ul>}
    </li>
  );

  return (
    <section className="pf-section pf-contact" aria-labelledby="comments-title">
      <div className="pf-wrap pf-comments">
        <div>
          <h2 id="comments-title">Comments</h2>
          {loading && !comments.length ? <p className="pf-note">Loading...</p> : comments.length ? <ul>{comments.map(show)}</ul> : <p className="pf-note">Nobody has written one yet.</p>}
        </div>
        <form className="pf-form" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(text); }}>
          <div className="pf-form-grid">
            <label className="pf-field"><span className="pf-label">Your name</span><input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
            <label className="pf-field"><span className="pf-label">Email, if you want</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
            <label className="pf-field pf-field-wide"><span className="pf-label">Your comment</span><textarea required rows={4} value={text} onChange={(e) => setText(e.target.value)} /></label>
          </div>
          <div className="pf-tools"><button type="submit" className="pf-cta" disabled={busy}>{busy ? "Posting..." : "Post it"}</button></div>
        </form>
      </div>
      <ConfirmDelete what={deleting ? "this comment" : undefined} onCancel={() => setDeleting(null)} onConfirm={() => { if (deleting) void remove(deleting); }} />
    </section>
  );
}
