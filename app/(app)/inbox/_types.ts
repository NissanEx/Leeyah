/* ============================================================
   TYPES
   ============================================================ */
export type Letter = {
  id: string;
  senderId: string;
  senderName: string;
  senderInitials: string;
  senderAvatar: string | null;
  senderEmail: string;
  receiverId: string;
  receiverName: string;
  receiverInitials: string;
  receiverAvatar: string | null;
  receiverEmail: string;
  content: string;
  subject: string;
  createdAt: string;
  readAt: string | null;
  event: string | null;
  payload: any;
  isMine: boolean;
  starred: boolean;
};

export type FileAttachment = {
  kind: "file";
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
  path: string;
};

export type NoteAttachment = {
  kind: "note";
  id: string;
  name: string;
  noteId: string;
  noteType: "word" | "ppt" | "code";
  preview?: string;
};

export type Attachment = FileAttachment | NoteAttachment;

export type UserOption = {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatar: string | null;
};

export type NoteOption = {
  id: string;
  title: string;
  type: "word" | "ppt" | "code";
  preview?: string;
  updatedAt: string;
};

export type Tab = "masuk" | "terkirim" | "semua";

/* ============================================================
   HELPERS
   ============================================================ */
export function toInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "??"
  );
}

/* "10:32 AM" untuk hari ini, "Kemarin", atau tanggal */
export function formatTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7)
    return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/* "10:32 AM (15 min ago)" untuk detail view */
export function formatTimeWithAgo(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  const timeStr = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  if (diffMin < 1) return `${timeStr} (just now)`;
  if (diffMin < 60) return `${timeStr} (${diffMin} min ago)`;
  if (diffMin < 1440)
    return `${timeStr} (${Math.floor(diffMin / 60)}h ago)`;
  return `${timeStr} (${Math.floor(diffMin / 1440)}d ago)`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const CODE_EXTENSIONS = [
  ".html", ".htm", ".css", ".js", ".jsx", ".ts", ".tsx",
  ".py", ".json", ".sql", ".sh", ".md", ".txt",
  ".yml", ".yaml", ".toml", ".ini", ".conf", ".env", ".log",
  ".java", ".c", ".cpp", ".rb", ".go", ".rs", ".php",
];

export function detectNoteType(
  title: string,
  dbType: string | null | undefined
): "word" | "ppt" | "code" {
  const cleanTitle = title.split("?")[0].trim();
  const lower = cleanTitle.toLowerCase();
  if (CODE_EXTENSIONS.some((ext) => lower.endsWith(ext))) return "code";
  if (dbType === "ppt") return "ppt";
  if (dbType === "code") return "code";
  return "word";
}

export function noteTypeLabel(type: "word" | "ppt" | "code"): string {
  if (type === "code") return "Kode";
  if (type === "ppt") return "Presentasi";
  return "Dokumen";
}

/* ============================================================
   CONSTANTS
   ============================================================ */
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export const ACCEPTED_FILE_TYPES = [
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".txt", ".csv", ".zip", ".rar",
  ".jpg", ".jpeg", ".png", ".webp", ".gif",
].join(",");