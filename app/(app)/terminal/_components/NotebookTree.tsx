"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  FileText,
  FileCode,
  FileJson,
  FileImage,
  FileArchive,
  Loader2,
  RotateCw,
  Plus,
  FolderPlus,
  Trash2,
  Check,
  AlertCircle,
} from "lucide-react";

/* ============================================================
   TYPES
   ============================================================ */
type TreeNode = {
  name: string;
  path: string;
  relPath: string;
  type: "folder" | "file";
  children?: TreeNode[];
  ext?: string;
  size?: number;
  modified?: number;
};

/* ============================================================
   HELPERS
   ============================================================ */
function formatBytes(bytes?: number): string {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Kb`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / 1024 / 1024).toFixed(1)} Mb`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} Gb`;
}

function formatDate(ms?: number): string {
  if (!ms) return "";
  try {
    return new Date(ms).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return "";
  }
}

function getFileIcon(ext?: string) {
  switch (ext) {
    case "ts":
    case "tsx":
    case "js":
    case "jsx":
    case "py":
    case "html":
    case "css":
    case "sh":
    case "rb":
    case "go":
    case "rs":
    case "php":
    case "java":
    case "c":
    case "cpp":
    case "md":
      return FileCode;
    case "json":
      return FileJson;
    case "png":
    case "jpg":
    case "jpeg":
    case "gif":
    case "webp":
    case "svg":
    case "ico":
      return FileImage;
    case "zip":
    case "rar":
    case "tar":
    case "gz":
      return FileArchive;
    default:
      return FileText;
  }
}

/* ============================================================
   COMPONENT
   ============================================================ */
export default function NotebookTree({
  onFolderClick,
}: {
  onFolderClick?: (folderPath: string) => void;
}) {
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [isElectron, setIsElectron] = useState(false);
  const [notebookDir, setNotebookDir] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  /* Load tree dari filesystem */
  const loadTree = useCallback(async () => {
    if (typeof window === "undefined") return;
    const api = (window as any).electronAPI;

    if (!api?.notebookScan) {
      setIsElectron(false);
      setLoading(false);
      return;
    }

    setIsElectron(true);
    setLoading(true);
    setError("");

    try {
      const result = await api.notebookScan();
      if (!result?.success) {
        setError(result?.error || "Gagal scan");
        setTree([]);
      } else {
        setTree(result.tree || []);
        if (result.notebookDir) setNotebookDir(result.notebookDir);
      }
    } catch (err: any) {
      setError(err?.message || "Error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  /* Count total files */
  const countFiles = (nodes: TreeNode[]): number => {
    let total = 0;
    for (const n of nodes) {
      if (n.type === "folder" && n.children) total += countFiles(n.children);
      else total++;
    }
    return total;
  };

  /* Upload files */
  const handleUpload = async () => {
    if (uploading) return;
    const api = (window as any).electronAPI;
    if (!api?.notebookPickFiles) return;

    setUploading(true);
    try {
      const result = await api.notebookPickFiles("");
      if (!result?.success) {
        alert("Gagal: " + (result?.error || "Unknown"));
        return;
      }
      if (result.count > 0) {
        await loadTree();
        showToast(`${result.count} file diimport`);
      }
    } catch (err: any) {
      alert("Gagal: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  /* Import folder */
  const handleImportFolder = async () => {
    if (uploading) return;
    const api = (window as any).electronAPI;
    if (!api?.notebookPickFolder) return;

    setUploading(true);
    try {
      const result = await api.notebookPickFolder("");
      if (!result?.success) {
        alert("Gagal: " + (result?.error || "Unknown"));
        return;
      }
      if (result.totalFiles > 0) {
        await loadTree();
        showToast(
          `${result.totalFiles} file dari "${result.rootName}" diimport`
        );
      }
    } catch (err: any) {
      alert("Gagal: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  /* Klik file */
  const handleFileClick = async (node: TreeNode) => {
    const api = (window as any).electronAPI;
    if (!api?.notebookOpenFile) return;
    await api.notebookOpenFile(node.path);
  };

  /* Delete */
  const handleDelete = async (node: TreeNode) => {
    if (!confirm(`Hapus "${node.name}"?`)) return;
    const api = (window as any).electronAPI;
    if (!api?.notebookDelete) return;

    const result = await api.notebookDelete(node.path);
    if (result?.success) {
      await loadTree();
      showToast("Dihapus");
    } else {
      alert("Gagal hapus: " + (result?.error || "Unknown"));
    }
  };

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <div className="relative flex min-h-0 flex-col overflow-hidden">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <Folder size={13} className="text-gray-400" />
          <span className="text-[12px] font-semibold tracking-tight text-white">
            notebook
          </span>
          {!loading && !error && (
            <span className="rounded-full bg-white/5 px-1.5 py-px text-[9px] font-medium text-gray-500">
              {countFiles(tree)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {/* Import folder */}
          <button
            onClick={handleImportFolder}
            disabled={uploading || !isElectron}
            className="flex h-6 w-6 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
            title="Import folder + isinya"
          >
            {uploading ? (
              <Loader2 size={11} className="animate-spin" />
            ) : (
              <FolderPlus size={12} />
            )}
          </button>

          {/* Upload files */}
          <button
            onClick={handleUpload}
            disabled={uploading || !isElectron}
            className="flex h-6 w-6 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
            title="Upload file"
          >
            <Plus size={12} />
          </button>

          {/* Refresh */}
          <button
            onClick={loadTree}
            disabled={loading}
            className="flex h-6 w-6 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
            title="Refresh"
          >
            {loading ? (
              <Loader2 size={11} className="animate-spin" />
            ) : (
              <RotateCw size={11} />
            )}
          </button>
        </div>
      </div>

      {/* Notebook dir info */}
      {isElectron && notebookDir && (
        <div className="shrink-0 border-b border-white/5 px-4 py-1.5">
          <p
            className="truncate font-mono text-[9px] text-gray-600"
            title={notebookDir}
          >
            📁 {notebookDir}
          </p>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="absolute left-1/2 top-16 z-10 -translate-x-1/2">
          <div className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-black shadow-lg">
            <Check size={11} strokeWidth={3} />
            {toast}
          </div>
        </div>
      )}

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto py-2 [scrollbar-width:thin]">
        {!isElectron && (
          <div className="px-4 py-8 text-center">
            <AlertCircle
              size={28}
              className="mx-auto mb-2 text-amber-500"
              strokeWidth={1.4}
            />
            <p className="text-[11px] font-medium text-gray-400">
              Notebook filesystem
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-gray-500">
              Buka di Leeyah Desktop App untuk akses file di PC
            </p>
          </div>
        )}

        {isElectron && loading && (
          <div className="flex justify-center py-8">
            <Loader2 size={16} className="animate-spin text-gray-500" />
          </div>
        )}

        {isElectron && !loading && error && (
          <div className="px-4 py-6 text-center">
            <AlertCircle size={20} className="mx-auto mb-2 text-red-400" />
            <p className="text-[11px] text-red-400">{error}</p>
            <button
              onClick={loadTree}
              className="mt-2 text-[10px] text-blue-400 hover:text-blue-300"
            >
              Coba lagi
            </button>
          </div>
        )}

        {isElectron && !loading && !error && tree.length === 0 && (
          <div className="px-4 py-8 text-center">
            <Folder
              size={28}
              className="mx-auto mb-2 text-gray-600"
              strokeWidth={1.4}
            />
            <p className="text-[11px] text-gray-500">
              Notebook masih kosong
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <button
                onClick={handleImportFolder}
                disabled={uploading}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] font-medium text-gray-300 transition-colors hover:border-white/20 hover:text-white disabled:opacity-50"
              >
                <FolderPlus size={11} />
                Import Folder
              </button>
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] font-medium text-gray-300 transition-colors hover:border-white/20 hover:text-white disabled:opacity-50"
              >
                <Plus size={11} />
                Upload File
              </button>
            </div>
          </div>
        )}

        {isElectron &&
          !loading &&
          !error &&
          tree.map((node) => (
            <TreeItem
              key={node.path}
              node={node}
              depth={0}
              onOpenFile={handleFileClick}
              onFolderClick={onFolderClick}
              onDelete={handleDelete}
            />
          ))}
      </div>
    </div>
  );
}

/* ============================================================
   TREE ITEM
   ============================================================ */
function TreeItem({
  node,
  depth,
  onOpenFile,
  onFolderClick,
  onDelete,
}: {
  node: TreeNode;
  depth: number;
  onOpenFile: (node: TreeNode) => void;
  onFolderClick?: (folderPath: string) => void;
  onDelete: (node: TreeNode) => void;
}) {
  const [open, setOpen] = useState(depth < 1);

  const isFolder = node.type === "folder";
  const hasChildren = isFolder && (node.children?.length || 0) > 0;
  const Icon = isFolder
    ? open
      ? FolderOpen
      : Folder
    : getFileIcon(node.ext);

const handleClick = () => {
  if (isFolder) {
    if (hasChildren) setOpen((v) => !v);
    onFolderClick?.(node.path);   // ✅ kirim path ABSOLUTE
  } else {
    onOpenFile(node);
  }
};

  return (
    <>
      <div className="group relative flex items-center">
        <button
          onClick={handleClick}
          className="flex w-full items-center gap-1.5 py-1 pr-3 text-left transition-colors hover:bg-white/[0.04]"
          style={{ paddingLeft: 12 + depth * 14 }}
        >
          {isFolder ? (
            hasChildren ? (
              open ? (
                <ChevronDown size={11} className="shrink-0 text-gray-500" />
              ) : (
                <ChevronRight size={11} className="shrink-0 text-gray-500" />
              )
            ) : (
              <span className="w-[11px] shrink-0" />
            )
          ) : (
            <span className="w-[11px] shrink-0" />
          )}

          <Icon
            size={12}
            className={`shrink-0 transition-colors group-hover:text-white ${
              isFolder ? "text-gray-400" : "text-gray-500"
            }`}
          />

          <span
            className={`min-w-0 flex-1 truncate text-[11.5px] transition-colors group-hover:text-white ${
              isFolder ? "font-medium text-gray-200" : "text-gray-300"
            }`}
          >
            {node.name}
          </span>

          {!isFolder && node.size !== undefined && (
            <span className="shrink-0 text-[9px] tabular-nums text-gray-600">
              {formatBytes(node.size)}
            </span>
          )}

          {isFolder && hasChildren && (
            <span className="shrink-0 rounded-full bg-white/5 px-1.5 py-px text-[9px] font-medium text-gray-500">
              {node.children!.length}
            </span>
          )}
        </button>

        {/* Delete button (hover) */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(node);
          }}
          className="absolute right-2 flex h-5 w-5 items-center justify-center rounded text-gray-600 opacity-0 transition-all hover:bg-red-500/20 hover:text-red-400 group-hover:opacity-100"
          title="Hapus"
        >
          <Trash2 size={10} />
        </button>
      </div>

      {isFolder && open && hasChildren && (
        <div>
          {node.children!.map((child) => (
            <TreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              onOpenFile={onOpenFile}
              onFolderClick={onFolderClick}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </>
  );
}