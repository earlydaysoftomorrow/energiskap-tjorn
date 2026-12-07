/**
 * Minimal HTML-sanitizer för inline rich-text redigering.
 *
 * Tillåter: b, strong, i, em, u, a (href, target, rel), br.
 * Konverterar allt annat till ren text, behåller noll text-nodes och tar
 * bort farliga attribut. Räcker som skyddsnät för den betrodda
 * medlems-redigeringen — inte menat som en komplett XSS-barriär.
 */

const ALLOWED_TAGS = new Set(["B", "STRONG", "I", "EM", "U", "A", "BR"]);

function sanitizeNode(node: Node, doc: Document): Node[] {
  if (node.nodeType === Node.TEXT_NODE) {
    return [doc.createTextNode(node.textContent ?? "")];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const el = node as Element;
  const tag = el.tagName.toUpperCase();

  // Convert <div> and <p> from paste into a single <br> separator.
  if (tag === "DIV" || tag === "P") {
    const out: Node[] = [];
    el.childNodes.forEach((child) => {
      out.push(...sanitizeNode(child, doc));
    });
    // Separate block-level content with a <br> so paragraphs don't merge.
    out.push(doc.createElement("br"));
    return out;
  }

  if (!ALLOWED_TAGS.has(tag)) {
    // Keep text content from disallowed wrappers like <span>, <font>.
    const out: Node[] = [];
    el.childNodes.forEach((child) => {
      out.push(...sanitizeNode(child, doc));
    });
    return out;
  }

  const clone = doc.createElement(tag.toLowerCase());
  if (tag === "A") {
    const href = (el.getAttribute("href") || "").trim();
    if (/^(https?:|mailto:|\/)/i.test(href)) {
      clone.setAttribute("href", href);
      clone.setAttribute("target", "_blank");
      clone.setAttribute("rel", "noopener noreferrer");
    }
  }
  el.childNodes.forEach((child) => {
    sanitizeNode(child, doc).forEach((c) => clone.appendChild(c));
  });
  return [clone];
}

export function sanitizeInlineHtml(dirty: string): string {
  if (typeof window === "undefined") return stripTagsServerSide(dirty);
  const doc = document.implementation.createHTMLDocument("x");
  const template = doc.createElement("div");
  template.innerHTML = dirty;
  const out = doc.createElement("div");
  template.childNodes.forEach((n) => {
    sanitizeNode(n, doc).forEach((c) => out.appendChild(c));
  });
  // Trim trailing <br> separators left over from paragraph splitting.
  while (out.lastChild && out.lastChild.nodeType === Node.ELEMENT_NODE &&
    (out.lastChild as Element).tagName === "BR") {
    out.removeChild(out.lastChild);
  }
  return out.innerHTML;
}

/**
 * Server-side fallback: ultra-simple whitelist via regex. Används när vi
 * renderar lagrad HTML från servern utan att gå via DOM. Bra skydd eftersom
 * vi aldrig renderar user-content från anonymous — bara medlemmar skriver.
 */
export function stripTagsServerSide(html: string): string {
  // Ta bort `<script>` + `<style>` + `<iframe>` blocks helt (inkl. innehåll).
  const noScripts = html.replace(/<(script|style|iframe)[^>]*>[\s\S]*?<\/\1>/gi, "");
  // Ta bort on*-attribut och javascript:-URL:er.
  return noScripts
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "")
    .replace(/javascript:/gi, "");
}

/**
 * Är strängen bara plain text (inga HTML-taggar)?
 * Används för bakåtkompatibilitet: block.text utan taggar kan renderas som
 * plain text utan rich-text wrappning.
 */
export function isPlainText(s: string): boolean {
  return !/[<>]/.test(s);
}
