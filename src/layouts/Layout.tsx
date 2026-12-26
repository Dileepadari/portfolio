/**
 * The frame every page renders inside: the owner's bar, the menu, the page,
 * then the footer text an admin can edit.
 *
 * The home page draws its own menu, on top of its opening picture.
 *
 * @module app
 */

import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUp } from "lucide-react";
import { IconButton } from "@/components/home/Editable";
import { OwnerBar, SiteHeader } from "@/components/SiteHeader";
import { OwnerProvider, useOwner } from "@/hooks/useOwner";
import { useSiteSettings } from "@/hooks/usePortfolioData";
import { sanitizeHtml } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
}

/** True once the page is long enough that getting back up takes some scrolling. */
function useLongPage() {
  const [long, setLong] = useState(false);
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const look = new ResizeObserver(() => setLong(document.documentElement.scrollHeight > window.innerHeight * 1.5));
    look.observe(document.body);
    return () => look.disconnect();
  }, []);
  return long;
}

function Footer() {
  const long = useLongPage();
  const { settings } = useSiteSettings();
  const { isAdmin } = useOwner();
  return (
    <footer className="pf-footer">
      <div className="pf-wrap">
        <span>
          &copy; {new Date().getFullYear()} <span dangerouslySetInnerHTML={{ __html: sanitizeHtml(settings.footer_text || 'Dileepadari') }} />
        </span>
        <a href={settings.footer_github_url} target="_blank" rel="noopener noreferrer">Source code</a>
        {!isAdmin && <Link to="/auth">Owner sign in</Link>}
        {long && <IconButton icon={ArrowUp} label="Back to top" onClick={() => window.scrollTo({ top: 0 })} />}
      </div>
    </footer>
  );
}

export function Layout({ children }: LayoutProps) {
  const { pathname, hash } = useLocation();
  // A new page starts at its top, unless the address points at a section.
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <OwnerProvider>
      <div className="min-h-screen bg-background text-foreground">
        <OwnerBar />
        {pathname !== "/" && <SiteHeader />}
        {children}
        <Footer />
      </div>
    </OwnerProvider>
  );
}
