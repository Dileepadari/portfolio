/**
 * The landing page.
 *
 * The opening, a few words about the person, then one section per table. The
 * owner edits all of it here; see `components/home/Editable`.
 *
 * @module home
 */

import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { AdkRoom } from "@/components/home/AdkRoom";
import { AddNew, Editable, type Field, type Values } from "@/components/home/Editable";
import {
  AchievementsSection, EducationSection, ExperienceSection, LetterSection, ProjectsSection, SkillsSection, WritingSection,
} from "@/components/home/sections";
import { SiteHeader } from "@/components/SiteHeader";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useOwner } from "@/hooks/useOwner";
import { useRows } from "@/hooks/useRows";
import {
  useLanguages, usePersonalInfo, useSiteSettings, type Language, type PersonalHighlight, type PersonalInfo,
} from "@/hooks/usePortfolioData";
import { adminApi } from "@/lib/adminApi";
import { homeText, joinWords, plainText, type HomeText } from "@/lib/homeContent";
import photo from "@/assets/dileep.webp";

const s = (v: Values, k: string) => String(v[k] ?? "").trim();

const OPENING_FIELDS: Field[] = [
  { key: "name", label: "Name", required: true },
  { key: "line", label: "Opening line", kind: "long", required: true },
  { key: "a", label: "A is for ask", kind: "long", rows: 2 },
  { key: "d", label: "D is for design", kind: "long", rows: 2 },
  { key: "k", label: "K is for keep", kind: "long", rows: 2 },
];
const ABOUT_FIELDS: Field[] = [
  { key: "avatar_url", label: "Photo. Leave it empty to use the drawing.", kind: "image" },
  { key: "about", label: "About you, in large type", kind: "long" },
  { key: "bio", label: "More about you, in small type", kind: "long", rows: 5 },
  { key: "title", label: "Job title for the browser tab and search results", kind: "long", rows: 2 },
];
const HIGHLIGHT_FIELDS: Field[] = [
  { key: "title", label: "Title", required: true },
  { key: "description", label: "What it means", kind: "long", required: true },
];
const LANGUAGE_FIELDS: Field[] = [
  { key: "name", label: "Language", required: true },
  { key: "level", label: "Level", required: true, hint: "Native, Fluent, Conversational" },
];

function About({ info, text, saveInfo, saveBoth }: {
  info: PersonalInfo; text: HomeText;
  saveInfo: (patch: Partial<PersonalInfo>, note: string) => Promise<void>;
  saveBoth: (info: Partial<PersonalInfo>, text: Partial<HomeText>, note: string) => Promise<void>;
}) {
  const { editing } = useOwner();
  const spoken = useLanguages();
  const languages = useRows<Language>("languages", spoken.data, spoken.refetch);
  const highlights = (info.highlights ?? []) as PersonalHighlight[];
  const setHighlights = (next: PersonalHighlight[], note: string) => saveInfo({ highlights: next }, note);
  const bio = plainText(info.bio);
  return (
    <section className="pf-section pf-about" aria-label="About">
      <div className="pf-wrap pf-about-top">
        <img src={info.avatar_url || photo} alt={info.name} width="340" height="340" decoding="async"
          onError={(e) => { if (!e.currentTarget.src.endsWith(photo)) e.currentTarget.src = photo; }} />
        <div>
          {text.about && <p className="pf-about-big">{text.about}</p>}
          {bio && <p>{bio}</p>}
          {spoken.data.length > 0 && !editing && <p>I speak {joinWords(spoken.data.map((l) => l.name))}.</p>}
          <Editable name="about you" fields={ABOUT_FIELDS}
            values={{ avatar_url: info.avatar_url ?? "", about: text.about, bio: info.bio ?? "", title: info.title ?? "" }}
            onSave={(v) => saveBoth({ avatar_url: (s(v, "avatar_url") || null) as string, bio: s(v, "bio"), title: s(v, "title") }, { about: s(v, "about") }, "That part is saved.")} />
        </div>
      </div>
      {editing && (
        <div className="pf-wrap pf-languages">
          <h3>Languages you speak</h3>
          {spoken.data.map((l, i) => (
            <div key={l.id} className="pf-course">
              <p><b>{l.name}</b>, {l.level}</p>
              <Editable name={l.name} fields={LANGUAGE_FIELDS} values={{ name: l.name, level: l.level }}
                onSave={(v) => languages.update(l, { name: s(v, "name"), level: s(v, "level") }, `${s(v, "name")} is saved.`)}
                onRemove={() => languages.remove(l, `${l.name} is deleted.`)}
                onUp={i > 0 ? () => languages.move(i, i - 1, `${l.name} moved up.`) : undefined}
                onDown={i < spoken.data.length - 1 ? () => languages.move(i, i + 1, `${l.name} moved down.`) : undefined} />
            </div>
          ))}
          <AddNew label="Add a language" fields={LANGUAGE_FIELDS} onSave={(v) => languages.insert({ name: s(v, "name"), level: s(v, "level"), proficiency: 80, order_index: Math.max(-1, ...spoken.data.map((l) => l.order_index)) + 1 }, `${s(v, "name")} is added.`)} />
        </div>
      )}
      {(highlights.length > 0 || editing) && (
        <div className="pf-wrap pf-highlights">
          {highlights.map((h, i) => (
            <article key={`${h.title}-${i}`}>
              <h3>{plainText(h.title)}</h3>
              <p>{plainText(h.description)}</p>
              <Editable name={h.title} fields={HIGHLIGHT_FIELDS} values={{ title: h.title, description: h.description }}
                onSave={(v) => setHighlights(highlights.map((x, n) => (n === i ? { ...x, title: s(v, "title"), description: s(v, "description") } : x)), `${s(v, "title")} is saved.`)}
                onRemove={() => setHighlights(highlights.filter((_, n) => n !== i), `${h.title} is deleted.`)} />
            </article>
          ))}
          <AddNew label="Add a strength" fields={HIGHLIGHT_FIELDS} onSave={(v) => setHighlights([...highlights, { icon: "Layers", title: s(v, "title"), description: s(v, "description") }], `${s(v, "title")} is added.`)} />
        </div>
      )}
    </section>
  );
}

