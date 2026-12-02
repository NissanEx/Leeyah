"use client";

import { createClient } from "@/lib/supabase/client";

/* ============================================================
   TYPES — IDENTIK, jangan ubah signature
   ============================================================ */
export type Folder = {
  id: string;
  user_id: string;
  name: string;
  color: string;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type SlideElementType = "text" | "image" | "shape";

export type SlideElement = {
  id: string;
  type: SlideElementType;
  x: number; y: number; width: number; height: number;
  rotation?: number; zIndex: number;
  html?: string; fontSize?: number; fontFamily?: string;
  color?: string; align?: "left" | "center" | "right";
  bold?: boolean; italic?: boolean;
  src?: string; fit?: "cover" | "contain";
  shape?: "rect" | "circle"; fill?: string; borderRadius?: number;
};

export type SlideBackground = {
  type: "solid" | "gradient" | "image";
  color?: string; colorEnd?: string; imageUrl?: string; angle?: number;
};

export type Slide = {
  id: string;
  elements: SlideElement[];
  notes?: string; themeId?: string; fontFamily?: string;
  background?: SlideBackground;
  layout?: string; title?: string; subtitle?: string;
  content?: string; contentRight?: string;
  titleColor?: string; contentColor?: string;
  titleAlign?: "left" | "center" | "right";
  titleSize?: number; contentSize?: number;
};

export type Theme = {
  id: string; name: string;
  background: SlideBackground;
  titleColor: string; contentColor: string;
  accent: string; fontFamily: string;
};

export type NoteType =
  | "word" | "ppt" | "code" | "text" | "markdown"
  | "sheet" | "image" | "docx";

export type Note = {
  id: string;
  user_id: string;
  folder_id: string | null;
  title: string;
  content: string;
  content_preview?: string;
  color: string;
  type: NoteType;
  slides: Slide[];
  language?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

/* ============================================================
   CODE FILE DETECTION — IDENTIK
   ============================================================ */
const CODE_EXTS = [
  ".html", ".htm", ".css", ".scss", ".sass", ".less",
  ".js", ".jsx", ".mjs", ".cjs",
  ".ts", ".tsx", ".mts", ".cts",
  ".py", ".pyw",
  ".json", ".jsonc",
  ".sql",
  ".sh", ".bash", ".zsh", ".fish",
  ".txt",
  ".yml", ".yaml",
  ".toml",
  ".ini", ".conf",
  ".env",
  ".log",
  ".xml", ".svg",
  ".go", ".rs", ".rb", ".php", ".java", ".kt", ".swift",
  ".c", ".cpp", ".h", ".hpp", ".cs",
  ".vue", ".svelte",
];

const CODE_TITLE_KEYWORDS = [
  "html", "css", "javascript", "typescript", "python",
  "code", "kode", "snippet", "script", "program",
  "react", "vue", "svelte", "node", "express",
  "sql", "bash", "shell",
];

function isMarkdownCode(content?: string): boolean {
  if (!content) return false;
  const c = content.trim();
  if (c.length < 10) return false;
  if (/```(js|ts|tsx|jsx|py|python|bash|sh|sql|json|html|css|go|rs|rb|php|java|kt|swift|c|cpp|cs|yaml|yml|toml|xml|vue|svelte)/i.test(c)) return true;
  const codeBlockMatches = c.match(/```[\s\S]*?```/g) || [];
  const codeBlockChars = codeBlockMatches.reduce((s, b) => s + b.length, 0);
  if (c.length > 0 && codeBlockChars / c.length > 0.3) return true;
  return false;
}

export function isCodeFile(title: string, content?: string, explicitType?: string | null): boolean {
  if (explicitType === "code") return true;
  if (explicitType === "markdown") return isMarkdownCode(content);

  const lower = (title || "").toLowerCase();
  if (lower.endsWith(".md") || lower.endsWith(".mdx")) return isMarkdownCode(content);
  if (CODE_EXTS.some((ext) => lower.endsWith(ext))) return true;
  if (CODE_TITLE_KEYWORDS.some((k) => lower.includes(k))) return true;

  if (content && content.length > 20) {
    const c = content.trim();
    if (/<!DOCTYPE\s+html/i.test(c)) return true;
    if (/<html[\s>]/i.test(c)) return true;
    if (/<head[\s>]/i.test(c) && /<\/head>/i.test(c)) return true;
    if (/<body[\s>]/i.test(c) && /<\/body>/i.test(c)) return true;
    if (/<div[\s>]/i.test(c) && /<\/div>/i.test(c)) return true;
    if (/<script[\s>]/i.test(c)) return true;
    if (/<style[\s>]/i.test(c)) return true;

    const braceCount = (c.match(/\{/g) || []).length;
    if (braceCount >= 3 && /\{[^}]*:[^}]*\}/.test(c)) {
      if (/[.#a-z][\w-]*\s*\{/i.test(c)) return true;
    }
    if (/(function\s+\w+|const\s+\w+\s*=|let\s+\w+\s*=|var\s+\w+\s*=|=>\s*{)/.test(c)) {
      if (/[;{}]/.test(c)) return true;
    }
    if (/import\s+.*\s+from\s+['"]/.test(c)) return true;
    if (/export\s+(default|const|function|class)/.test(c)) return true;
    if (/^(def|class|import|from)\s+\w/m.test(c) && /:/.test(c)) return true;
    if (/^\s*[\[{]/.test(c) && /["'][\w-]+["']\s*:/.test(c)) return true;
    if (/\b(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER)\b/i.test(c)) return true;
  }
  return false;
}

export function detectLanguageFromFilename(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  const map: Record<string, string> = {
    py: "python", pyw: "python",
    js: "javascript", mjs: "javascript", cjs: "javascript", jsx: "javascript",
    ts: "typescript", tsx: "typescript", mts: "typescript", cts: "typescript",
    html: "html", htm: "html",
    css: "css", scss: "css", sass: "css", less: "css",
    json: "json", jsonc: "json",
    sql: "sql",
    sh: "bash", bash: "bash", zsh: "bash", fish: "bash",
    md: "markdown", mdx: "markdown",
    txt: "plaintext",
    yml: "yaml", yaml: "yaml",
    toml: "plaintext",
    xml: "markup", svg: "markup",
    go: "plaintext", rs: "plaintext", rb: "plaintext",
    php: "plaintext", java: "plaintext", kt: "plaintext",
    c: "plaintext", cpp: "plaintext", h: "plaintext", hpp: "plaintext",
    cs: "plaintext", swift: "plaintext",
    vue: "markup", svelte: "markup",
  };
  return map[ext] || "plaintext";
}

/* ============================================================
   HELPERS
   ============================================================ */
function sb() {
  return createClient();
}

async function currentUserId(): Promise<string> {
  const { data, error } = await sb().auth.getUser();
  if (error || !data.user) throw new Error("Belum login");
  return data.user.id;
}

/* ============================================================
   FOLDER CACHE + PATH HELPERS
   ============================================================ */
let _folderCache: Folder[] | null = null;
let _folderCacheAt = 0;
const FOLDER_TTL = 15_000;

function invalidateFolderCache() {
  _folderCache = null;
  _folderCacheAt = 0;
}

function buildFolderPathFromId(id: string, folders: Folder[]): string {
  const byId = new Map<string, Folder>();
  for (const f of folders) byId.set(f.id, f);

  const parts: string[] = [];
  let cur: Folder | undefined = byId.get(id);
  let guard = 0;
  while (cur && guard < 20) {
    parts.unshift(cur.name);
    cur = cur.parent_id ? byId.get(cur.parent_id) : undefined;
    guard++;
  }
  return parts.join("/");
}

/* ============================================================
   FOLDERS — CRUD  (tabel: notebook_folders)
   ============================================================ */
export async function getFolders(): Promise<Folder[]> {
  if (_folderCache && Date.now() - _folderCacheAt < FOLDER_TTL) {
    return _folderCache;
  }
  const uid = await currentUserId();
  const { data, error } = await sb()
    .from("notebook_folders")
    .select("*")
    .eq("user_id", uid)
    .is("deleted_at", null)
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);
  _folderCache = (data ?? []) as Folder[];
  _folderCacheAt = Date.now();
  return _folderCache;
}

export async function getFolder(id: string): Promise<Folder | null> {
  const { data, error } = await sb()
    .from("notebook_folders")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Folder) ?? null;
}

export async function findFolderByName(
  name: string,
  parentId: string | null = null
): Promise<Folder | null> {
  const uid = await currentUserId();
  let q = sb()
    .from("notebook_folders")
    .select("*")
    .eq("user_id", uid)
    .eq("name", name)
    .is("deleted_at", null);

  q = parentId === null ? q.is("parent_id", null) : q.eq("parent_id", parentId);

  const { data, error } = await q.maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Folder) ?? null;
}

export async function getFolderPath(folderId: string): Promise<string> {
  const list = await getFolders();
  return buildFolderPathFromId(folderId, list);
}

export async function getAllFoldersWithPaths(): Promise<
  Array<{ id: string; name: string; path: string; parent_id: string | null }>
> {
  const list = await getFolders();
  return list.map((f) => ({
    id: f.id,
    name: f.name,
    path: buildFolderPathFromId(f.id, list),
    parent_id: f.parent_id,
  }));
}

export async function createFolder(
  name: string,
  color = "blue",
  parentId: string | null = null
): Promise<Folder> {
  const uid = await currentUserId();
  const { data, error } = await sb()
    .from("notebook_folders")
    .insert({ user_id: uid, name, color, parent_id: parentId })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  invalidateFolderCache();
  return data as Folder;
}

export async function updateFolder(id: string, name: string) {
  const { error } = await sb()
    .from("notebook_folders")
    .update({ name })
    .eq("id", id);
  if (error) throw new Error(error.message);
  invalidateFolderCache();
}

export async function deleteFolder(id: string) {
  const { error } = await sb().from("notebook_folders").delete().eq("id", id);
  if (error) throw new Error(error.message);
  invalidateFolderCache();
}

export async function trashFolder(id: string): Promise<void> {
  const { error } = await sb()
    .from("notebook_folders")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
  invalidateFolderCache();
}

export async function restoreFolder(id: string): Promise<void> {
  const { error } = await sb()
    .from("notebook_folders")
    .update({ deleted_at: null })
    .eq("id", id);
  if (error) throw new Error(error.message);
  invalidateFolderCache();
}

/* ============================================================
   PATH → FOLDER ID (auto create kalau belum ada)
   ============================================================ */
async function resolvePathToFolderId(path: string): Promise<string | null> {
  if (!path) return null;
  const folders = await getFolders();
  const parts = path.split("/").map((s) => s.trim()).filter(Boolean);
  let parentId: string | null = null;
  for (const part of parts) {
    const found = folders.find((f) => f.name === part && f.parent_id === parentId);
    if (!found) return null;
    parentId = found.id;
  }
  return parentId;
}

async function ensureFolderPath(path: string): Promise<string | null> {
  if (!path) return null;
  const parts = path.split("/").map((s) => s.trim()).filter(Boolean);
  let parentId: string | null = null;

  for (const part of parts) {
    const existing = await findFolderByName(part, parentId);
    if (existing) {
      parentId = existing.id;
      continue;
    }
    const created = await createFolder(part, "blue", parentId);
    parentId = created.id;
  }
  return parentId;
}

/* ============================================================
   GRAPH NODES  (tabel: note_graph_nodes)
   ============================================================ */
export type GraphNode = {
  id: string;
  user_id: string;
  note_id: string;
  x: number;
  y: number;
  created_at: string;
  updated_at: string;
};

export async function getGraphNodes(): Promise<GraphNode[]> {
  const uid = await currentUserId();
  const { data, error } = await sb()
    .from("note_graph_nodes")
    .select("*")
    .eq("user_id", uid);
  if (error) return [];
  return (data ?? []).map((n) => ({
    ...n,
    x: Number(n.x),
    y: Number(n.y),
  })) as GraphNode[];
}

export async function upsertGraphNode(
  noteId: string,
  x: number,
  y: number
): Promise<void> {
  const uid = await currentUserId();

  // unique constraint idealnya di (user_id, note_id) — kalau belum ada,
  // kita manual cek dulu:
  const { data: existing } = await sb()
    .from("note_graph_nodes")
    .select("id")
    .eq("user_id", uid)
    .eq("note_id", noteId)
    .maybeSingle();

  if (existing?.id) {
    await sb()
      .from("note_graph_nodes")
      .update({ x, y })
      .eq("id", existing.id);
  } else {
    await sb()
      .from("note_graph_nodes")
      .insert({ user_id: uid, note_id: noteId, x, y });
  }
}

export async function removeGraphNode(noteId: string): Promise<void> {
  const uid = await currentUserId();
  await sb()
    .from("note_graph_nodes")
    .delete()
    .eq("user_id", uid)
    .eq("note_id", noteId);
}

/* ============================================================
   NOTE LINKS  (tabel: note_links)
   ============================================================ */
export type NoteLink = {
  id: string;
  user_id: string;
  from_note_id: string;
  to_note_id: string;
  created_at: string;
};

export async function getNoteLinks(): Promise<NoteLink[]> {
  const uid = await currentUserId();
  const { data, error } = await sb()
    .from("note_links")
    .select("*")
    .eq("user_id", uid);
  if (error) return [];
  return (data ?? []) as NoteLink[];
}

export async function createNoteLink(
  fromId: string,
  toId: string
): Promise<void> {
  const uid = await currentUserId();
  const links = await getNoteLinks();
  const exists = links.some(
    (l) =>
      (l.from_note_id === fromId && l.to_note_id === toId) ||
      (l.from_note_id === toId && l.to_note_id === fromId)
  );
  if (exists) return;
  await sb().from("note_links").insert({
    user_id: uid,
    from_note_id: fromId,
    to_note_id: toId,
  });
}

export async function deleteNoteLink(
  fromId: string,
  toId: string
): Promise<void> {
  const uid = await currentUserId();
  await sb()
    .from("note_links")
    .delete()
    .eq("user_id", uid)
    .or(
      `and(from_note_id.eq.${fromId},to_note_id.eq.${toId}),and(from_note_id.eq.${toId},to_note_id.eq.${fromId})`
    );
}

/* ============================================================
   NOTES — READ  (tabel: notebook_notes)
   ============================================================ */
async function decorateNotes(rows: any[]): Promise<Note[]> {
  const folders = await getFolders();
  return rows.map((r) => {
    const folderPath = r.folder_id
      ? buildFolderPathFromId(r.folder_id, folders)
      : "";
    const title = folderPath ? `${folderPath}/${r.title}` : r.title;
    return {
      id: r.id,
      user_id: r.user_id,
      folder_id: r.folder_id,
      title,
      content: r.content ?? "",
      content_preview:
        r.content_preview ??
        (typeof r.content === "string" ? r.content.slice(0, 120) : ""),
      color: r.color ?? "yellow",
      type: (r.type ?? "word") as NoteType,
      slides: Array.isArray(r.slides) ? r.slides : [],
      language: r.language ?? null,
      created_at: r.created_at,
      updated_at: r.updated_at,
      deleted_at: r.deleted_at,
    } as Note;
  });
}

export async function getNotesGroupedByFolder() {
  const notes = await getNotes(null);
  const grouped: Record<string, Note[]> = { __root__: [] };
  notes.forEach((n) => {
    const key = n.folder_id ?? "__root__";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(n);
  });
  return grouped;
}

export async function getNotes(folderId: string | null): Promise<Note[]> {
  const uid = await currentUserId();
  let q = sb()
    .from("notebook_notes")
    .select("*")
    .eq("user_id", uid)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  if (folderId !== null) q = q.eq("folder_id", folderId);

  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return decorateNotes(data ?? []);
}

export async function getNote(id: string): Promise<Note | null> {
  const { data, error } = await sb()
    .from("notebook_notes")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  const [note] = await decorateNotes([data]);
  return note ?? null;
}

export async function getNoteById(id: string): Promise<Note | null> {
  return getNote(id);
}

/* ============================================================
   NOTES — CREATE
   ============================================================ */
export async function createNote(
  folderId: string | null,
  title: string,
  content: string,
  opts?: { type?: NoteType; slides?: any[]; language?: string | null }
): Promise<Note | null> {
  const uid = await currentUserId();

  const parts = title.split("/").map((s) => s.trim()).filter(Boolean);
  const filename = parts.pop() || title;
  const folderPath = parts.join("/");

  let parentId: string | null = folderId;
  if (!parentId && folderPath) {
    parentId = await ensureFolderPath(folderPath);
  }

  const finalType: NoteType =
    opts?.type ?? (isCodeFile(filename, content) ? "code" : "word");

  const { data, error } = await sb()
    .from("notebook_notes")
    .insert({
      user_id: uid,
      folder_id: parentId,
      title: filename,
      content,
      color: "yellow",
      type: finalType,
      slides: opts?.slides ?? [],
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  const fullTitle = folderPath ? `${folderPath}/${filename}` : filename;
  return {
    id: data.id,
    user_id: data.user_id,
    folder_id: data.folder_id,
    title: fullTitle,
    content: data.content ?? "",
    content_preview:
      data.content_preview ??
      (typeof data.content === "string" ? data.content.slice(0, 120) : ""),
    color: data.color ?? "yellow",
    type: (data.type ?? "word") as NoteType,
    slides: Array.isArray(data.slides) ? data.slides : [],
    language: data.language ?? null,
    created_at: data.created_at,
    updated_at: data.updated_at,
    deleted_at: data.deleted_at,
  } as Note;
}

/* ============================================================
   NOTES — UPDATE
   ============================================================ */
export async function updateNote(
  id: string,
  updates: {
    title?: string;
    content?: string;
    folder_id?: string | null;
    color?: string;
    type?: NoteType;
    slides?: Slide[];
    language?: string | null;
  }
) {
  const patch: Record<string, unknown> = {};

  if (updates.title !== undefined) {
    const parts = updates.title.split("/").map((s) => s.trim()).filter(Boolean);
    const filename = parts.pop() || updates.title;
    const folderPath = parts.join("/");

    patch.title = filename;

    if (folderPath) {
      const targetId = await ensureFolderPath(folderPath);
      patch.folder_id = targetId;
    } else if (updates.folder_id !== undefined) {
      patch.folder_id = updates.folder_id;
    }
  } else if (updates.folder_id !== undefined) {
    patch.folder_id = updates.folder_id;
  }

  if (updates.content !== undefined) patch.content = updates.content;
  if (updates.color !== undefined) patch.color = updates.color;
  if (updates.type !== undefined) patch.type = updates.type;
  if (updates.slides !== undefined) patch.slides = updates.slides;

  if (Object.keys(patch).length === 0) return;

  const { error } = await sb().from("notebook_notes").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteNote(id: string) {
  const { error } = await sb().from("notebook_notes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/* ============================================================
   TRASH
   ============================================================ */
export async function trashFolderWithNotes(id: string) {
  return trashFolder(id);
}
export async function restoreFolderWithNotes(id: string) {
  return restoreFolder(id);
}
export async function deleteFolderPermanent(id: string) {
  return deleteFolder(id);
}

export async function trashNote(id: string) {
  const { error } = await sb()
    .from("notebook_notes")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function restoreNote(id: string) {
  const { error } = await sb()
    .from("notebook_notes")
    .update({ deleted_at: null })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteNotePermanent(id: string) {
  const { error } = await sb().from("notebook_notes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getTrashedFolders(): Promise<Folder[]> {
  const uid = await currentUserId();
  const { data, error } = await sb()
    .from("notebook_folders")
    .select("*")
    .eq("user_id", uid)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as Folder[];
}

export async function getTrashedNotes(): Promise<Note[]> {
  const uid = await currentUserId();
  const { data, error } = await sb()
    .from("notebook_notes")
    .select("*")
    .eq("user_id", uid)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });
  if (error) return [];
  return decorateNotes(data ?? []);
}

export async function emptyTrash() {
  const uid = await currentUserId();
  await sb().from("notebook_notes").delete().eq("user_id", uid).not("deleted_at", "is", null);
  await sb().from("notebook_folders").delete().eq("user_id", uid).not("deleted_at", "is", null);
}

/* ============================================================
   PPT HELPERS — IDENTIK (pure)
   ============================================================ */
export function createEmptySlide(theme?: Theme): Slide {
  return {
    id: Math.random().toString(36).slice(2, 10),
    elements: [
      {
        id: Math.random().toString(36).slice(2, 10),
        type: "text",
        x: 10, y: 10, width: 80, height: 30, zIndex: 1,
        html: "<h1>Judul Slide</h1>",
        fontSize: 44,
        fontFamily: theme?.fontFamily || "Inter",
        color: "#0f172a",
        align: "left",
      },
    ],
    notes: "",
    themeId: theme?.id,
    fontFamily: theme?.fontFamily || "Inter",
    background: theme?.background,
  };
}

export function createTextElement(): SlideElement {
  return {
    id: Math.random().toString(36).slice(2, 10),
    type: "text",
    x: 15, y: 40, width: 70, height: 15, zIndex: 1,
    html: "<p>Teks baru…</p>",
    fontSize: 24,
    fontFamily: "Inter",
    color: "#0f172a",
    align: "left",
  };
}

export function migrateSlide(old: any): Slide {
  try {
    if (!old || typeof old !== "object") return createEmptySlide();

    if (Array.isArray(old.elements) && old.elements.length > 0) {
      const validElements = old.elements.filter(
        (el: any) =>
          el && typeof el === "object" &&
          typeof el.id === "string" &&
          typeof el.type === "string"
      );
      if (validElements.length > 0) {
        return {
          id: old.id || Math.random().toString(36).slice(2, 10),
          elements: validElements,
          notes: old.notes || "",
          themeId: old.themeId,
          fontFamily: old.fontFamily || "Inter",
          background: old.background,
        };
      }
    }

    const elements: SlideElement[] = [];
    if (old.title && String(old.title).trim()) {
      elements.push({
        id: Math.random().toString(36).slice(2, 10),
        type: "text",
        x: 8, y: 8, width: 84, height: 20, zIndex: 1,
        html: `<h1>${String(old.title)}</h1>`,
        fontSize: 44,
        fontFamily: old.fontFamily || "Inter",
        color: old.titleColor || "#0f172a",
        align: old.titleAlign || "left",
      });
    }
    if (old.content && String(old.content).trim() && String(old.content).trim() !== "<p></p>") {
      elements.push({
        id: Math.random().toString(36).slice(2, 10),
        type: "text",
        x: 8, y: old.title ? 35 : 10, width: 84, height: 55, zIndex: 2,
        html: String(old.content),
        fontSize: old.contentSize || 18,
        fontFamily: old.fontFamily || "Inter",
        color: old.contentColor || "#334155",
        align: "left",
      });
    }

    return {
      id: old.id || Math.random().toString(36).slice(2, 10),
      elements: elements.length > 0 ? elements : [createTextElement()],
      notes: old.notes || "",
      themeId: old.themeId,
      fontFamily: old.fontFamily || "Inter",
      background: old.background,
    };
  } catch {
    return createEmptySlide();
  }
}

/* ============================================================
   ACTIVITY TIMELINE
   ============================================================ */
export type ActivityRecord = {
  date: string;
  type: "catatan" | "jurnal";
};

export async function getActivityRecords(): Promise<ActivityRecord[]> {
  try {
    const notes = await getNotes(null);
    return notes.map((n) => ({ date: n.created_at, type: "catatan" as const }));
  } catch {
    return [];
  }
}

/* ============================================================
   LEGACY FOLDER BRIDGE
   ============================================================ */
export async function archiveFolderToBackend(name: string) {
  const created = await createFolder(name, "blue", null);
  await trashFolder(created.id);
  return created as any;
}
export async function restoreFolderFromBackend(folderId: string) {
  await restoreFolder(folderId);
  return folderId;
}
export async function deleteFolderFromBackendPermanent(folderId: string) {
  await deleteFolder(folderId);
}

/* ============================================================
   IMPORT PROJECT
   ============================================================ */
export type ImportFile = {
  relPath: string;
  content: string;
  size: number;
};

export type ImportProjectPayload = {
  folderName: string;
  files: ImportFile[];
};

export async function importProjectToNotebook(
  payload: ImportProjectPayload
): Promise<{ success: number; failed: number; errors: string[]; truncated?: boolean }> {
  const { folderName, files } = payload;
  const skipFiles = ["package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb"];

  const filtered = files.filter((f) => {
    const baseName = f.relPath.split("/").pop() || "";
    return !skipFiles.includes(baseName);
  });

  const parentId = await ensureFolderPath(folderName);

  let success = 0;
  let failed = 0;
  const errors: string[] = [];
  const uid = await currentUserId();

  for (const f of filtered) {
    try {
      const isCode = isCodeFile(f.relPath, f.content);
      const filename = f.relPath.split("/").pop() || f.relPath;
      const { error } = await sb().from("notebook_notes").insert({
        user_id: uid,
        folder_id: parentId,
        title: filename,
        content: f.content,
        color: "yellow",
        type: isCode ? "code" : "word",
        slides: [],
      });
      if (error) throw new Error(error.message);
      success++;
    } catch (err: any) {
      failed++;
      errors.push(`${f.relPath}: ${err.message}`);
    }
  }

  return { success, failed, errors, truncated: files.length >= 300 };
}