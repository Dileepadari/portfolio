/**
 * The few things that have no place on the pages themselves: the footer, the
 * sign-in page, the links to other apps, and the key Cherry uses.
 *
 * @module admin
 */

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AiKeySettings, AppSwitcher } from "@completeos/ui";
import { GoLink } from "@/components/GoLink";
import { IconButton } from "@/components/home/Editable";
import { PageSkeleton } from "@/components/skeletons/pages";
import { useAdmin } from "@/hooks/useAdmin";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useSiteSettings, type AdminQuickLink } from "@/hooks/usePortfolioData";
import { GATEWAY_URL, session } from "@/lib/session";

const TEXTS = ["footer_text", "footer_github_url", "auth_title", "auth_description"] as const;
type Texts = Record<(typeof TEXTS)[number], string>;

export function Settings() {
  useDocumentMeta("Settings | Dileep Adari");
  const { isAdmin, loading: adminLoading } = useAdmin();
  const { settings, loading, updateSetting } = useSiteSettings();
  const [texts, setTexts] = useState<Texts>({ footer_text: "", footer_github_url: "", auth_title: "", auth_description: "" });
  const [links, setLinks] = useState<AdminQuickLink[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);

  useEffect(() => {
    setTexts(Object.fromEntries(TEXTS.map((k) => [k, settings[k] ?? ""])) as Texts);
    setLinks(settings.admin_quick_links ?? []);
  }, [settings]);

  if (adminLoading || loading) return <PageSkeleton />;

  if (!isAdmin) {
    return (
      <main className="pf pf-fill"><div className="pf-wrap pf-page">
        <div className="pf-page-head"><div><h1>This page is private</h1><p>Only the owner of the site can change its settings.</p></div></div>
        <GoLink to="/">Go to the home page</GoLink>
      </div></main>
    );
  }

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      await Promise.all([
        ...TEXTS.map((k) => updateSetting(k, texts[k])),
        updateSetting("admin_quick_links", links.filter((l) => l.label && l.url)),
      ]);
      setNote({ text: "Saved." });
    } catch (err) {
      setNote({ text: err instanceof Error ? err.message : "That did not save. Try again.", bad: true });
    } finally {
      setBusy(false);
    }
  };

  const text = (key: keyof Texts, label: string) => (
    <label className="pf-field"><span className="pf-label">{label}</span>
      <input value={texts[key]} onChange={(e) => setTexts((old) => ({ ...old, [key]: e.target.value }))} /></label>
  );
  const change = (i: number, patch: Partial<AdminQuickLink>) => setLinks((old) => old.map((l, n) => (n === i ? { ...l, ...patch } : l)));

  return (
    <main className="pf pf-fill">
      <div className="pf-wrap pf-page">
        <div className="pf-page-head">
          <div><h1>Site settings</h1><p>Everything else is changed on the page itself, with the pencils.</p></div>
          <AppSwitcher align="end" current="portfolio" hasApp={(app) => session.hasApp(app)} />
        </div>
        <form className="pf-settings" onSubmit={save}>
          <section><h2>Foot of every page</h2><div className="pf-form-grid">{text("footer_text", "Text")}{text("footer_github_url", "Source code link")}</div></section>
          <section><h2>Sign-in page</h2><div className="pf-form-grid">{text("auth_title", "Title")}{text("auth_description", "Line below it")}</div></section>
          <section>
            <div className="pf-title-row"><h2>Your other apps</h2><IconButton icon={Plus} solid label="Add a link" onClick={() => setLinks([...links, { label: "", url: "" }])} /></div>
            <p className="pf-note">These open from the grid button in the bar at the top. Only you see them.</p>
            {links.map((l, i) => (
              <div key={i} className="pf-link-row">
                <label className="pf-field"><span className="sr-only">Name of link {i + 1}</span><input value={l.label} placeholder="Name" onChange={(e) => change(i, { label: e.target.value })} /></label>
                <label className="pf-field"><span className="sr-only">Address of link {i + 1}</span><input value={l.url} placeholder="https://" onChange={(e) => change(i, { url: e.target.value })} /></label>
                <IconButton icon={Trash2} danger label={`Remove ${l.label || "this link"}`} onClick={() => setLinks(links.filter((_, n) => n !== i))} />
              </div>
            ))}
          </section>
          <div className="pf-tools">
            <button type="submit" className="pf-cta" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
            <span role="status" className={note?.bad ? "pf-form-error" : undefined}>{note?.text}</span>
          </div>
        </form>
        <section className="pf-ai-key"><AiKeySettings baseUrl={GATEWAY_URL} getAccessToken={() => session.getAccessToken()} /></section>
      </div>
    </main>
  );
}
