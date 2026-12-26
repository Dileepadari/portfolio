/**
 * What stands on a page while it loads. Each has the shape of the page it is
 * waiting for, so the content arriving does not move anything.
 *
 * @module ui
 */

const Bone = ({ className = "" }: { className?: string }) => <span aria-hidden="true" className={`pf-bone animate-pulse ${className}`} />;

const Sheets = ({ count }: { count: number }) => (
  <div className="pf-sheets">
    {Array.from({ length: count }, (_, i) => <div key={i} className="pf-sheet pf-sheet-waiting"><div><Bone /><Bone /></div></div>)}
  </div>
);

export function ProjectsSkeleton() {
  return (
    <main className="pf pf-projects pf-fill" aria-busy="true">
      <div className="pf-wrap pf-page"><Bone className="pf-bone-title" /><Bone /><Sheets count={6} /></div>
    </main>
  );
}

export function ProjectDetailSkeleton() {
  return (
    <main className="pf" aria-busy="true">
      <header className="pf-projects"><div className="pf-wrap pf-page"><Bone className="pf-bone-title" /><Bone /><Bone /></div></header>
      <div className="pf-wrap pf-page"><Bone /><Bone /><Bone /></div>
    </main>
  );
}

/** Articles, one article, the letter, settings and signing in. */
export function PageSkeleton() {
  return (
    <main className="pf" aria-busy="true">
      <div className="pf-wrap pf-page pf-waiting-page"><Bone className="pf-bone-title" /><Bone /><Bone /><Bone /></div>
    </main>
  );
}
