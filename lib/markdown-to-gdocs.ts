/* ============================================================
   MARKDOWN → GOOGLE DOCS batchUpdate REQUESTS
   Convert markdown string jadi array requests yang bisa
   langsung dikirim ke docs.documents.batchUpdate.
   ============================================================ */

type TextSpan = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
};

type Paragraph = {
  spans: TextSpan[];
  heading?: 1 | 2 | 3;
  bullet?: boolean;
  ordered?: boolean;
  blank?: boolean;
};

function parseInline(text: string): TextSpan[] {
  const spans: TextSpan[] = [];
  const re = /(\*\*(.+?)\*\*)|(__((?:[^_]|_(?!_))+?)__)|(\*((?:[^*]|\*\*)+?)\*)|(_((?:[^_]|__(?!_))+?)_)|(`([^`]+?)`)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      spans.push({ text: text.slice(lastIndex, match.index) });
    }

    if (match[2]) spans.push({ text: match[2], bold: true });
    else if (match[4]) spans.push({ text: match[4], bold: true });
    else if (match[6]) spans.push({ text: match[6], italic: true });
    else if (match[8]) spans.push({ text: match[8], italic: true });
    else if (match[10]) spans.push({ text: match[10], code: true });

    lastIndex = re.lastIndex;
  }

  if (lastIndex < text.length) {
    spans.push({ text: text.slice(lastIndex) });
  }

  if (spans.length === 0) spans.push({ text });

  return spans;
}

function parseMarkdown(md: string): Paragraph[] {
  const lines = md.split(/\r?\n/);
  const paragraphs: Paragraph[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];

  const flushCode = () => {
    if (codeBuffer.length === 0) return;
    paragraphs.push({
      spans: [{ text: codeBuffer.join("\n"), code: true }],
    });
    codeBuffer = [];
  };

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (inCodeBlock) {
        flushCode();
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    if (line.trim() === "") {
      paragraphs.push({ spans: [], blank: true });
      continue;
    }

    /* Heading */
    const h = line.match(/^(#{1,3})\s+(.+)$/);
    if (h) {
      const level = h[1].length as 1 | 2 | 3;
      paragraphs.push({
        spans: parseInline(h[2]),
        heading: level,
      });
      continue;
    }

    /* Bullet */
    const b = line.match(/^\s*[-*+]\s+(.+)$/);
    if (b) {
      paragraphs.push({
        spans: parseInline(b[1]),
        bullet: true,
      });
      continue;
    }

    /* Ordered */
    const o = line.match(/^\s*\d+\.\s+(.+)$/);
    if (o) {
      paragraphs.push({
        spans: parseInline(o[1]),
        ordered: true,
      });
      continue;
    }

    /* Paragraph biasa */
    paragraphs.push({ spans: parseInline(line) });
  }

  if (inCodeBlock) flushCode();

  return paragraphs;
}

type ParagraphRange = {
  start: number;
  end: number;
  heading?: 1 | 2 | 3;
  bullet?: boolean;
  ordered?: boolean;
};

type StyleRange = {
  start: number;
  end: number;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
};

export function markdownToDocsRequests(markdown: string): any[] {
  const paragraphs = parseMarkdown(markdown);

  let plainText = "";
  const paragraphRanges: ParagraphRange[] = [];
  const styleRanges: StyleRange[] = [];

  for (const p of paragraphs) {
    if (p.blank) {
      plainText += "\n";
      continue;
    }

    const pStart = plainText.length;

    for (const span of p.spans) {
      const sStart = plainText.length;
      plainText += span.text;
      const sEnd = plainText.length;

      if (span.bold || span.italic || span.code) {
        styleRanges.push({
          start: sStart,
          end: sEnd,
          bold: span.bold,
          italic: span.italic,
          code: span.code,
        });
      }
    }

    const pEnd = plainText.length;
    plainText += "\n";

    if (p.heading) {
      paragraphRanges.push({ start: pStart, end: pEnd + 1, heading: p.heading });
    }
    if (p.bullet || p.ordered) {
      paragraphRanges.push({
        start: pStart,
        end: pEnd + 1,
        bullet: p.bullet,
        ordered: p.ordered,
      });
    }
  }

  /* Google Docs index 1-based */
  const OFF = 1;
  const requests: any[] = [];

  if (plainText.length === 0) return requests;

  /* 1. Insert text utuh */
  requests.push({
    insertText: {
      location: { index: OFF },
      text: plainText,
    },
  });

  /* 2. Heading styles */
  for (const p of paragraphRanges) {
    if (!p.heading) continue;
    requests.push({
      updateParagraphStyle: {
        range: { startIndex: OFF + p.start, endIndex: OFF + p.end },
        paragraphStyle: {
          namedStyleType: `HEADING_${p.heading}`,
        },
        fields: "namedStyleType",
      },
    });
  }

  /* 3. Text styles (bold, italic, code) */
  for (const s of styleRanges) {
    const textStyle: any = {};
    const fields: string[] = [];

    if (s.bold) {
      textStyle.bold = true;
      fields.push("bold");
    }
    if (s.italic) {
      textStyle.italic = true;
      fields.push("italic");
    }
    if (s.code) {
      textStyle.weightedFontFamily = { fontFamily: "Roboto Mono" };
      textStyle.backgroundColor = {
        color: { rgbColor: { red: 0.94, green: 0.94, blue: 0.96 } },
      };
      fields.push("weightedFontFamily", "backgroundColor");
    }

    if (fields.length > 0) {
      requests.push({
        updateTextStyle: {
          range: { startIndex: OFF + s.start, endIndex: OFF + s.end },
          textStyle,
          fields: fields.join(","),
        },
      });
    }
  }

  /* 4. Bullets — urutan terbalik supaya index tidak geser */
  const bulletRanges = paragraphRanges
    .filter((p) => p.bullet || p.ordered)
    .sort((a, b) => b.start - a.start);

  for (const p of bulletRanges) {
    requests.push({
      createParagraphBullets: {
        range: { startIndex: OFF + p.start, endIndex: OFF + p.end },
        bulletPreset: p.ordered
          ? "NUMBERED_DECIMAL_ALPHA_ROMAN"
          : "BULLET_DISC_CIRCLE_SQUARE",
      },
    });
  }

  return requests;
}
