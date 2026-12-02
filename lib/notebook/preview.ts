/* ============================================================
   NOTEBOOK — LIVE PREVIEW HELPERS
   Handle inline CSS/JS + navigation antar HTML dalam satu folder
   ============================================================ */

export type SiblingFile = {
  title: string;
  content: string;
};

/* ============================================================
   HELPERS
   ============================================================ */
export function fileName(title: string): string {
  const parts = (title || "").split("/");
  return parts[parts.length - 1].trim();
}

export function isPreviewableHtml(
  title: string,
  content: string
): boolean {
  const lower = (title || "").toLowerCase();
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return true;
  return /<!DOCTYPE\s+html/i.test(content) || /<html[\s>]/i.test(content);
}

function resolveSibling(
  ref: string,
  siblings: SiblingFile[]
): SiblingFile | null {
  const clean = ref
    .replace(/^\.\//, "")
    .split("?")[0]
    .split("#")[0]
    .trim();
  return (
    siblings.find(
      (s) => fileName(s.title).toLowerCase() === clean.toLowerCase()
    ) || null
  );
}

function findHtmlSibling(
  siblings: SiblingFile[]
): SiblingFile | null {
  const indexHtml = siblings.find(
    (s) => s.title.toLowerCase() === "index.html"
  );
  if (indexHtml) return indexHtml;

  const html = siblings.find((s) => {
    const lower = s.title.toLowerCase();
    return lower.endsWith(".html") || lower.endsWith(".htm");
  });
  if (html) return html;

  return (
    siblings.find((s) => {
      const c = s.content.trim();
      return /<!DOCTYPE\s+html/i.test(c) || /<html[\s>]/i.test(c);
    }) || null
  );
}

/* ============================================================
   NAVIGATION INTERCEPTOR — VSCode Live Server style
   ============================================================ */
const NAVIGATION_INTERCEPTOR = `<script data-nav-interceptor="true">
(function(){
  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest && e.target.closest('a');
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href) return;

    /* Skip: external, anchor, mailto, tel, javascript, data */
    if (/^(https?:|mailto:|tel:|#|\\/\\/|javascript:|data:)/i.test(href)) return;

    /* Skip: target=_blank, download */
    if (a.target === '_blank' || a.hasAttribute('download')) return;

    e.preventDefault();
    e.stopPropagation();

    try {
      window.parent.postMessage({
        type: 'notepad-navigate',
        href: href
      }, '*');
    } catch (err) {
      console.error('[preview] navigate error:', err);
    }
  }, true);
})();
</script>`;

/* ============================================================
   BUILD PREVIEW HTML
   ============================================================ */
export function buildPreviewHtml(
  htmlContent: string,
  siblings: SiblingFile[]
): string {
  let html = htmlContent;

  /* 1. Inline <link rel="stylesheet"> */
  html = html.replace(
    /<link\b[^>]*\brel=["']stylesheet["'][^>]*\/?>/gi,
    (tag) => {
      const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
      if (!hrefMatch) return tag;
      const file = resolveSibling(hrefMatch[1], siblings);
      if (!file) return tag;
      return `<style data-src="${hrefMatch[1]}">\n${file.content}\n</style>`;
    }
  );

  /* 2. Inline <script src> */
  html = html.replace(
    /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
    (tag, src) => {
      const file = resolveSibling(src, siblings);
      if (!file) return tag;
      return `<script data-src="${src}">\n${file.content}\n</script>`;
    }
  );

  /* 3. Base target untuk link external */
  if (!/<base\b/i.test(html)) {
    if (/<head([^>]*)>/i.test(html)) {
      html = html.replace(
        /<head([^>]*)>/i,
        `<head$1>\n<base target="_blank">`
      );
    } else {
      html = `<base target="_blank">\n${html}`;
    }
  }

  /* 4. ⚡ Inject navigation interceptor */
  if (/<\/head>/i.test(html)) {
    html = html.replace(
      /<\/head>/i,
      `${NAVIGATION_INTERCEPTOR}\n</head>`
    );
  } else if (/<head([^>]*)>/i.test(html)) {
    html = html.replace(
      /<head([^>]*)>/i,
      `<head$1>\n${NAVIGATION_INTERCEPTOR}`
    );
  } else {
    html = `${NAVIGATION_INTERCEPTOR}\n${html}`;
  }

  return html;
}

/* ============================================================
   BUILD CONNECTED PREVIEW
   ============================================================ */
export function buildConnectedPreview(
  currentCode: string,
  currentFilename: string,
  currentLanguage: string,
  siblings: SiblingFile[]
): string | null {
  const lowerName = (currentFilename || "").toLowerCase();
  const isCurrentHtml =
    currentLanguage === "html" ||
    lowerName.endsWith(".html") ||
    lowerName.endsWith(".htm");

  if (isCurrentHtml) {
    return buildPreviewHtml(currentCode, siblings);
  }

  if (currentLanguage === "css") {
    const htmlSibling = findHtmlSibling(siblings);

    if (htmlSibling) {
      const hasCssSibling = siblings.some((s) =>
        s.title.toLowerCase().endsWith(".css")
      );

      const updatedSiblings = siblings.map((s) => {
        if (s.title.toLowerCase().endsWith(".css")) {
          return { ...s, content: currentCode };
        }
        return s;
      });

      if (!hasCssSibling) {
        let html = htmlSibling.content;
        const styleTag = `<style data-live="true">\n${currentCode}\n</style>`;

        if (/<\/head>/i.test(html)) {
          html = html.replace(/<\/head>/i, `${styleTag}\n</head>`);
        } else if (/<head([^>]*)>/i.test(html)) {
          html = html.replace(/<head([^>]*)>/i, `<head$1>\n${styleTag}`);
        } else {
          html = `${styleTag}\n${html}`;
        }
        return buildPreviewHtml(html, siblings);
      }

      return buildPreviewHtml(htmlSibling.content, updatedSiblings);
    }

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${currentCode}</style></head><body><h1>Hello World</h1><p>Ini paragraf dengan <a href="#">link</a>.</p><button>Tombol</button></body></html>`;
  }

  if (currentLanguage === "javascript" || currentLanguage === "typescript") {
    const htmlSibling = findHtmlSibling(siblings);
    if (!htmlSibling) return null;

    const hasJsSibling = siblings.some((s) => {
      const l = s.title.toLowerCase();
      return l.endsWith(".js") || l.endsWith(".ts");
    });

    const updatedSiblings = siblings.map((s) => {
      const l = s.title.toLowerCase();
      if (l.endsWith(".js") || l.endsWith(".ts")) {
        return { ...s, content: currentCode };
      }
      return s;
    });

    if (!hasJsSibling) {
      let html = htmlSibling.content;
      const scriptTag = `<script data-live="true">\n${currentCode}\n</script>`;

      if (/<\/body>/i.test(html)) {
        html = html.replace(/<\/body>/i, `${scriptTag}\n</body>`);
      } else {
        html = `${html}\n${scriptTag}`;
      }
      return buildPreviewHtml(html, siblings);
    }

    return buildPreviewHtml(htmlSibling.content, updatedSiblings);
  }

  return null;
}