"use client";

import type { Editor } from "@tiptap/react";
import { useRef, useState, useEffect } from "react";
import {
  ArrowLeft,
  Save,
  Eye,
  Pencil,
  Download,
  Copy,
  Sparkles,
  Loader2,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Image as ImageIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  FileText,
  FileType,
} from "lucide-react";

type Props = {
  editor: Editor;
  editable: boolean;
  saving: boolean;
  dirty: boolean;
  onBack: () => void;
  onToggleMode: () => void;
  onSave: () => void;
  onExport: (type: "docx" | "pdf") => void;
  onCopy: () => void;
  onAI: () => void;
  drawMode: boolean;
  onToggleDraw: () => void;
  chatOpen?: boolean;
};

export default function DocsToolbar({
  editor,
  editable,
  saving,
  dirty,
  onBack,
  onToggleMode,
  onSave,
  onExport,
  onCopy,
  onAI,
  drawMode,
  onToggleDraw,
  chatOpen = false,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const exportBtnRef = useRef<HTMLButtonElement>(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });

  // Menutup dropdown jika user klik di luar area menu
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Hitung posisi tombol sebelum membuka menu
  const handleToggleExport = () => {
    if (!showExportMenu && exportBtnRef.current) {
      const rect = exportBtnRef.current.getBoundingClientRect();
      setMenuPos({
        top: rect.top - 40, // Disesuaikan agar sejajar
        left: rect.right + 12, // Jarak dari tombol
      });
    }
    setShowExportMenu((v) => !v);
  };

  const insertImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      editor.chain().focus().setImage({ src }).run();
    };
    reader.readAsDataURL(file);
  };

  const btn =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-40 transition-colors";
  const btnActive = "bg-gray-200 text-gray-900";

  return (
    <aside 
      // 👇 [scrollbar-width:none] & [&::-webkit-scrollbar]:hidden untuk menghilangkan scrollbar
      className="flex h-full w-14 shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-gray-200 bg-white py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      onScroll={() => {
        if (showExportMenu) setShowExportMenu(false);
      }}
    >
      <button className={btn} onClick={onBack} title="Kembali">
        <ArrowLeft size={18} />
      </button>

      <div className="my-1 h-px w-6 shrink-0 bg-gray-200" />

      <button
        className={`${btn} ${!editable ? btnActive : ""}`}
        onClick={onToggleMode}
        title={editable ? "Mode lihat" : "Mode edit"}
      >
        {editable ? <Eye size={18} /> : <Pencil size={18} />}
      </button>

      <button
        className={btn}
        onClick={onSave}
        disabled={saving || !editable}
        title="Simpan (Ctrl+S)"
      >
        {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
      </button>

      <div className="my-1 h-px w-6 shrink-0 bg-gray-200" />

      {/* Format dasar */}
      <button
        className={`${btn} ${editor.isActive("bold") ? btnActive : ""}`}
        onClick={() => editor.chain().focus().toggleBold().run()}
        disabled={!editable || drawMode}
        title="Bold"
      >
        <Bold size={16} />
      </button>
      <button
        className={`${btn} ${editor.isActive("italic") ? btnActive : ""}`}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        disabled={!editable || drawMode}
        title="Italic"
      >
        <Italic size={16} />
      </button>
      <button
        className={`${btn} ${editor.isActive("underline") ? btnActive : ""}`}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        disabled={!editable || drawMode}
        title="Underline"
      >
        <Underline size={16} />
      </button>

      <div className="my-1 h-px w-6 shrink-0 bg-gray-200" />

      <button
        className={`${btn} ${editor.isActive("bulletList") ? btnActive : ""}`}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        disabled={!editable || drawMode}
        title="Bullet list"
      >
        <List size={16} />
      </button>
      <button
        className={`${btn} ${editor.isActive("orderedList") ? btnActive : ""}`}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        disabled={!editable || drawMode}
        title="Numbered list"
      >
        <ListOrdered size={16} />
      </button>

      <div className="my-1 h-px w-6 shrink-0 bg-gray-200" />

      {/* Insert image */}
      <button
        className={btn}
        onClick={() => fileRef.current?.click()}
        disabled={!editable || drawMode}
        title="Sisipkan gambar"
      >
        <ImageIcon size={16} />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) insertImage(f);
          e.target.value = "";
        }}
      />

      <button
        className={btn}
        onClick={() => editor.chain().updateAttributes("image", { align: "left" }).run()}
        disabled={!editable || drawMode}
        title="Gambar rata kiri"
      >
        <AlignLeft size={16} />
      </button>
      <button
        className={btn}
        onClick={() => editor.chain().updateAttributes("image", { align: "center" }).run()}
        disabled={!editable || drawMode}
        title="Gambar rata tengah"
      >
        <AlignCenter size={16} />
      </button>
      <button
        className={btn}
        onClick={() => editor.chain().updateAttributes("image", { align: "right" }).run()}
        disabled={!editable || drawMode}
        title="Gambar rata kanan"
      >
        <AlignRight size={16} />
      </button>

      <div className="my-1 h-px w-6 shrink-0 bg-gray-200" />

      {/* Toggle mode gambar */}
      <button
        className={`${btn} ${drawMode ? btnActive : ""}`}
        onClick={onToggleDraw}
        title={drawMode ? "Keluar mode gambar" : "Mode gambar"}
      >
        <Pencil size={16} />
      </button>

      {/* Aksi dokumen di bawah */}
      <div className="mt-auto flex flex-col items-center gap-1 pt-2">
        <button className={btn} onClick={onCopy} title="Copy teks">
          <Copy size={16} />
        </button>

        {/* DROPDOWN EXPORT */}
        <div ref={exportMenuRef}>
          <button
            ref={exportBtnRef}
            className={`${btn} ${showExportMenu ? btnActive : ""}`}
            onClick={handleToggleExport}
            title="Export Dokumen"
          >
            <Download size={16} />
          </button>

          {showExportMenu && (
            <div 
              style={{ top: menuPos.top, left: menuPos.left }}
              // z-[99999] memastikan menu berada di atas segalanya
              className="fixed z-[99999] flex w-40 flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl animate-in fade-in zoom-in-95 duration-100"
            >
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onExport("docx");
                  setShowExportMenu(false);
                }}
                className="flex items-center gap-2 px-3 py-2.5 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <FileType size={14} className="text-blue-600" />
                Simpan DOCX
              </button>
              <div className="h-px w-full bg-gray-100" />
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onExport("pdf");
                  setShowExportMenu(false);
                }}
                className="flex items-center gap-2 px-3 py-2.5 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <FileText size={14} className="text-red-500" />
                Simpan PDF
              </button>
            </div>
          )}
        </div>

        <button
          className={`${btn} ${chatOpen ? btnActive : ""}`}
          onClick={onAI}
          title={chatOpen ? "Tutup chat AI" : "Buka chat AI"}
        >
          <Sparkles size={16} />
        </button>
        {dirty && (
          <span
            className="mt-1 h-2 w-2 rounded-full bg-amber-400"
            title="Ada perubahan belum disimpan"
          />
        )}
      </div>
    </aside>
  );
}