// app/(app)/notebook/docs/[id]/lib/markdownToHtml.ts
import { marked } from "marked";

marked.setOptions({
  gfm: true,
  breaks: true,
});

/* ============================================================
   WRAP MATH — bungkus $...$ jadi tag yang dikenali
   @tiptap/extension-mathematics
   ============================================================ */
function wrapMath(md: string): string {
  /* Block: $$...$$ */
  md = md.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
    const latex = expr.trim().replace(/"/g, "&quot;");
    return `\n\n<div data-type="block-math" data-latex="${latex}"></div>\n\n`;
  });

  /* Block: \[...\] */
  md = md.replace(/\\\[([\s\S]+?)\\\]/g, (_, expr) => {
    const latex = expr.trim().replace(/"/g, "&quot;");
    return `\n\n<div data-type="block-math" data-latex="${latex}"></div>\n\n`;
  });

  /* Inline: \(...\) */
  md = md.replace(/\\\(([\s\S]+?)\\\)/g, (_, expr) => {
    const latex = expr.trim().replace(/"/g, "&quot;");
    return `<span data-type="inline-math" data-latex="${latex}"></span>`;
  });

  /* Inline: $...$ */
  md = md.replace(/\$([^$\n]+?)\$/g, (_, expr) => {
    const latex = expr.trim().replace(/"/g, "&quot;");
    return `<span data-type="inline-math" data-latex="${latex}"></span>`;
  });

  return md;
}

/* ============================================================
   NORMALIZE MARKDOWN — bersihkan heading, list, dll
   ============================================================ */
function normalizeMarkdown(md: string): string {
  let out = md;

  /* 1. Heading tanpa spasi: "#Judul" → "# Judul" */
  out = out.replace(/^(#{1,6})([^\s#])/gm, "$1 $2");

  /* 2. Heading yang nempel setelah teks inline tanpa newline:
        "teks. ## Sub Judul" → "teks.\n## Sub Judul"
        Hanya untuk ## ke atas, karena # sering muncul di teks biasa
        (C#, #hashtag, dsb). */
  out = out.replace(
    /([^\n])\s+(#{2,6})([^\s#])/g,
    (_, before, hashes, after) => `${before}\n${hashes} ${after}`
  );
  out = out.replace(
    /([^\n])\s+(#{2,6})\s+/g,
    (_, before, hashes) => `${before}\n${hashes} `
  );

  /* 3. Clamp H7+ jadi H6 */
  out = out.replace(/^(#{7,})\s+/gm, "###### ");

  /* 4. Buang heading kosong "# " di baris sendiri */
  out = out.replace(/^#{1,6}\s*$/gm, "");

  return out.trim();
}

/* ============================================================
   MAIN — markdown → HTML
   ============================================================ */
export function markdownToHtml(md: string): string {
  if (!md) return "<p></p>";

  const normalized = normalizeMarkdown(md);
  const withMath = wrapMath(normalized);
  const html = (marked.parse(withMath) as string).trim() || "<p></p>";

  return html;
}

/* ============================================================
   PATCH — normalize HTML sebelum compare
   ============================================================ */

/**
 * Samakan HTML: hapus <p></p> kosong, rapikan whitespace,
 * sort atribut per tag (biar urutan atribut tidak jadi masalah).
 */
function normalizeHtml(html: string): string {
  let out = html;

  /* Hapus <p></p> kosong */
  out = out.replace(/<p>\s*<\/p>/gi, "");

  /* Rapikan whitespace */
  out = out.replace(/\s+/g, " ");

  /* Sort atribut per tag */
  out = out.replace(/<([a-z][a-z0-9]*)\s([^>]*)>/gi, (_, tag, attrs) => {
    const pairs =
      attrs
        .match(/([a-z-]+)\s*=\s*"([^"]*)"/gi)
        ?.map((a: string) => a.trim()) ?? [];
    pairs.sort((a: string, b: string) =>
      a.toLowerCase().localeCompare(b.toLowerCase())
    );
    return pairs.length ? `<${tag} ${pairs.join(" ")}>` : `<${tag}>`;
  });

  return out.trim();
}

/**
 * Ambil anchor semantic dari find (data-latex / data-type).
 */
function extractSemanticAnchors(find: string): string[] {
  const anchors: string[] = [];

  const latexMatches = find.match(/data-latex="[^"]+"/gi);
  if (latexMatches) anchors.push(...latexMatches);

  const typeMatches = find.match(/data-type="[^"]+"/gi);
  if (typeMatches) anchors.push(...typeMatches);

  return anchors;
}

/* ============================================================
   FIND MATCH — 6 tingkat toleransi
   ============================================================ */
function findMatch(
  html: string,
  find: string
): { start: number; end: number } | null {
  const trimmed = find.trim();
  if (!trimmed) return null;

  /* ─── 1. Exact ─── */
  const idx = html.indexOf(trimmed);
  if (idx !== -1) return { start: idx, end: idx + trimmed.length };

  /* ─── 2. Normalized compare (sort atribut, hapus <p></p>) ─── */
  const normFind = normalizeHtml(trimmed);
  const normHtml = normalizeHtml(html);
  const normIdx = normHtml.indexOf(normFind);

  if (normIdx !== -1) {
    /* Cari tag pertama dari find di html asli */
    const firstTag = trimmed.match(/<([a-z][a-z0-9]*)[^>]*>/i);
    if (firstTag) {
      const tagStart = html.indexOf("<" + firstTag[1]);
      if (tagStart !== -1) {
        const ratio = trimmed.length / Math.max(1, normFind.length);
        const approxEnd = Math.min(
          html.length,
          tagStart + Math.round(normFind.length * ratio)
        );
        return { start: tagStart, end: approxEnd };
      }
    }
  }

  /* ─── 3. Whitespace-insensitive ─── */
  const pattern = trimmed
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\s+/g, "\\s+");
  try {
    const re = new RegExp(pattern);
    const m = re.exec(html);
    if (m) return { start: m.index, end: m.index + m[0].length };
  } catch {
    /* lanjut */
  }

  /* ─── 4. Entity-insensitive ─── */
  const decoded = trimmed
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

  if (decoded !== trimmed) {
    const idx2 = html.indexOf(decoded);
    if (idx2 !== -1) return { start: idx2, end: idx2 + decoded.length };

    const pattern2 = decoded
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\s+/g, "\\s+");
    try {
      const re2 = new RegExp(pattern2);
      const m2 = re2.exec(html);
      if (m2) return { start: m2.index, end: m2.index + m2[0].length };
    } catch {
      /* lanjut */
    }
  }

  /* ─── 5. Semantic anchor (data-latex / data-type) ─── */
  const anchors = extractSemanticAnchors(trimmed);
  for (const anchor of anchors) {
    const idx3 = html.indexOf(anchor);
    if (idx3 === -1) continue;

    const tagOpen = html.lastIndexOf("<", idx3);
    const start = tagOpen !== -1 ? tagOpen : idx3;

    const searchEnd = Math.min(html.length, idx3 + anchor.length + 200);
    const tail = html.slice(idx3, searchEnd);
    const closeMatch = tail.match(/<\/[a-z][a-z0-9]*>/i);

    const end = closeMatch
      ? idx3 + (closeMatch.index ?? 0) + closeMatch[0].length
      : idx3 + anchor.length;

    return { start, end };
  }

  /* ─── 6. Inner-text anchor ─── */
  const innerText = trimmed
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (innerText.length >= 8) {
    const escaped = innerText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const words = escaped.split(" ").filter((w) => w.length > 2);

    if (words.length >= 2) {
      const anchor = words.slice(0, 3).join("\\s+");
      try {
        const re3 = new RegExp(anchor);
        const m3 = re3.exec(html);
        if (m3) {
          const startGuess = html.lastIndexOf("<", m3.index);
          const start = startGuess !== -1 ? startGuess : m3.index;

          const searchEnd = Math.min(html.length, m3.index + 500);
          const tail = html.slice(m3.index, searchEnd);
          const closeMatch = tail.match(/<\/[a-z][a-z0-9]*>/i);

          const end = closeMatch
            ? m3.index + (closeMatch.index ?? 0) + closeMatch[0].length
            : m3.index + innerText.length;

          return { start, end };
        }
      } catch {
        /* gagal */
      }
    }
  }

  return null;
}

/**
 * Ubah markdown fragment → HTML.
 */
function fragmentToHtml(mdFragment: string): string {
  return markdownToHtml(mdFragment);
}

/* ============================================================
   APPLY PATCH
   ============================================================ */
export function applyPatch(
  oldHtml: string,
  operations: { find: string; replace: string }[]
): {
  html: string;
  applied: number;
  missed: number;
  misses: string[];
} {
  let html = oldHtml;
  let applied = 0;
  let missed = 0;
  const misses: string[] = [];

  for (const op of operations) {
    if (!op?.find) {
      missed++;
      continue;
    }

    const findStr = op.find.trim();
    if (!findStr) {
      missed++;
      continue;
    }

    const match = findMatch(html, findStr);
    if (!match) {
      missed++;
      misses.push(
        findStr.length > 120 ? findStr.slice(0, 120) + "…" : findStr
      );
      continue;
    }

    /* Convert replace markdown → HTML */
    const trimmed = (op.replace ?? "").trim();
    const newHtml = (() => {
      if (!trimmed) return "";
      if (/<[a-z][\s\S]*>/i.test(trimmed)) return trimmed;
      return fragmentToHtml(trimmed);
    })();

    html = html.slice(0, match.start) + newHtml + html.slice(match.end);
    applied++;
  }

  return { html, applied, missed, misses };
}