/**
 * The menu at the top of every page, and the bar above it that only the owner
 * sees.
 *
 * One line at every width: when the links would not fit beside the logo they go
 * behind a Menu button instead of wrapping.
 *
 * @module app
 */

import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Eye, LayoutGrid, LogOut, Pencil, Settings, Undo2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/home/Editable";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/hooks/useAuth";
import { useOwner } from "@/hooks/useOwner";
import { usePersonalInfo, useSiteSettings } from "@/hooks/usePortfolioData";
import logoLong from "@/assets/logo-long.png";
import logoLongWhite from "@/assets/logo-long-white.png";
import logoMark from "@/assets/logo-mark.png";
import bundledResume from "@/assets/portfolio.pdf";

/** What visitors look for first comes first. */
const LINKS = [
  ["Projects", "/projects"],
  ["Experience", "/#experience"],
  ["Skills", "/#skills"],
  ["Writing", "/blog"],
  ["Contact", "/contact"],
] as const;

export function OwnerBar() {
  const { user, signOut } = useAuth();
  const { isAdmin, asVisitor, setAsVisitor, note, undo } = useOwner();
  const { settings } = useSiteSettings();
  const { pathname } = useLocation();
  if (!isAdmin || !user) return null;
  const canEdit = pathname !== "/settings";
  const apps = settings.admin_quick_links ?? [];
  const text = note || (canEdit ? "Press a pencil to change something." : "");
  return (
    <div className="pf-owner">
      <div className="pf-wrap">
        <span className="pf-owner-who"><img src={logoMark} alt="" /><b title={`Signed in as ${user.username}`}><span className="max-[759px]:sr-only">Signed in as </span>{user.username}</b></span>
        <span role="status" className="pf-owner-note">{canEdit && asVisitor ? "This is what everyone else sees." : text}</span>
        <span className="pf-owner-acts">
          {canEdit && undo && !asVisitor && <IconButton icon={Undo2} label="Undo the last change" onClick={() => void undo()} />}
          {canEdit && <IconButton icon={asVisitor ? Pencil : Eye} label={asVisitor ? "Back to editing" : "See it as a visitor"} onClick={() => setAsVisitor(!asVisitor)} />}
          {apps.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="pf-icon" aria-label="Your other apps" title="Your other apps"><LayoutGrid aria-hidden="true" /></button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {apps.map((l) => (
                  <DropdownMenuItem key={l.url} asChild className="cursor-pointer text-base">
                    <a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Link to="/settings" className="pf-icon" aria-label="Site settings" title="Site settings"><Settings aria-hidden="true" /></Link>
          <IconButton icon={LogOut} label="Sign out" onClick={() => void signOut()} />
        </span>
      </div>
    </div>
  );
}

export function SiteHeader() {
  const { pathname, hash, key } = useLocation();
  const { data: info } = usePersonalInfo();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [key]);

  const resume = info?.resume_url || bundledResume;
  const links = LINKS.map(([label, path]) => {
    // Three of these are pages of their own; the others are places on the home page.
    const here = path.startsWith("/#") ? pathname === "/" && path === `/${hash}` : pathname === path || pathname.startsWith(`${path}/`);
    return <Link key={label} to={path} aria-current={here ? "page" : undefined}>{label}</Link>;
  });

  return (
    <header className="pf-header" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <div className="pf-wrap pf-header-row">
        <Link to="/" className="pf-logo" aria-label="ADK Dev, home" onClick={() => { if (pathname === "/") window.scrollTo({ top: 0 }); }}>
          <img src={logoLong} alt="ADK Dev, living for dev" className="pf-only-light" />
          <img src={logoLongWhite} alt="" className="pf-only-dark" />
        </Link>
        <nav className="pf-links" aria-label="Main">{links}</nav>
        <div className="pf-header-end">
          <a className="pf-resume" href={resume} target="_blank" rel="noopener noreferrer">Résumé</a>
          <ThemeToggle />
          <button type="button" className="pf-btn pf-menu-btn" aria-expanded={open} aria-controls="pf-menu" onClick={() => setOpen(!open)}>
            <span className="pf-bars" aria-hidden="true"><i /><i /></span>{open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      {/* Always here, so it can slide open and shut. Shut, nothing in it can be reached. */}
      <div className="pf-drawer" data-open={open} inert={!open}>
        <nav id="pf-menu" className="pf-wrap pf-menu" aria-label="Main">
          {links}
          <a href={resume} target="_blank" rel="noopener noreferrer">Résumé</a>
        </nav>
      </div>
    </header>
  );
}
