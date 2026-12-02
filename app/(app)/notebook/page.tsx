"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  FileText,
  Plus,
  Loader2,
  LayoutGrid,
  Trash2,
  MoreHorizontal,
  Copy,
  Menu,
  X,
  Pencil,
  Presentation,
  Filter,
  Code,
  Rocket,
  Folder,
  Bell,
  Inbox,
  Share2,
  ChevronRight,
  Network,
  GripVertical,
  Link2,
  Zap,
  Unlink,
  PanelRight,
  RotateCw,
} from "lucide-react";

import {
  getNotes,
  getNote,
  createNote,
  updateNote,
  trashNote,
  getGraphNodes,
  upsertGraphNode,
  removeGraphNode,
  getNoteLinks,
  createNoteLink,
  deleteNoteLink,
  type Note,
  getFolders,
  getAllFoldersWithPaths,
  createFolder,
  findFolderByName,
  trashFolder,
} from "@/lib/notebook";

import NoteGraph from "./components/NoteGraph";
import NoteBookPanel from "./components/NoteBookPanel";
import ShortcutPanel from "./components/ShortcutPanel";
import NotepadPanel from "./components/NotepadPanel";
import FolderPanel from "./components/FolderPanel";

/* ============================================================
   TYPES
   ============================================================ */
type FolderRecord = {
  id: string;
  user_id: string;
  name: string;
  color: string;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

/* ============================================================
   CONSTANTS
   ============================================================ */
const CACHE_KEY = "notebook_page_cache_v2";
const CACHE_TTL = 5 * 60 * 1000;
const UI_STATE_KEY = "notebook_ui_state_v1";
const LAST_FETCH_KEY = "notebook_last_fetch_v1";
const REFRESH_THRESHOLD = 30 * 1000;

const DEFAULT_FOLDERS = [
  "Research & Testing",
  "Integrations & Webhooks",
  "API Specs & References",
  "Analytics & Metrics",
  "Security & Compliance",
  "Roadmaps & OKRs",
  "Archived Projects",
];

const CODE_EXTS = [
  ".py", ".js", ".ts", ".jsx", ".tsx",
  ".html", ".css", ".json", ".sql", ".sh", ".md",
  ".txt", ".log", ".env", ".yml", ".yaml", ".toml", ".ini", ".conf",
];

type PlacedNode = { id: string; x: number; y: number };

type CacheData = {
  notes: Note[];
  placed: PlacedNode[];
  linkedMap: Record<string, string[]>;
  timestamp: number;
};

type DocCard = {
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  desc: string;
  presetType: "word" | "ppt" | "graph" | "trash" | "notepad";
  actionLabel: string;
  linkLabel: string;
};

const DOC_CARDS: DocCard[] = [
  {
    icon: FileText,
    title: "Product Specs",
    desc: "Centralized documentation for feature specifications, user stories, and technical specs across releases.",
    presetType: "word",
    actionLabel: "Buat Spesifikasi",
    linkLabel: "Buat spesifikasi baru →",
  },
  {
    icon: Code,
    title: "Notepad",
    desc: "Editor kode ringan untuk menulis snippet, konfigurasi, atau catatan teknis dengan highlight bahasa.",
    presetType: "notepad",
    actionLabel: "Buka Notepad",
    linkLabel: "Mulai ngoding →",
  },
  {
    icon: Trash2,
    title: "Trash",
    desc: "Semua catatan yang sudah dihapus tersimpan di sini. Pulihkan atau hapus permanen kapan saja.",
    presetType: "trash",
    actionLabel: "Buka Trash",
    linkLabel: "Lihat catatan terhapus →",
  },
  {
    icon: Network,
    title: "Graph",
    desc: "Buka panel graph untuk melihat relasi antar catatan secara visual dan menghubungkan node dengan bebas.",
    presetType: "graph",
    actionLabel: "Open Graph",
    linkLabel: "Buka panel graph →",
  },
  {
    icon: Rocket,
    title: "Release Notes",
    desc: "Chronological log of version changes, bug fixes, new features, and enhancements.",
    presetType: "word",
    actionLabel: "Buat Rilis",
    linkLabel: "Buat catatan rilis →",
  },
  {
    icon: Presentation,
    title: "Sprint Archives",
    desc: "Past sprint plans, retrospectives, and key decisions for tracking team velocity and iteration history.",
    presetType: "ppt",
    actionLabel: "Buat Presentasi",
    linkLabel: "Buat presentasi baru →",
  },
];

const NODE_W = 180;
const NODE_H = 56;
const H_GAP = 40;
const V_GAP = 100;
const GRID_COLS = 4;

/* ============================================================
   STORAGE HELPERS
   ============================================================ */
function readCache(): CacheData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<CacheData>;
    if (Date.now() - (data.timestamp ?? 0) > CACHE_TTL) return null;
    return {
      notes: Array.isArray(data.notes) ? data.notes : [],
      placed: Array.isArray(data.placed) ? data.placed : [],
      linkedMap:
        data.linkedMap && typeof data.linkedMap === "object"
          ? data.linkedMap
          : {},
      timestamp: data.timestamp ?? Date.now(),
    };
  } catch {
    return null;
  }
}

function writeCache(data: Omit<CacheData, "timestamp">) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...data, timestamp: Date.now() })
    );
  } catch {}
}

type UIState = {
  query: string;
  activeFolder: string | null;
  typeFilter: "all" | "word" | "ppt";
  openFolders: Record<string, boolean>;
  graphOpen: boolean;
  notepadOpen: boolean;
  notepadFolder: string | null;
  notepadInitial: {
    filename: string;
    code: string;
    language: string;
  } | null;
  rightSidebarOpen: boolean;
};

function readUIState(): Partial<UIState> {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(UI_STATE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeUIState(state: UIState) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(state);
    if (serialized.length > 2 * 1024 * 1024) {
      console.warn("[Notebook] UI state terlalu besar, skip save");
      return;
    }
    sessionStorage.setItem(UI_STATE_KEY, serialized);
  } catch (err) {
    console.warn("[Notebook] sessionStorage full, clear old UI state");
    try {
      sessionStorage.removeItem(UI_STATE_KEY);
    } catch {}
  }
}

function shouldRefetch(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const last = sessionStorage.getItem(LAST_FETCH_KEY);
    if (!last) return true;
    return Date.now() - parseInt(last, 10) > REFRESH_THRESHOLD;
  } catch {
    return true;
  }
}

function markFetched() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(LAST_FETCH_KEY, String(Date.now()));
  } catch {}
}

/* ============================================================
   UTILS
   ============================================================ */
function decodeHtml(str: string): string {
  if (!str) return str;
  if (typeof window === "undefined") return str;
  const txt = document.createElement("textarea");
  txt.innerHTML = str;
  return txt.value;
}

function autoPosition(index: number) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: col * (NODE_W + H_GAP) + 60,
    y: row * (NODE_H + V_GAP) + 60,
  };
}

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function isCodeNote(note: Note): boolean {
  const raw = decodeHtml(note.title || "").toLowerCase();
  const last = raw.split("/").pop() || raw;
  return CODE_EXTS.some((ext) => last.endsWith(ext));
}

function detectLanguageFromFilename(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  const map: Record<string, string> = {
    py: "python",
    js: "javascript",
    ts: "typescript",
    html: "html",
    css: "css",
    json: "json",
    sql: "sql",
    sh: "bash",
    txt: "plaintext",
    log: "plaintext",
    md: "plaintext",
  };
  return map[ext] || "plaintext";
}

function buildFolderPath(
  folderId: string,
  allFolders: FolderRecord[]
): string {
  const byId = new Map<string, FolderRecord>();
  for (let i = 0; i < allFolders.length; i++) {
    const f = allFolders[i];
    byId.set(f.id, f);
  }

  const parts: string[] = [];
  let current: FolderRecord | undefined = byId.get(folderId);
  let guard = 0;

  while (current && guard < 20) {
    parts.unshift(current.name);
    current = current.parent_id ? byId.get(current.parent_id) : undefined;
    guard++;
  }

  return parts.join("/");
}

function NotebookContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Note[]>([]);
  const [creating, setCreating] = useState(false);

  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [placed, setPlaced] = useState<PlacedNode[]>([]);
  const [linkedMap, setLinkedMap] = useState<Record<string, string[]>>({});

  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<"all" | "word" | "ppt">("all");

  const [graphOpen, setGraphOpen] = useState(false);
  const [notepadOpen, setNotepadOpen] = useState(false);
  const [notepadKey, setNotepadKey] = useState(0);
  const [notepadFolder, setNotepadFolder] = useState<string | null>(null);
  const [notepadInitial, setNotepadInitial] = useState<{
    filename: string;
    code: string;
    language: string;
  } | null>(null);
  const [notepadDirty, setNotepadDirty] = useState(false);
  const [activeFolder, setActiveFolder] = useState<string | null>(null);
  const [folderPickerOpen, setFolderPickerOpen] = useState(false);
  const [pendingCard, setPendingCard] = useState<DocCard | null>(null);

  const [folders, setFolders] = useState<FolderRecord[]>([]);
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState("");
  const [createType, setCreateType] = useState<"word" | "ppt">("word");

  const [renameNoteId, setRenameNoteId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renaming, setRenaming] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const didFetchRef = useRef(false);
  const graphPanelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const loadFolders = useCallback(async () => {
    try {
      const list = await getFolders();
      setFolders((list ?? []) as FolderRecord[]);
    } catch (err) {
      console.error("[Notebook] load folders error:", err);
    }
  }, []);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [notesData, nodesData, linksData] = await Promise.all([
        getNotes(null),
        getGraphNodes(),
        getNoteLinks(),
      ]);

      const newNotes = notesData || [];
      const newPlaced: PlacedNode[] = (nodesData || []).map((n: any) => ({
        id: n.note_id,
        x: Number(n.x),
        y: Number(n.y),
      }));

      const map: Record<string, string[]> = {};
      (linksData || []).forEach((link: any) => {
        if (!map[link.from_note_id]) map[link.from_note_id] = [];
        if (!map[link.to_note_id]) map[link.to_note_id] = [];
        map[link.from_note_id].push(link.to_note_id);
        map[link.to_note_id].push(link.from_note_id);
      });

      setNotes(newNotes);
      setPlaced(newPlaced);
      setLinkedMap(map);
      writeCache({ notes: newNotes, placed: newPlaced, linkedMap: map });
      markFetched();
    } catch (err) {
      console.error("[Notebook] fetch error:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (didFetchRef.current) return;
    didFetchRef.current = true;

    const savedUI = readUIState();
    if (savedUI.query !== undefined) setQuery(savedUI.query);
    if (savedUI.activeFolder !== undefined)
      setActiveFolder(savedUI.activeFolder);
    if (savedUI.typeFilter !== undefined) setTypeFilter(savedUI.typeFilter);
    if (savedUI.openFolders !== undefined) setOpenFolders(savedUI.openFolders);
    if (savedUI.graphOpen !== undefined) setGraphOpen(savedUI.graphOpen);
    if (savedUI.rightSidebarOpen !== undefined)
      setRightSidebarOpen(savedUI.rightSidebarOpen);

    if (savedUI.notepadOpen) {
      setNotepadFolder(savedUI.notepadFolder ?? null);
      setNotepadInitial(savedUI.notepadInitial ?? null);
      setNotepadDirty(false);
      setNotepadKey((k) => k + 1);
      setNotepadOpen(true);
    }

    const cached = readCache();
    if (cached) {
      setNotes(cached.notes);
      setPlaced(cached.placed);
      setLinkedMap(cached.linkedMap);
      setLoading(false);

      if (shouldRefetch()) {
        fetchData(true);
      }
    } else {
      fetchData(false);
    }

    loadFolders();
  }, [fetchData, loadFolders]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (loading) return;

    const noteId = sessionStorage.getItem("open_code_note_after_load");
    if (!noteId) return;

    const note = notes.find((n) => n.id === noteId);
    if (!note) return;

    sessionStorage.removeItem("open_code_note_after_load");

    const raw = decodeHtml(note.title || "");
    const parts = raw.split("/");
    const filename = parts.pop() || raw;
    const folder = parts.length > 0 ? parts.join("/").trim() : null;

    (async () => {
      let fullContent = note.content_preview || "";
      try {
        const detail = await getNote(note.id);
        fullContent = detail?.content || "";
      } catch (err) {
        console.error("[Notebook] auto-open fetch error:", err);
      }

      setNotepadKey((k) => k + 1);
      setNotepadInitial({
        filename,
        code: fullContent,
        language: detectLanguageFromFilename(filename),
      });
      setNotepadFolder(folder);
      setNotepadDirty(false);
      setNotepadOpen(true);
    })();
  }, [loading, notes]);

  useEffect(() => {
    if (!graphOpen) return;
    const t = setTimeout(() => {
      graphPanelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
    return () => clearTimeout(t);
  }, [graphOpen]);

  useEffect(() => {
    try {
      writeUIState({
        query,
        activeFolder,
        typeFilter,
        openFolders,
        graphOpen,
        notepadOpen,
        notepadFolder,
        notepadInitial,
        rightSidebarOpen,
      });
    } catch (err) {
      console.warn("[Notebook] UI state save failed:", err);
    }
  }, [
    query,
    activeFolder,
    typeFilter,
    openFolders,
    graphOpen,
    notepadOpen,
    notepadFolder,
    notepadInitial,
    rightSidebarOpen,
  ]);

  useEffect(() => {
    if (!menuOpenId) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target)) return;
      if ((target as HTMLElement).closest("[data-menu-trigger]")) return;
      setMenuOpenId(null);
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [menuOpenId]);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const t = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 300);
    return () => clearTimeout(t);
  }, [mobileSidebarOpen]);

  const confirmResetNotepad = useCallback((): boolean => {
    if (!notepadOpen) return true;
    if (!notepadDirty) return true;
    return confirm(
      "Ada kode yang belum disimpan di Notepad. Lanjutkan dan buang perubahan?"
    );
  }, [notepadOpen, notepadDirty]);

  /* ============================================================
     GRAPH HANDLERS
     ============================================================ */
  const handleDragStart = (e: React.DragEvent, note: Note) => {
    e.dataTransfer.setData("noteId", note.id);
    e.dataTransfer.effectAllowed = "copy";
  };

  const handleDropNote = async (note: Note, x: number, y: number) => {
    if (placed.some((p) => p.id === note.id)) return;
    const newPlaced = [...placed, { id: note.id, x, y }];
    setPlaced(newPlaced);
    setSelectedNote(note);
    writeCache({ notes, placed: newPlaced, linkedMap });
    try {
      await upsertGraphNode(note.id, x, y);
    } catch (err) {
      console.error("[Notebook] save node error:", err);
      setPlaced(placed);
      alert("Gagal menyimpan posisi node");
    }
  };

  const handleAddToGraph = (note: Note) => {
    setMenuOpenId(null);
    if (placed.some((p) => p.id === note.id)) return;
    const pos = autoPosition(placed.length);
    handleDropNote(note, pos.x, pos.y);
  };

  const handleNodeMove = async (noteId: string, x: number, y: number) => {
    const newPlaced = placed.map((p) =>
      p.id === noteId ? { ...p, x, y } : p
    );
    setPlaced(newPlaced);
    writeCache({ notes, placed: newPlaced, linkedMap });
    try {
      await upsertGraphNode(noteId, x, y);
    } catch (err) {
      console.error("[Notebook] move node error:", err);
    }
  };

  const handleRemoveFromGraph = async (noteId: string) => {
    const prev = placed;
    const newPlaced = placed.filter((n) => n.id !== noteId);
    setPlaced(newPlaced);

    const linkedIds = linkedMap[noteId] || [];
    const newMap = { ...linkedMap };
    delete newMap[noteId];
    linkedIds.forEach((id) => {
      newMap[id] = (newMap[id] || []).filter((x) => x !== noteId);
    });
    setLinkedMap(newMap);
    writeCache({ notes, placed: newPlaced, linkedMap: newMap });

    try {
      await removeGraphNode(noteId);
      for (const linkedId of linkedIds) {
        await deleteNoteLink(noteId, linkedId).catch(() => {});
      }
    } catch (err) {
      console.error("[Notebook] remove node error:", err);
      setPlaced(prev);
    }
  };

  const handleToggleLink = async (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const currentLinks = linkedMap[fromId] || [];
    const isLinked = currentLinks.includes(toId);

    const newMap = { ...linkedMap };
    if (isLinked) {
      newMap[fromId] = (newMap[fromId] || []).filter((id) => id !== toId);
      newMap[toId] = (newMap[toId] || []).filter((id) => id !== fromId);
    } else {
      newMap[fromId] = [...(newMap[fromId] || []), toId];
      newMap[toId] = [...(newMap[toId] || []), fromId];
    }
    setLinkedMap(newMap);
    writeCache({ notes, placed, linkedMap: newMap });

    try {
      if (isLinked) await deleteNoteLink(fromId, toId);
      else await createNoteLink(fromId, toId);
    } catch (err) {
      console.error("[Notebook] toggle link error:", err);
      setLinkedMap(linkedMap);
    }
  };

  /* ============================================================
     FOLDER HANDLERS
     ============================================================ */
  const openFolder = (name: string) => {
    setActiveFolder(name);
    setOpenFolders((prev) => ({ ...prev, [name]: true }));
  };

  const addFolder = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;

    try {
      const existing = await findFolderByName(trimmed, null);
      if (existing) {
        openFolder(trimmed);
        return;
      }

      const created = await createFolder(trimmed, "blue", null);
      setFolders((prev) => [...prev, created as FolderRecord]);
      openFolder(trimmed);
    } catch (err: any) {
      console.error("[addFolder]", err);
      alert("Gagal membuat folder: " + (err?.message || "Unknown"));
    }
  };

  const removeFolder = async (name: string) => {
    const targetFolder = folders.find((f) => !f.parent_id && f.name === name);

    if (!targetFolder) {
      alert("Folder tidak ditemukan");
      return;
    }

    const notesInFolder = notes.filter((n) => {
      const title = decodeHtml(n.title || "");
      return title.startsWith(`${name}/`);
    });

    const count = notesInFolder.length;
    const confirmMsg =
      count > 0
        ? `Folder "${name}" berisi ${count} catatan.\n\nFolder + semua catatan akan dipindahkan ke Trash. Lanjutkan?`
        : `Pindahkan folder "${name}" ke Trash?`;

    if (!confirm(confirmMsg)) return;

    try {
      for (const n of notesInFolder) {
        await trashNote(n.id);
      }
      await trashFolder(targetFolder.id);

      setFolders((prev) => prev.filter((f) => f.id !== targetFolder.id));

      if (activeFolder === name || activeFolder?.startsWith(`${name}/`)) {
        setActiveFolder(null);
      }

      fetchData(false);
    } catch (err: any) {
      console.error("[removeFolder]", err);
      alert("Gagal memindahkan ke Trash: " + (err?.message || "Unknown"));
    }
  };

  /* ============================================================
     FOLDER PICKER
     ============================================================ */
  const handlePickFolder = (folderName: string | null) => {
    if (!pendingCard) return;
    const type = pendingCard.presetType;
    const prefix = folderName ? `${folderName}/` : "";

    if (type === "notepad" && !confirmResetNotepad()) {
      setFolderPickerOpen(false);
      setPendingCard(null);
      return;
    }

    setFolderPickerOpen(false);
    setPendingCard(null);

    if (type === "notepad") {
      setNotepadKey((k) => k + 1);
      setNotepadFolder(folderName);
      setNotepadInitial(null);
      setNotepadDirty(false);
      setNotepadOpen(true);
      return;
    }

    openCreateModal(prefix, type === "ppt" ? "ppt" : "word");
  };

  const handleCardAction = (card: DocCard) => {
    if (card.presetType === "graph") {
      setGraphOpen(true);
      return;
    }
    if (card.presetType === "trash") {
      router.push("/notebook/trash");
      return;
    }

    setPendingCard(card);
    setFolderPickerOpen(true);
  };

  const openCreateModal = (
    presetTitle = "",
    type: "word" | "ppt" = "word"
  ) => {
    setCreateTitle(presetTitle);
    setCreateType(type);
    setCreateModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get("action") === "create-doc") {
      openCreateModal();
      router.replace("/notebook"); // Bersihkan URL
    }
  }, [searchParams, router]);

  const handleConfirmCreate = async () => {
    const trimmed = createTitle.trim();
    if (!trimmed) {
      alert("Judul tidak boleh kosong");
      return;
    }

    setCreating(true);
    try {
      const localType = createType;
      const newNote = await createNote(null, trimmed, "", {
        type: localType,
      });

      if (!newNote?.id) {
        alert("Server tidak mengembalikan ID dokumen.");
        return;
      }

      sessionStorage.removeItem(CACHE_KEY);
      setCreateModalOpen(false);
      setCreateTitle("");
      setCreateType("word");

      router.push(`/notebook/docs/${newNote.id}`);
    } catch (err) {
      console.error("[Notebook] create error:", err);
      alert("Gagal membuat catatan: " + (err as any)?.message);
    } finally {
      setCreating(false);
    }
  };

  const openRenameModal = (note: Note) => {
    setMenuOpenId(null);
    setRenameNoteId(note.id);
    setRenameValue(decodeHtml(note.title || ""));
  };

  const handleConfirmRename = async () => {
    if (!renameNoteId) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      alert("Judul tidak boleh kosong");
      return;
    }
    setRenaming(true);
    try {
      await updateNote(renameNoteId, { title: trimmed });
      setNotes((prev) =>
        prev.map((n) =>
          n.id === renameNoteId ? { ...n, title: trimmed } : n
        )
      );
      setSelectedNote((prev) =>
        prev && prev.id === renameNoteId ? { ...prev, title: trimmed } : prev
      );
      sessionStorage.removeItem(CACHE_KEY);
      setRenameNoteId(null);
      setRenameValue("");
    } catch (err) {
      console.error("[Notebook] rename error:", err);
      alert("Gagal mengganti judul");
    } finally {
      setRenaming(false);
    }
  };

  const handleOpenNote = async (note: Note) => {
    if (isCodeNote(note)) {
      if (!confirmResetNotepad()) return;

      const raw = decodeHtml(note.title || "");
      const parts = raw.split("/");
      const filename = parts.pop() || raw;
      const folder = parts.length > 0 ? parts.join("/").trim() : null;

      let fullContent = "";
      try {
        const detail = await getNote(note.id);
        fullContent = detail?.content || "";
      } catch (err) {
        console.error("[Notebook] fetch error:", err);
        fullContent = note.content_preview || "";
      }

      setNotepadKey((k) => k + 1);
      setNotepadInitial({
        filename,
        code: fullContent,
        language: detectLanguageFromFilename(filename),
      });
      setNotepadFolder(folder);
      setNotepadDirty(false);
      setNotepadOpen(true);
      return;
    }

    writeCache({ notes, placed, linkedMap });
    router.push(`/notebook/docs/${note.id}`);
  };

  const handleCopyNote = async (note: Note) => {
    try {
      await navigator.clipboard.writeText(decodeHtml(note.title || ""));
      setMenuOpenId(null);
    } catch {
      alert("Gagal menyalin");
    }
  };

  const handleTrashNote = async (note: Note) => {
    if (!confirm(`Pindahkan "${decodeHtml(note.title)}" ke trash?`)) return;
    setMenuOpenId(null);
    try {
      await trashNote(note.id);
      if (placed.some((p) => p.id === note.id)) {
        await handleRemoveFromGraph(note.id);
      }
      fetchData(false);
    } catch (err) {
      console.error("[Notebook] trash error:", err);
      alert("Gagal memindahkan ke trash");
    }
  };

  const handleMoveNoteToFolder = async (
    note: Note,
    targetPath: string | null
  ) => {
    const raw = decodeHtml(note.title || "");
    const parts = raw.split("/").map((s) => s.trim());
    const filename = parts.pop() || raw;

    const newTitle = targetPath ? `${targetPath}/${filename}` : filename;
    const conflict = notes.find(
      (n) => n.id !== note.id && decodeHtml(n.title || "") === newTitle
    );

    if (conflict) {
      alert(
        `Sudah ada file dengan nama "${filename}" di ${
          targetPath || "root"
        }. Ganti nama dulu.`
      );
      return;
    }

    const prevNotes = notes;
    setNotes((prev) =>
      prev.map((n) => (n.id === note.id ? { ...n, title: newTitle } : n))
    );

    try {
      await updateNote(note.id, { title: newTitle });
      sessionStorage.removeItem(CACHE_KEY);
    } catch (err) {
      console.error("[Notebook] move error:", err);
      setNotes(prevNotes);
      alert("Gagal memindahkan file");
    }
  };

  /* ============================================================
     FILTER + DERIVED
     ============================================================ */
  const filteredNotes = notes.filter((n) => {
    const raw = decodeHtml(n.title || "");
    const matchQuery = raw.toLowerCase().includes(query.toLowerCase());
    const matchType = typeFilter === "all" || n.type === typeFilter;
    return matchQuery && matchType;
  });

  const placedNotes = notes.filter((n) =>
    (placed ?? []).some((p) => p.id === n.id)
  );
  const totalLinks =
    Object.values(linkedMap ?? {}).reduce((sum, arr) => sum + arr.length, 0) / 2;

  const storageInfo = (() => {
    const TOTAL_QUOTA_BYTES = 5 * 1024 * 1024 * 1024;

    const wordBytes = notes
      .filter((n) => n.type === "word" && !isCodeNote(n))
      .reduce((sum, n) => sum + (n.content?.length || 0) * 2, 0);

    const codeBytes = notes
      .filter((n) => isCodeNote(n))
      .reduce((sum, n) => sum + (n.content?.length || 0) * 2, 0);

    const pptBytes = notes
      .filter((n) => n.type === "ppt")
      .reduce(
        (sum, n) => sum + JSON.stringify(n.slides || []).length * 2,
        0
      );

    const usedBytes = wordBytes + codeBytes + pptBytes;
    const percent =
      TOTAL_QUOTA_BYTES > 0 ? (usedBytes / TOTAL_QUOTA_BYTES) * 100 : 0;

    const formatBytes = (bytes: number): string => {
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      if (bytes < 1024 * 1024 * 1024)
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
      return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    };

    const safeUsed = Math.max(usedBytes, 1024);

    return {
      usedLabel: formatBytes(usedBytes),
      totalLabel: formatBytes(TOTAL_QUOTA_BYTES),
      percent,
      breakdown: [
        {
          label: "Dokumen",
          color: "#7c3aed",
          valueLabel: formatBytes(wordBytes),
          percent: safeUsed > 0 ? (wordBytes / safeUsed) * 100 : 0,
        },
        {
          label: "Kode",
          color: "#2563eb",
          valueLabel: formatBytes(codeBytes),
          percent: safeUsed > 0 ? (codeBytes / safeUsed) * 100 : 0,
        },
        {
          label: "Presentasi",
          color: "#ea580c",
          valueLabel: formatBytes(pptBytes),
          percent: safeUsed > 0 ? (pptBytes / safeUsed) * 100 : 0,
        },
      ],
    };
  })();

  const engagementTrend = (() => {
    const MONTHS_ID = [
      "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
      "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
    ];

    const now = new Date();

    const slots = Array.from({ length: 12 }, (_, i) => ({
      year: now.getFullYear(),
      month: i,
      label: MONTHS_ID[i],
      created: 0,
      updated: 0,
    }));

    notes.forEach((n) => {
      const c = new Date(n.created_at);
      const u = new Date(n.updated_at);

      const cSlot = slots.find(
        (s) => s.year === c.getFullYear() && s.month === c.getMonth()
      );
      if (cSlot) cSlot.created += 1;

      const uSlot = slots.find(
        (s) => s.year === u.getFullYear() && s.month === u.getMonth()
      );
      if (uSlot) uSlot.updated += 1;
    });

    const maxValue = Math.max(
      ...slots.map((s) => Math.max(s.created, s.updated)),
      1
    );

    const totalCreated = slots.reduce((sum, s) => sum + s.created, 0);
    const totalUpdated = slots.reduce((sum, s) => sum + s.updated, 0);

    return { slots, maxValue, totalCreated, totalUpdated };
  })();

  const notesDirectlyIn = (list: Note[], path: string): Note[] => {
    return list.filter((n) => {
      const title = decodeHtml(n.title || "");
      if (path === "") return !title.includes("/");
      if (!title.startsWith(`${path}/`)) return false;
      const rest = title.slice(path.length + 1);
      return rest.length > 0 && !rest.includes("/");
    });
  };

  const childFoldersOf = (list: Note[], path: string): string[] => {
    const all = new Set<string>();

    folders.forEach((f) => {
      const folderPath = buildFolderPath(f.id, folders);
      if (folderPath) all.add(folderPath);
    });

    list.forEach((n) => {
      const title = decodeHtml(n.title || "");
      const lastSlash = title.lastIndexOf("/");
      if (lastSlash > 0) {
        all.add(title.slice(0, lastSlash).trim());
      }
    });

    return Array.from(all)
      .filter((p) => {
        if (path === "") {
          return p.length > 0 && !p.includes("/");
        }
        if (!p.startsWith(`${path}/`)) return false;
        const rest = p.slice(path.length + 1);
        return rest.length > 0 && !rest.includes("/");
      })
      .sort();
  };

  const allRootFolders = (() => {
    const set = new Set<string>();

    folders.filter((f) => !f.parent_id).forEach((f) => set.add(f.name));

    notes.forEach((n) => {
      const title = decodeHtml(n.title || "");
      const lastSlash = title.lastIndexOf("/");
      if (lastSlash <= 0) return;
      const fullPath = title.slice(0, lastSlash).trim();
      const root = fullPath.split("/")[0].trim();
      if (root) set.add(root);
    });

    return Array.from(set).sort();
  })();

  const toggleFolder = (name: string) =>
    setOpenFolders((prev) => ({ ...prev, [name]: !prev[name] }));

  /* ============================================================
     NOTE MENU DROPDOWN
     ============================================================ */
  const renderNoteMenu = (note: Note, isPlaced: boolean) => (
    <div
      className="absolute right-0 top-full z-50 mt-1 w-40 overflow-hidden rounded-lg border border-white/20 bg-[#1C1F26] shadow-xl backdrop-blur-md"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleAddToGraph(note);
        }}
        disabled={isPlaced}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-gray-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Zap size={12} />
        {isPlaced ? "Sudah di graph" : "Tambah ke graph"}
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          openRenameModal(note);
        }}
        className="flex w-full items-center gap-2 border-t border-white/10 px-3 py-2 text-left text-xs text-gray-200 transition-colors hover:bg-white/10"
      >
        <Pencil size={12} />
        Ganti nama
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleCopyNote(note);
        }}
        className="flex w-full items-center gap-2 border-t border-white/10 px-3 py-2 text-left text-xs text-gray-200 transition-colors hover:bg-white/10"
      >
        <Copy size={12} />
        Copy judul
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleTrashNote(note);
        }}
        className="flex w-full items-center gap-2 border-t border-white/10 px-3 py-2 text-left text-xs text-red-400 transition-colors hover:bg-red-500/20"
      >
        <Trash2 size={12} />
        Hapus
      </button>
    </div>
  );

  /* ============================================================
     SIDEBAR TREE
     ============================================================ */
  const renderNoteLeaf = (
    note: Note,
    displayTitle: string,
    depth: number = 0
  ) => {
    const isMenuOpen = menuOpenId === note.id;
    const isPlaced = (placed ?? []).some((p) => p.id === note.id);
    const code = isCodeNote(note);

    return (
      <div
        key={note.id}
        className="group relative flex items-start gap-2 rounded-md py-1.5 pr-2 transition-colors hover:bg-white/10"
        style={{ paddingLeft: 8 + depth * 14 }}
      >
        <div className="mt-0.5 shrink-0 text-gray-400">
          {code ? (
            <Code size={13} />
          ) : note.type === "ppt" ? (
            <Presentation size={13} />
          ) : (
            <FileText size={13} />
          )}
        </div>

        <div
          className="min-w-0 flex-1 cursor-pointer"
          onDoubleClick={() => handleOpenNote(note)}
        >
          <p className="truncate text-[12px] text-gray-200">{displayTitle}</p>
          <p className="mt-0.5 text-[9px] text-gray-400">
            {new Date(note.updated_at).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
            })}
            {isPlaced && " · di graph"}
          </p>
        </div>

        <div className="relative shrink-0" ref={isMenuOpen ? menuRef : null}>
          <button
            type="button"
            data-menu-trigger
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpenId(isMenuOpen ? null : note.id);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="flex h-6 w-6 items-center justify-center rounded-md text-gray-400 opacity-0 transition-all group-hover:opacity-100 hover:bg-white/20 hover:text-white"
            style={{ opacity: isMenuOpen ? 1 : undefined }}
          >
            <MoreHorizontal size={14} />
          </button>
          {isMenuOpen && renderNoteMenu(note, isPlaced)}
        </div>
      </div>
    );
  };

  const renderFolderNode = (
    path: string,
    label: string,
    depth: number
  ): React.ReactNode => {
    const isOpen = !!openFolders[path];
    const childFolders = childFoldersOf(filteredNotes, path);
    const notesHere = notesDirectlyIn(filteredNotes, path);
    const total = childFolders.length + notesHere.length;
    const isEmpty = total === 0;

    return (
      <div key={path} className="relative">
        <button
          onClick={() => toggleFolder(path)}
          className="group flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left transition-colors hover:bg-white/10"
          style={{ paddingLeft: 8 + depth * 14 }}
        >
          <ChevronRight
            size={12}
            className={`shrink-0 text-gray-400 transition-transform ${
              isOpen ? "rotate-90" : ""
            } ${isEmpty ? "opacity-40" : ""}`}
          />
          <Folder
            size={14}
            className={`shrink-0 ${
              isEmpty ? "text-gray-500" : "text-gray-300"
            }`}
            strokeWidth={1.6}
          />
          <span
            className={`min-w-0 flex-1 truncate text-[12px] ${
              isEmpty
                ? "font-medium text-gray-500"
                : "font-semibold text-gray-200"
            }`}
          >
            {label}
          </span>

          {isEmpty ? (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-gray-600"
              title="Folder kosong"
            />
          ) : (
            <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-gray-300">
              {total}
            </span>
          )}
        </button>

        {isOpen && !isEmpty && (
          <div
            className="border-l border-white/10"
            style={{ marginLeft: 8 + depth * 14 + 11 }}
          >
            {childFolders.map((child) => {
              const childName = child
                .slice(path === "" ? 0 : path.length + 1)
                .trim();
              return renderFolderNode(child, childName, depth + 1);
            })}
            {notesHere.map((n) => {
              const fullTitle = decodeHtml(n.title || "Tanpa judul");
              const display = fullTitle.split("/").pop()?.trim() || fullTitle;
              return renderNoteLeaf(n, display, depth + 1);
            })}
          </div>
        )}
      </div>
    );
  };

  /* ============================================================
     SIDEBAR NOTES LIST — search + tree + aksi
     ============================================================ */
  const renderNotesList = () => {
    if (loading && notes.length === 0) {
      return (
        <div className="flex justify-center py-10">
          <Loader2 size={20} className="animate-spin text-gray-400" />
        </div>
      );
    }

    const rootFolders = childFoldersOf(filteredNotes, "");
    const rootNotes = notesDirectlyIn(filteredNotes, "");
    const hasQuery = query.trim().length > 0;
    const hasResults = rootFolders.length > 0 || rootNotes.length > 0;

    return (
      <div className="space-y-3">
        {/* ─── SEARCH BAR ─── */}
        <div className="relative">
          <Search
            size={12}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari catatan..."
            className="w-full rounded-lg border border-white/20 bg-black/40 py-2 pl-8 pr-8 text-[12px] text-white placeholder-gray-400 outline-none backdrop-blur-md focus:border-white/40 focus:bg-black/60"
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Bersihkan pencarian"
              className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-gray-400 transition hover:bg-white/20 hover:text-white"
            >
              <X size={12} />
            </button>
          )}
        </div>
        
        {/* ─── AKSI CEPAT (icon only, rata kanan) ─── */}
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => openCreateModal()}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-gray-900 transition hover:bg-gray-200"
            title="Catatan baru"
            aria-label="Catatan baru"
          >
            <Plus size={13} strokeWidth={2.4} />
          </button>
          <button
            onClick={() => router.push("/notebook/trash")}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-gray-300 transition hover:bg-white/10 hover:text-white"
            title="Trash"
            aria-label="Trash"
          >
            <Trash2 size={13} />
          </button>
          <button
            onClick={() => fetchData(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-gray-300 transition hover:bg-white/10 hover:text-white"
            title="Refresh"
            aria-label="Refresh"
          >
            <RotateCw size={13} />
          </button>
        </div>

        {/* ─── INFO HASIL ─── */}
        {hasQuery && (
          <div className="flex items-center justify-between px-1 text-[10px] text-gray-400">
            <span>
              {filteredNotes.length} hasil untuk{" "}
              <span className="font-semibold text-gray-200">
                &ldquo;{query}&rdquo;
              </span>
            </span>
          </div>
        )}

        {/* ─── Empty state ─── */}
        {!loading && !hasResults && (
          <div className="rounded-xl border border-dashed border-white/20 bg-white/5 px-4 py-10 text-center">
            <p className="text-xs text-gray-400">
              {hasQuery
                ? `Tidak ada hasil untuk "${query}"`
                : "Belum ada catatan"}
            </p>
            {hasQuery ? (
              <button
                onClick={() => setQuery("")}
                className="mt-3 inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-medium text-gray-300 hover:bg-white/10"
              >
                <X size={11} /> Bersihkan pencarian
              </button>
            ) : (
              <button
                onClick={() => openCreateModal()}
                className="mt-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] text-gray-900 hover:bg-gray-200"
              >
                <Plus size={11} /> Buat catatan
              </button>
            )}
          </div>
        )}

        {/* ─── Tree ─── */}
        {hasResults && (
          <div className="space-y-0.5">
            {rootFolders.map((path) => renderFolderNode(path, path, 0))}

            {rootNotes.length > 0 && (
              <>
                <p className="mt-3 mb-1 px-2 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
                  Umum
                </p>
                {rootNotes.map((n) =>
                  renderNoteLeaf(n, decodeHtml(n.title || "Tanpa judul"), 0)
                )}
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-transparent text-gray-100">
      
      {/* ==================== HEADER ==================== */}
      <header className="shrink-0 border-b border-white/10 bg-transparent">
        <div className="flex items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
          {/* KIRI: Judul */}
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-gray-400">
              Docs
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Docs
            </h1>
          </div>

          {/* KANAN: aksi — konsisten desktop & mobile */}
          <div className="flex items-center gap-2">
            {/* Filter — desktop only */}
            <div className="relative hidden lg:block">
              <button
                onClick={() => setFilterOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-gray-200 transition hover:bg-white/10 hover:text-white"
              >
                <Filter size={13} />
                <span>Filter</span>
              </button>
              {filterOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setFilterOpen(false)}
                  />
                  <div className="absolute right-0 top-full z-50 mt-1 w-40 overflow-hidden rounded-lg border border-white/20 bg-[#1C1F26] shadow-xl backdrop-blur-md">
                    {(["all", "word", "ppt"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          setTypeFilter(t);
                          setFilterOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition hover:bg-white/10 ${
                          typeFilter === t
                            ? "font-semibold text-white"
                            : "text-gray-300"
                        }`}
                      >
                        <span>
                          {t === "all"
                            ? "Semua"
                            : t === "word"
                            ? "Word"
                            : "Presentasi"}
                        </span>
                        {typeFilter === t && <span>✓</span>}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Tombol Baru — desktop only */}
            <button
              onClick={() => openCreateModal()}
              className="hidden items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-medium text-gray-900 transition hover:bg-gray-200 lg:flex"
            >
              <Plus size={13} /> Baru
            </button>

            {/* Toggle sidebar */}
            <button
              onClick={() => {
                if (typeof window !== "undefined" && window.innerWidth < 1024) {
                  setMobileSidebarOpen(true);
                } else {
                  setRightSidebarOpen((v) => !v);
                }
              }}
              aria-label="Buka Sprint Archives"
              title="Sprint Archives"
              className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                rightSidebarOpen
                  ? "border-white bg-white text-gray-900 hover:bg-gray-200"
                  : "border-white/20 bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <PanelRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* ==================== BODY ==================== */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto 
  [scrollbar-width:thin] 
  [scrollbar-color:rgba(255,255,255,0.2)_transparent] 
  [&::-webkit-scrollbar]:w-1.5 
  [&::-webkit-scrollbar-track]:bg-transparent 
  [&::-webkit-scrollbar-thumb]:rounded-full 
  [&::-webkit-scrollbar-thumb]:bg-white/20 
  hover:[&::-webkit-scrollbar-thumb]:bg-white/40">
          <div className="mx-auto max-w-[1200px] p-4 sm:p-6 lg:p-8">
            {/* Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {DOC_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="group rounded-xl border border-white/20 bg-black/30 p-5 backdrop-blur-md transition-all hover:bg-black/40 hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-9 w-9 items-center justify-center text-white">
                        <Icon size={22} />
                      </div>

                      <button
                        onClick={() => handleCardAction(card)}
                        className="rounded border border-white bg-white px-2 py-0.5 text-[10px] font-medium text-gray-900 transition hover:bg-gray-200"
                      >
                        {card.actionLabel}
                      </button>
                    </div>

                    <h3 className="mt-4 text-sm font-semibold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-gray-300">
                      {card.desc}
                    </p>

                    <button
                      onClick={() => handleCardAction(card)}
                      className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 hover:text-white hover:underline"
                    >
                      {card.linkLabel}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* GRAPH PANEL */}
            {graphOpen && (
              <div
                ref={graphPanelRef}
                className="mt-4 overflow-hidden rounded-xl border border-white/20 bg-black/30 shadow-lg backdrop-blur-md"
              >
                <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-white/5 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center text-white">
                      <Network size={20} strokeWidth={1.6} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        Graph Catatan
                      </h3>
                      <p className="text-[10px] text-gray-400">
                        {placed.length} node · {totalLinks} link · drag dari
                        kiri ke canvas
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => fetchData(false)}
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-white/20 px-3 text-[11px] font-medium text-gray-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <Unlink size={12} /> Refresh
                    </button>
                    <button
                      onClick={() => setGraphOpen(false)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-white/10 hover:text-white"
                      aria-label="Tutup graph"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex h-[520px] min-h-0">
                  <div className="hidden w-[220px] shrink-0 flex-col border-r border-white/10 bg-black/20 md:flex">
                    <div className="border-b border-white/10 px-3 py-2">
                      <p className="text-[11px] font-semibold text-white">
                        Catatan
                      </p>
                      <p className="text-[9px] text-gray-400">
                        Drag ke canvas untuk tambah
                      </p>
                    </div>
                    <div className="flex-1 overflow-y-auto p-1.5">
                      {notes.length === 0 && (
                        <p className="px-2 py-4 text-center text-[10px] text-gray-500">
                          Belum ada catatan
                        </p>
                      )}
                      {notes.map((note) => {
                        const isPlaced = (placed ?? []).some(
                          (p) => p.id === note.id
                        );
                        const raw = decodeHtml(note.title || "Tanpa judul");
                        const code = isCodeNote(note);
                        return (
                          <div
                            key={note.id}
                            draggable={!isPlaced}
                            onDragStart={(e) => handleDragStart(e, note)}
                            className={`mb-1 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] transition ${
                              isPlaced
                                ? "cursor-default bg-white/5 text-gray-500"
                                : "cursor-grab text-gray-200 hover:bg-white/10 active:cursor-grabbing"
                            }`}
                          >
                            <GripVertical
                              size={10}
                              className="shrink-0 text-gray-500"
                            />
                            {code ? (
                              <Code
                                size={11}
                                className="shrink-0 text-gray-400"
                              />
                            ) : note.type === "ppt" ? (
                              <Presentation
                                size={11}
                                className="shrink-0 text-gray-400"
                              />
                            ) : (
                              <FileText
                                size={11}
                                className="shrink-0 text-gray-400"
                              />
                            )}
                            <span className="truncate font-medium">{raw}</span>
                            {(linkedMap[note.id] || []).length > 0 && (
                              <span className="ml-auto flex shrink-0 items-center gap-0.5 text-[9px] text-gray-400">
                                <Link2 size={8} />
                                {(linkedMap[note.id] || []).length}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-transparent">
                    <NoteGraph
                      allNotes={notes}
                      placedNodes={placedNotes}
                      placed={placed}
                      selectedNote={selectedNote}
                      linkedMap={linkedMap}
                      onToggleLink={handleToggleLink}
                      onSelectNote={setSelectedNote}
                      onOpenNote={handleOpenNote}
                      onRemoveFromGraph={handleRemoveFromGraph}
                      onDropNote={handleDropNote}
                      onNodeMove={handleNodeMove}
                    />

                    <NoteBookPanel
                      placedNodes={placedNotes}
                      linkedMap={linkedMap}
                      onSelectNote={setSelectedNote}
                      onOpenNote={handleOpenNote}
                    />
                  </div>
                </div>
              </div>
            )}

            {notepadOpen && (
              <NotepadPanel
                key={notepadKey}
                folderName={notepadFolder}
                initialData={notepadInitial}
                onDirtyChange={setNotepadDirty}
                onSave={async (filename, content) => {
                  const prefix = notepadFolder ? `${notepadFolder}/` : "";
                  const fullTitle = `${prefix}${filename}`;

                  const existing = notes.find((n) => {
                    const raw = decodeHtml(n.title || "");
                    return raw === fullTitle || raw === filename;
                  });

                  if (existing) {
                    await updateNote(existing.id, {
                      title: fullTitle,
                      content,
                    });
                    setNotes((prev) =>
                      prev.map((n) =>
                        n.id === existing.id
                          ? { ...n, title: fullTitle, content }
                          : n
                      )
                    );
                  } else {
                    const newNote = await createNote(null, fullTitle, content);
                    if (newNote?.id) {
                      setNotes((prev) => [newNote, ...prev]);
                    }
                  }

                  sessionStorage.removeItem(CACHE_KEY);
                  setNotepadDirty(false);
                }}
                onClose={() => {
                  setNotepadOpen(false);
                  setNotepadFolder(null);
                  setNotepadInitial(null);
                  setNotepadDirty(false);
                }}
              />
            )}

            <ShortcutPanel
              shortcuts={[]}
              customFolders={allRootFolders}
              activeFolder={activeFolder}
              onOpenFolder={openFolder}
              onAddFolder={addFolder}
              onRemoveFolder={removeFolder}
            />

            {activeFolder && (
              <FolderPanel
                folderName={activeFolder}
                allNotes={notes}
                placedIds={placed.map((p) => p.id)}
                menuOpenId={menuOpenId}
                menuRef={menuRef}
                subFolders={folders
                  .filter((f) => f.parent_id)
                  .map((f) => buildFolderPath(f.id, folders))}
                onClose={() => setActiveFolder(null)}
                onCreateDoc={(path) => openCreateModal(`${path}/`, "word")}
                onCreatePpt={(path) => openCreateModal(`${path}/`, "ppt")}
                onCreateKode={(path) => {
                  if (!confirmResetNotepad()) return;
                  setNotepadKey((k) => k + 1);
                  setNotepadFolder(path);
                  setNotepadInitial(null);
                  setNotepadDirty(false);
                  setNotepadOpen(true);
                }}
                onCreateFolder={async (parentPath) => {
                  const name = prompt("Nama sub-folder:");
                  if (!name) return;
                  const trimmed = name.trim();
                  if (!trimmed) return;

                  const parentFolder = folders.find((f) => {
                    const folderPath = buildFolderPath(f.id, folders);
                    return folderPath === parentPath;
                  });

                  if (!parentFolder) {
                    alert("Parent folder tidak ditemukan");
                    return;
                  }

                  try {
                    const existing = await findFolderByName(
                      trimmed,
                      parentFolder.id
                    );
                    if (existing) {
                      alert("Folder sudah ada");
                      return;
                    }

                    const created = await createFolder(
                      trimmed,
                      "blue",
                      parentFolder.id
                    );
                    setFolders((prev) => [...prev, created as FolderRecord]);

                    const fullName = `${parentPath}/${trimmed}`;
                    setOpenFolders((prev) => ({
                      ...prev,
                      [fullName]: true,
                    }));
                  } catch (err: any) {
                    console.error("[createSubFolder]", err);
                    alert(
                      "Gagal membuat subfolder: " +
                        (err?.message || "Unknown")
                    );
                  }
                }}
                onOpenNote={handleOpenNote}
                onToggleMenu={setMenuOpenId}
                renderNoteMenu={renderNoteMenu}
                onMoveNoteToFolder={handleMoveNoteToFolder}
              />
            )}

            {/* CHARTS */}
            <section className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
              <div className="rounded-xl border border-white/20 bg-black/30 p-5 shadow-lg backdrop-blur-md">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Documentation Engagement Trend
                    </h3>
                    <p className="mt-0.5 text-[10px] text-gray-400">
                      Januari – Desember {new Date().getFullYear()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5 text-[10px] font-medium text-gray-300">
                      <span className="h-2 w-2 rounded-full bg-violet-400" />
                      Dibuat
                    </span>
                    <span className="flex items-center gap-1.5 text-[10px] font-medium text-gray-300">
                      <span className="h-2 w-2 rounded-full bg-blue-400" />
                      Diubah
                    </span>
                  </div>
                </div>

                <div className="mt-5">
                  <svg viewBox="0 0 600 240" className="h-56 w-full">
                    <defs>
                      <linearGradient
                        id="gradCreated"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#a78bfa"
                          stopOpacity="0.35"
                        />
                        <stop
                          offset="100%"
                          stopColor="#a78bfa"
                          stopOpacity="0"
                        />
                      </linearGradient>
                      <linearGradient
                        id="gradUpdated"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#60a5fa"
                          stopOpacity="0.28"
                        />
                        <stop
                          offset="100%"
                          stopColor="#60a5fa"
                          stopOpacity="0"
                        />
                      </linearGradient>
                    </defs>

                    {(() => {
                      const PAD_L = 42;
                      const PAD_R = 12;
                      const PAD_T = 12;
                      const PAD_B = 32;

                      const w = 600;
                      const h = 240;
                      const chartW = w - PAD_L - PAD_R;
                      const chartH = h - PAD_T - PAD_B;

                      const max = engagementTrend.maxValue;
                      const maxRounded = Math.max(Math.ceil(max / 5) * 5, 5);
                      const ySteps = 4;

                      const pointsCreated = engagementTrend.slots.map(
                        (s, i) => ({
                          x:
                            PAD_L +
                            (i / (engagementTrend.slots.length - 1)) * chartW,
                          y:
                            PAD_T +
                            chartH -
                            (s.created / maxRounded) * chartH,
                        })
                      );
                      const pointsUpdated = engagementTrend.slots.map(
                        (s, i) => ({
                          x:
                            PAD_L +
                            (i / (engagementTrend.slots.length - 1)) * chartW,
                          y:
                            PAD_T +
                            chartH -
                            (s.updated / maxRounded) * chartH,
                        })
                      );

                      const bottom = PAD_T + chartH;

                      const areaCreated =
                        smoothPath(pointsCreated) +
                        ` L ${
                          pointsCreated[pointsCreated.length - 1].x
                        } ${bottom}` +
                        ` L ${pointsCreated[0].x} ${bottom} Z`;

                      const areaUpdated =
                        smoothPath(pointsUpdated) +
                        ` L ${
                          pointsUpdated[pointsUpdated.length - 1].x
                        } ${bottom}` +
                        ` L ${pointsUpdated[0].x} ${bottom} Z`;

                      return (
                        <>
                          {Array.from({ length: ySteps + 1 }).map((_, i) => {
                            const val = (maxRounded / ySteps) * (ySteps - i);
                            const y = PAD_T + (i / ySteps) * chartH;
                            return (
                              <g key={i}>
                                <line
                                  x1={PAD_L}
                                  x2={w - PAD_R}
                                  y1={y}
                                  y2={y}
                                  stroke="rgba(255,255,255,0.1)"
                                  strokeWidth="1"
                                />
                                <text
                                  x={PAD_L - 8}
                                  y={y + 3}
                                  textAnchor="end"
                                  style={{ fontSize: 9, fill: "#9ca3af" }}
                                >
                                  {val}
                                </text>
                              </g>
                            );
                          })}

                          <path d={areaCreated} fill="url(#gradCreated)" />
                          <path d={areaUpdated} fill="url(#gradUpdated)" />

                          <path
                            d={smoothPath(pointsCreated)}
                            fill="none"
                            stroke="#a78bfa"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <path
                            d={smoothPath(pointsUpdated)}
                            fill="none"
                            stroke="#60a5fa"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />

                          {engagementTrend.slots.map((s, i) => {
                            const x =
                              PAD_L +
                              (i / (engagementTrend.slots.length - 1)) *
                                chartW;
                            return (
                              <text
                                key={i}
                                x={x}
                                y={h - 10}
                                textAnchor="middle"
                                style={{ fontSize: 9, fill: "#9ca3af" }}
                              >
                                {s.label}
                              </text>
                            );
                          })}
                        </>
                      );
                    })()}
                  </svg>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                  <div>
                    <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">
                      Total Dibuat
                    </p>
                    <p className="mt-0.5 text-base font-bold text-white">
                      {engagementTrend.totalCreated}
                      <span className="ml-1 text-[10px] font-medium text-gray-400">
                        catatan
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">
                      Total Diubah
                    </p>
                    <p className="mt-0.5 text-base font-bold text-white">
                      {engagementTrend.totalUpdated}
                      <span className="ml-1 text-[10px] font-medium text-gray-400">
                        kali
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-white/20 bg-black/30 p-5 shadow-lg backdrop-blur-md">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Penyimpanan
                    </h3>
                    <p className="mt-0.5 text-[10px] text-gray-400">
                      Penggunaan ruang catatan
                    </p>
                  </div>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-gray-300">
                    {Math.round(storageInfo.percent)}%
                  </span>
                </div>

                <div className="mt-4">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-500"
                      style={{
                        width: `${Math.min(storageInfo.percent, 100)}%`,
                      }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px]">
                    <span className="font-medium text-white">
                      {storageInfo.usedLabel}
                    </span>
                    <span className="text-gray-400">
                      dari {storageInfo.totalLabel}
                    </span>
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  {storageInfo.breakdown.map((item) => (
                    <div key={item.label}>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5 text-gray-300">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.label}
                        </span>
                        <span className="font-medium text-white">
                          {item.valueLabel}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${item.percent}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <div className="h-8" />
          </div>
        </div>

        {/* RIGHT SIDEBAR — desktop */}
        {rightSidebarOpen && (
          <aside className="hidden w-[320px] shrink-0 flex-col border-l border-white/10 bg-[#1C1F26]/80 backdrop-blur-xl lg:flex">
            <div className="flex items-center justify-end gap-1 border-b border-white/10 px-4 py-3">
              <button className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-white/10 hover:text-white">
                <Bell size={15} />
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-white/10 hover:text-white">
                <Inbox size={15} />
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-white/10 hover:text-white">
                <Share2 size={15} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 
  [scrollbar-width:thin] 
  [scrollbar-color:rgba(255,255,255,0.2)_transparent] 
  [&::-webkit-scrollbar]:w-1.5 
  [&::-webkit-scrollbar-track]:bg-transparent 
  [&::-webkit-scrollbar-thumb]:rounded-full 
  [&::-webkit-scrollbar-thumb]:bg-white/20 
  hover:[&::-webkit-scrollbar-thumb]:bg-white/40">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-bold tracking-tight text-white">
                  Sprint Archives
                </h2>
              </div>
              <p className="mb-5 text-[11px] leading-relaxed text-gray-400">
                Past sprint plans, retrospectives, and key decisions for tracking
                team velocity and iteration history.
              </p>
              {renderNotesList()}
            </div>
          </aside>
        )}
      </div>

      {/* MOBILE SIDEBAR */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}
      <aside
        className={`fixed right-0 top-0 z-50 flex h-[100dvh] w-full max-w-[85vw] flex-col border-l border-white/10 bg-[#1C1F26]/95 shadow-2xl backdrop-blur-xl transition-transform duration-300 lg:hidden ${
          mobileSidebarOpen
            ? "translate-x-0"
            : "pointer-events-none translate-x-full"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4">
          <div>
            <p className="text-sm font-semibold text-white">
              Sprint Archives
            </p>
            <p className="text-[10px] text-gray-400">{notes.length} catatan</p>
          </div>
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 
  [scrollbar-width:thin] 
  [&::-webkit-scrollbar]:w-1.5 
  [&::-webkit-scrollbar-track]:bg-transparent 
  [&::-webkit-scrollbar-thumb]:rounded-full 
  [&::-webkit-scrollbar-thumb]:bg-white/20">{renderNotesList()}</div>
      </aside>

      {/* FOLDER PICKER MODAL */}
      {folderPickerOpen && pendingCard && (
        <>
          <div
            className="fixed inset-0 z-[85] bg-black/60 backdrop-blur-sm"
            onClick={() => {
              setFolderPickerOpen(false);
              setPendingCard(null);
            }}
          />
          <div className="fixed left-1/2 top-1/2 z-[95] w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/20 bg-[#1C1F26] p-5 shadow-2xl">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-6 w-6 items-center justify-center text-white">
                <Folder size={22} strokeWidth={1.6} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Simpan ke Folder Mana?
                </h3>
                <p className="text-[10px] text-gray-400">
                  Pilih folder untuk{" "}
                  <span className="font-medium text-gray-200">
                    {pendingCard.title}
                  </span>
                </p>
              </div>
            </div>

            <div className="max-h-[280px] overflow-y-auto rounded-lg border border-white/10">
              <button
                onClick={() => handlePickFolder(null)}
                className="flex w-full items-center gap-2 border-b border-white/10 px-3 py-2.5 text-left transition hover:bg-white/5"
              >
                <FileText size={14} className="shrink-0 text-gray-400" />
                <span className="flex-1 text-[12px] font-medium text-white">
                  Umum
                </span>
                <span className="text-[10px] text-gray-500">tanpa folder</span>
              </button>

              {allRootFolders.map((name) => (
                <button
                  key={name}
                  onClick={() => handlePickFolder(name)}
                  className="flex w-full items-center gap-2 border-b border-white/10 px-3 py-2.5 text-left transition last:border-b-0 hover:bg-white/5"
                >
                  <Folder
                    size={14}
                    className="shrink-0 text-gray-400"
                    strokeWidth={1.6}
                  />
                  <span className="flex-1 truncate text-[12px] font-medium text-white">
                    {name}
                  </span>
                  <ChevronRight size={12} className="shrink-0 text-gray-500" />
                </button>
              ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setFolderPickerOpen(false);
                  setPendingCard(null);
                }}
                className="rounded-lg border border-white/20 px-4 py-2 text-xs font-medium text-gray-300 transition-colors hover:bg-white/10"
              >
                Batal
              </button>
            </div>
          </div>
        </>
      )}

      {/* CREATE MODAL */}
      {createModalOpen && (
        <>
          <div
            className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm"
            onClick={() => !creating && setCreateModalOpen(false)}
          />
          <div className="fixed left-1/2 top-1/2 z-[90] w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/20 bg-[#1C1F26] p-5 shadow-2xl">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-6 w-6 items-center justify-center text-white">
                {createType === "ppt" ? (
                  <Presentation size={22} />
                ) : (
                  <FileText size={22} />
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  {createType === "ppt" ? "Presentasi Baru" : "Dokumen Baru"}
                </h3>
                <p className="text-[10px] text-gray-400">
                  {createType === "ppt"
                    ? "Beri judul untuk presentasi"
                    : "Beri judul untuk dokumen"}
                </p>
              </div>
            </div>

            <div className="mb-3 flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-gray-200">
                {createType === "ppt" ? (
                  <>
                    <Presentation size={10} /> Slides
                  </>
                ) : (
                  <>
                    <FileText size={10} /> Docs
                  </>
                )}
              </span>
              <span className="text-[10px] text-gray-400">
                Buka di halaman Docs
              </span>
            </div>

            <input
              autoFocus
              type="text"
              value={createTitle}
              onChange={(e) => setCreateTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleConfirmCreate();
                }
                if (e.key === "Escape" && !creating) setCreateModalOpen(false);
              }}
              placeholder="Judul catatan..."
              className="w-full rounded-lg border border-white/20 bg-black/40 px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none backdrop-blur-md focus:border-white/40"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                disabled={creating}
                className="rounded-lg border border-white/20 px-4 py-2 text-xs font-medium text-gray-300 transition-colors hover:bg-white/10 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmCreate}
                disabled={creating || !createTitle.trim()}
                className="flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-medium text-gray-900 transition-colors hover:bg-gray-200 disabled:opacity-50"
              >
                {creating ? (
                  <>
                    <Loader2 size={12} className="animate-spin" /> Membuat...
                  </>
                ) : (
                  <>
                    <Plus size={12} />
                    Buat {createType === "ppt" ? "Presentasi" : "Dokumen"}
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}

      {/* RENAME MODAL */}
      {renameNoteId && (
        <>
          <div
            className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm"
            onClick={() => !renaming && setRenameNoteId(null)}
          />
          <div className="fixed left-1/2 top-1/2 z-[90] w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/20 bg-[#1C1F26] p-5 shadow-2xl">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-6 w-6 items-center justify-center text-white">
                <Pencil size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Ganti Judul Catatan
                </h3>
                <p className="text-[10px] text-gray-400">
                  Masukkan judul baru
                </p>
              </div>
            </div>

            <input
              autoFocus
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleConfirmRename();
                if (e.key === "Escape" && !renaming) setRenameNoteId(null);
              }}
              className="w-full rounded-lg border border-white/20 bg-black/40 px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none backdrop-blur-md focus:border-white/40"
            />

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameNoteId(null)}
                disabled={renaming}
                className="rounded-lg border border-white/20 px-4 py-2 text-xs font-medium text-gray-300 transition-colors hover:bg-white/10 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmRename}
                disabled={renaming || !renameValue.trim()}
                className="flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-medium text-gray-900 transition-colors hover:bg-gray-200 disabled:opacity-50"
              >
                {renaming ? (
                  <>
                    <Loader2 size={12} className="animate-spin" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <Pencil size={12} /> Simpan
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function NotebookPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-gray-400">Memuat...</div>}>
      <NotebookContent />
    </Suspense>
  );
}