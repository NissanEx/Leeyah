"use client";

import { memo, useRef, useState } from "react";
import { Paperclip, Send, FileText, X } from "lucide-react";
import type { SearchScope, Attachment } from "../_lib";

type Props = {
  scope: SearchScope;
  onScopeChange: (s: SearchScope) => void;
  onSubmit: (text: string, attachments?: Attachment[]) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  disabled?: boolean;
};

export const Composer = memo(function Composer({
  onSubmit,
  inputRef,
  disabled = false,
}: Props) {
  const [localValue, setLocalValue] = useState("");
  const [pendingAttachments, setPendingAttachments] = useState<Attachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (disabled) return;
    const q = localValue.trim();
    if (!q && pendingAttachments.length === 0) return;

    const text = q || "Analisis gambar ini";
    const attach = pendingAttachments;

    setLocalValue("");
    setPendingAttachments([]);
    onSubmit(text, attach);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";

    const IMAGE_MAX = 5 * 1024 * 1024;
    const DOC_MAX = 10 * 1024 * 1024;

    const newAttachments: Attachment[] = [];

    for (const file of files) {
      const name = file.name.toLowerCase();
      const isImage = file.type.startsWith("image/");

      const isDoc =
        file.type === "application/pdf" ||
        file.type.includes("word") ||
        file.type.includes("spreadsheet") ||
        file.type.includes("excel") ||
        name.endsWith(".pdf") ||
        name.endsWith(".doc") ||
        name.endsWith(".docx") ||
        name.endsWith(".xls") ||
        name.endsWith(".xlsx") ||
        name.endsWith(".csv") ||
        name.endsWith(".txt") ||
        name.endsWith(".md") ||
        name.endsWith(".json") ||
        name.endsWith(".log");

      if (isImage) {
        if (file.size > IMAGE_MAX) {
          alert(`Gambar "${file.name}" terlalu besar. Max 5MB.`);
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        newAttachments.push({
          id: Math.random().toString(36).slice(2, 10),
          kind: "image",
          name: file.name,
          mimeType: file.type,
          data: dataUrl,
          size: file.size,
        });
        continue;
      }

      if (isDoc) {
        if (file.size > DOC_MAX) {
          alert(`Dokumen "${file.name}" terlalu besar. Max 10MB.`);
          continue;
        }
        const tempId = Math.random().toString(36).slice(2, 10);
        try {
          const fd = new FormData();
          fd.append("file", file);
          const res = await fetch("/api/extract-file", { method: "POST", body: fd });
          if (!res.ok) continue;
          const data = await res.json();
          newAttachments.push({
            id: tempId,
            kind: "document",
            name: file.name,
            mimeType: file.type || "application/octet-stream",
            data: "",
            size: file.size,
            extractedText: data.text || "",
            extractedTruncated: data.truncated || false,
          });
        } catch (err) {}
        continue;
      }
    }

    if (newAttachments.length > 0) {
      setPendingAttachments((prev) => [...prev, ...newAttachments].slice(0, 4));
    }
  };

  const removeAttachment = (id: string) => {
    setPendingAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="shrink-0 bg-transparent px-4 pb-6 pt-2 sm:px-6">
      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[800px]">
        
        {/* INPUT CONTAINER - Menyesuaikan desain kotak gelap transparan */}
        <div className="relative flex flex-col rounded-[24px] border border-white/10 bg-[#181A1C]/60 shadow-2xl backdrop-blur-xl transition-all focus-within:border-white/30 focus-within:bg-[#181A1C]/80">
          
          {/* PREVIEW ATTACHMENTS */}
          {pendingAttachments.length > 0 && (
            <div className="flex flex-wrap gap-2 px-5 pt-4">
              {pendingAttachments.map((att) =>
                att.kind === "image" ? (
                  <div key={att.id} className="group relative overflow-hidden rounded-lg border border-white/10 bg-black/50">
                    <img src={att.data} alt={att.name} className="h-16 w-16 object-cover opacity-90" />
                    <button type="button" onClick={() => removeAttachment(att.id)} className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition-opacity hover:bg-red-500 group-hover:opacity-100">
                      <X size={10} />
                    </button>
                  </div>
                ) : (
                  <div key={att.id} className="group relative flex h-16 items-center gap-2 rounded-lg border border-white/10 bg-black/40 px-3">
                    <FileText size={16} className="shrink-0 text-gray-300" />
                    <div className="max-w-[140px] min-w-0">
                      <p className="truncate text-[10px] font-medium text-white">{att.name}</p>
                      <p className="text-[9px] text-gray-400">{(att.size / 1024).toFixed(0)} KB</p>
                    </div>
                    <button type="button" onClick={() => removeAttachment(att.id)} className="ml-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition-opacity hover:bg-red-500 group-hover:opacity-100">
                      <X size={10} />
                    </button>
                  </div>
                )
              )}
            </div>
          )}

          {/* TEXT INPUT */}
          <div className="flex-1 px-5 pt-4">
            <input
              ref={inputRef}
              type="text"
              value={localValue}
              onChange={(e) => setLocalValue(e.target.value)}
              disabled={disabled}
              placeholder="Tanya apa saja — cari jurnal, atau minta buatkan website..."
              className="w-full bg-transparent text-[15px] text-white placeholder-gray-500 outline-none disabled:opacity-50"
            />
          </div>

          {/* TOOLBAR: Hanya Attach kiri & Send kanan */}
          <div className="flex items-center justify-between px-4 pb-4 pt-4">
            <div className="flex items-center">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.json,.log"
                multiple
                onChange={handleFileSelect}
                disabled={disabled}
                className="hidden"
              />
              <button
                type="button"
                aria-label="Attach file"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                <Paperclip size={20} strokeWidth={2} />
              </button>
            </div>

            <div className="flex items-center">
              <button
                type="submit"
                disabled={disabled || (!localValue.trim() && pendingAttachments.length === 0)}
                aria-label="Send"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-transparent text-gray-400 transition-all hover:bg-white/10 hover:text-white disabled:opacity-30"
              >
                <Send size={20} strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
        
        {/* Footer text dihilangkan atau dibuat sangat samar agar fokus ke background */}
      </form>
    </div>
  );
});