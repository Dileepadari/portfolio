/**
 * Which links can be shown on the page itself, and how.
 *
 * @module preview
 */

export type Kind = "image" | "pdf" | "frame";
export interface Shown { kind: Kind; src: string; href: string; name: string }

const IMAGE = /\.(png|jpe?g|webp|gif|avif|svg)$/i;

/** What a link points at, or null when it is a page to go to rather than a file to look at. */
export function previewOf(href: string, name = ""): Shown | null {
  let url: URL;
  try { url = new URL(href, window.location.href); } catch { return null; }
  if (!/^https?:$/.test(url.protocol)) return null;

  // Google shows a shared file inside another page only at this address.
  const drive = url.hostname === "drive.google.com" && url.pathname.match(/^\/file\/d\/([\w-]+)/);
  if (drive) return { kind: "frame", src: `https://drive.google.com/file/d/${drive[1]}/preview`, href: url.href, name };

  // GitHub's page about a file, rather than the file.
  const blob = url.hostname === "github.com" && url.pathname.match(/^\/([^/]+\/[^/]+)\/blob\/(.+)$/);
  const src = blob ? `https://raw.githubusercontent.com/${blob[1]}/${blob[2]}` : url.href;
  const path = new URL(src).pathname;
  const kind = /\.pdf$/i.test(path) ? "pdf" : IMAGE.test(path) ? "image" : null;
  return kind && { kind, src, href: url.href, name };
}

/** The file's own name, for saving it. */
export function fileName(src: string): string {
  const last = new URL(src, window.location.href).pathname.split("/").pop() || "file";
  try { return decodeURIComponent(last); } catch { return last; }
}