/** Walks to the section named in the address, once it is there to walk to. */
function useSectionLink(ready: boolean) {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!ready || !hash) return;
    const go = () => document.getElementById(hash.slice(1))?.scrollIntoView();
    go();
    // Sections above fill in as they load and push this one down.
    const again = setTimeout(go, 500);
    return () => clearTimeout(again);
  }, [ready, hash, key]);
}

export function Home() {
  const { data: info, error, refetch } = usePersonalInfo();
  const { settings, updateSetting, loading: settingsLoading } = useSiteSettings();
  const { done } = useOwner();
  const text = homeText(settings.home);

  useDocumentMeta(info ? `${info.name} | ${plainText(info.title)}` : undefined, info ? plainText(info.bio) || text.line : undefined);
  useSectionLink(!!info && !settingsLoading);

  const saveBoth = async (nextInfo: Partial<PersonalInfo>, nextText: Partial<HomeText>, note: string) => {
    if (!info) return;
    const old = Object.fromEntries(Object.keys(nextInfo).map((k) => [k, info[k as keyof PersonalInfo] ?? null]));
    const oldText = settings.home;
    const put = async (row: object, words: unknown) => {
      if (Object.keys(row).length) { await adminApi.update("personal_info", info.id, row); await refetch(); }
      if (Object.keys(nextText).length) await updateSetting("home", words as HomeText);
    };
    try {
      await put(nextInfo, { ...text, ...nextText });
    } catch (e) {
      // Two places are written. If the second fails, do not leave the first changed.
      if (Object.keys(nextInfo).length && Object.keys(nextText).length) {
        await adminApi.update("personal_info", info.id, old).then(refetch).catch(() => {});
      }
      throw e;
    }
    done(note, () => put(old, oldText ?? {}));
  };
  const saveInfo = (patch: Partial<PersonalInfo>, note: string) => saveBoth(patch, {}, note);
  const saveText = (patch: Partial<HomeText>, note: string) => saveBoth({}, patch, note);

  const name = plainText(info?.name) || "Dileep Kumar Adari";

  return (
    <main className="pf">
      <AdkRoom header={<SiteHeader />} meanings={text}>
        <div className="pf-hello">
          <h1>{name}</h1>
          <p>{text.line}</p>
          <div className="pf-hello-links">
            <Link className="pf-cta" to="/contact">Write to me</Link>
            {info?.github && <a href={info.github} target="_blank" rel="noopener noreferrer">GitHub</a>}
            {info?.linkedin && <a href={info.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
          </div>
          {info && (
            <Editable name="the opening" fields={OPENING_FIELDS} values={{ name: info.name, line: text.line, a: text.a, d: text.d, k: text.k }}
              onSave={(v) => saveBoth({ name: s(v, "name") }, { line: s(v, "line"), a: s(v, "a"), d: s(v, "d"), k: s(v, "k") }, "The opening is saved.")} />
          )}
        </div>
      </AdkRoom>
      {error && !info && (
        <p className="pf-wrap pf-waiting" role="alert">
          Some of this page did not load. <button type="button" className="pf-linklike" onClick={() => void refetch()}>Try again</button>
        </p>
      )}
      {info && <About info={info} text={text} saveInfo={saveInfo} saveBoth={saveBoth} />}
      <ExperienceSection />
      <SkillsSection firstName={name.split(" ")[0]} />
      <ProjectsSection drawings={text.drawings} saveDrawings={(drawings, note) => saveText({ drawings }, note)} />
      <EducationSection />
      <AchievementsSection />
      <WritingSection author={name} />
      {info && <LetterSection info={info} text={text} saveInfo={saveInfo} saveText={saveText} />}
    </main>
  );
}
