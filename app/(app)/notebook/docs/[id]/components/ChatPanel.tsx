"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Loader2, Trash2, Bot, User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { DEFAULT_MODEL } from "@/lib/ai/models";
import { updateNote, getNote } from "@/lib/notebook";
import { markdownToHtml, applyPatch } from "../lib/markdownToHtml";

type Message = {
  id: string;
  role: "user" | "model";
  content: string;
  applying?: boolean;
  applied?: boolean;
  applyError?: string;
};

type Props = {
  onClose?: () => void;
  noteId: string;
  documentTitle?: string;
  getDocumentContext?: () => string;
  getDocumentHtml?: () => string;
  onDocumentUpdated?: () => void;
};

/* ============================================================
   MARKER PARSERS
   ============================================================ */

function parseEditMarker(text: string) {
  const m = text.match(/\[\[EDIT:\s*(\{[\s\S]*?\})\s*\]\]/);
  if (!m) return null;
  try {
    const parsed = JSON.parse(m[1]);
    if (typeof parsed?.content !== "string") return null;
    return {
      noteId: String(parsed.noteId ?? ""),
      content: parsed.content,
      title: parsed.title,
    };
  } catch {
    return null;
  }
}

function parsePatchMarker(text: string) {
  const m = text.match(/\[\[PATCH:\s*(\{[\s\S]*?\})\s*\]\]/);
  if (!m) return null;
  try {
    const parsed = JSON.parse(m[1]);
    if (!Array.isArray(parsed?.operations)) return null;
    const ops = parsed.operations
      .filter(
        (o: any) =>
          o && typeof o.find === "string" && typeof o.replace === "string"
      )
      .map((o: any) => ({
        find: String(o.find),
        replace: String(o.replace),
      }));
    if (ops.length === 0) return null;
    return {
      noteId: String(parsed.noteId ?? ""),
      operations: ops,
    };
  } catch {
    return null;
  }
}

function stripMarkers(text: string) {
  return text
    .replace(/\[\[EDIT:\s*\{[\s\S]*?\}\s*\]\]/g, "")
    .replace(/\[\[PATCH:\s*\{[\s\S]*?\}\s*\]\]/g, "")
    .trim();
}

/* ============================================================
   COMPONENT
   ============================================================ */

export default function ChatPanel({
  onClose,
  noteId,
  documentTitle,
  getDocumentContext,
  getDocumentHtml,
  onDocumentUpdated,
}: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const patchMsg = (id: string, patch: Partial<Message>) =>
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const docText = getDocumentContext?.()?.trim() ?? "";
    const docHtml = getDocumentHtml?.() ?? "";

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);

    const assistantId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "model", content: "" },
    ]);

    try {
      const history = next.slice(0, -1).map((m) => ({
        role: m.role,
        text: m.content,
      }));

      /* Sertakan HTML dokumen (lebih akurat untuk patch) atau teks */
      let finalUserText = text;
      if (docHtml) {
        const truncatedHtml =
          docHtml.length > 14000
            ? docHtml.slice(0, 14000) + "\n<!-- terpotong -->"
            : docHtml;
        finalUserText =
          `${text}\n\n` +
          `[HTML DOKUMEN SAAT INI]\n` +
          `Judul: ${documentTitle ?? "(tanpa judul)"}\n` +
          `------------------------------\n` +
          `${truncatedHtml}`;
      } else if (docText) {
        finalUserText =
          `${text}\n\n[ISI DOKUMEN]\n${docText.slice(0, 10000)}`;
      }

      const apiMessages = [...history, { role: "user", text: finalUserText }];

      /* ─── Context dengan instruksi PATCH vs EDIT ─── */
      const context =
        `[DOKUMEN AKTIF]\n` +
        `id: ${noteId}\n` +
        `title: "${documentTitle ?? "(tanpa judul)"}"\n\n` +
        `KAMU PUNYA 2 MARKER:\n\n` +
        `1) [[PATCH:{"noteId":"${noteId}","operations":[{"find":"<HTML lama>","replace":"<markdown baru>"}]}]]\n` +
        `   → UNTUK EDIT BAGIAN KECIL (perbaiki typo, ganti 1 rumus, ubah 1 paragraf).\n` +
        `   → "find" HARUS PERSIS disalin dari HTML DOKUMEN SAAT INI di atas.\n` +
        `     Jangan paraphrase, jangan ringkas, jangan ubah spasi.\n` +
        `   → "find" boleh potongan PENDEK yang unik (20-80 karakter).\n` +
        `     Contoh baik: "<strong>Sifat-Sifat</strong>" atau fragmen rumus.\n` +
        `   → "replace" tulis dalam markdown.\n` +
        `   → Bisa kirim beberapa operations sekaligus.\n` +
        `   → INI YANG WAJIB DIPAKAI 90% KASUS.\n\n` +
        `2) [[EDIT:{"noteId":"${noteId}","title":"<judul>","content":"<FULL markdown>"}]]\n` +
        `   → HANYA kalau user minta rewrite TOTAL / restructure besar / dokumen baru.\n` +
        `   → JANGAN pakai untuk edit 1-2 bagian.\n\n` +
        `ATURAN:\n` +
        `- User bilang "perbaiki", "ganti", "ubah", "tambahkan di..." → PATCH.\n` +
        `- User bilang "tulis ulang semua", "restructure" → EDIT.\n` +
        `- JANGAN regenerate seluruh konten kalau cuma minta edit 1 bagian.\n` +
        `- Untuk math, salin persis attribute data-latex dari HTML.`;

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          context,
          mode: null,
          model: DEFAULT_MODEL,
        }),
      });

      if (!res.ok || !res.body) {
        const errText = await res.text().catch(() => "");
        patchMsg(assistantId, {
          content: `Error ${res.status}: ${
            errText.slice(0, 200) || "Gagal menghubungi AI"
          }`,
        });
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";
      let lastFlush = 0;

      const flush = () => {
        const now = Date.now();
        if (now - lastFlush < 50) return;
        lastFlush = now;
        const snapshot = accumulated;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: snapshot } : m
          )
        );
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr || jsonStr === "[DONE]") continue;

          try {
            const parsed = JSON.parse(jsonStr);
            const parts = parsed?.candidates?.[0]?.content?.parts;
            let chunk = "";
            if (Array.isArray(parts)) {
              for (const p of parts) {
                if (typeof p?.text === "string") chunk += p.text;
              }
            }
            if (chunk) {
              accumulated += chunk;
              flush();
            }
          } catch {
            /* chunk JSON belum lengkap */
          }
        }
      }

      /* ─── Cek marker: PATCH dulu, fallback EDIT ─── */
      const patchData = parsePatchMarker(accumulated);
      const editData = parseEditMarker(accumulated);
      const cleanText =
        stripMarkers(accumulated) ||
        (patchData || editData
          ? "Oke, aku terapkan perubahannya."
          : accumulated.trim());

      if (patchData) {
        patchMsg(assistantId, { content: cleanText, applying: true });
        try {
          /* Ambil HTML terbaru dari DB supaya patch akurat */
          const fresh = await getNote(noteId);
          const oldHtml = fresh?.content ?? "";

          const { html, applied, missed, misses } = applyPatch(
            oldHtml,
            patchData.operations
          );

          if (applied === 0) {
            const detail = misses
              .slice(0, 2)
              .map((m) => `  • "${m}"`)
              .join("\n");
            throw new Error(
              `Patch tidak cocok dengan isi dokumen. AI mencari:\n${detail}\n\n` +
                `Coba minta ulang: "cari ulang bagian yang benar lalu patch".`
            );
          }

          await updateNote(noteId, { content: html });
          patchMsg(assistantId, {
            content:
              cleanText +
              `\n\n_${applied} perubahan diterapkan${
                missed > 0 ? `, ${missed} dilewati (tidak cocok)` : ""
              }._`,
            applying: false,
            applied: true,
          });
          onDocumentUpdated?.();
        } catch (err) {
          console.error("[ChatPanel] patch error:", err);
          patchMsg(assistantId, {
            content: cleanText,
            applying: false,
            applyError:
              (err as Error)?.message ?? "Gagal menerapkan patch",
          });
        }
      } else if (editData) {
        patchMsg(assistantId, { content: cleanText, applying: true });
        try {
          const html = markdownToHtml(editData.content);
          await updateNote(noteId, { content: html });
          patchMsg(assistantId, {
            content: cleanText,
            applying: false,
            applied: true,
          });
          onDocumentUpdated?.();
        } catch (err) {
          console.error("[ChatPanel] apply edit error:", err);
          patchMsg(assistantId, {
            content: cleanText,
            applying: false,
            applyError:
              (err as Error)?.message ?? "Gagal menerapkan perubahan",
          });
        }
      } else {
        patchMsg(assistantId, {
          content:
            cleanText ||
            "Maaf, aku belum bisa jawab sekarang. Coba lagi ya.",
        });
      }
    } catch (err) {
      console.error("[ChatPanel] error:", err);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId && m.content === ""
            ? { ...m, content: "Koneksi gagal. Coba lagi." }
            : m
        )
      );
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const clearChat = () => {
    if (messages.length === 0) return;
    if (!confirm("Hapus semua riwayat chat?")) return;
    setMessages([]);
  };

  return (
    <aside className="chat-panel">
      <div className="chat-panel__header">
        <div className="chat-panel__title">
          <Bot size={16} />
          <span>Asisten AI</span>
        </div>
        <div className="chat-panel__actions">
          <button
            onClick={clearChat}
            className="chat-panel__icon-btn"
            title="Bersihkan riwayat"
            disabled={messages.length === 0}
          >
            <Trash2 size={14} />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="chat-panel__icon-btn"
              title="Tutup panel"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="chat-panel__messages">
        {messages.length === 0 && (
          <div className="chat-panel__empty">
            <Bot size={32} className="text-gray-300" />
            <p className="font-medium text-gray-700">
              {documentTitle
                ? `Konteks: "${documentTitle}"`
                : "Tanya apa saja tentang dokumen ini"}
            </p>
            <span className="text-xs text-gray-400">
              AI edit bagian spesifik, tidak regenerate full
            </span>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`chat-panel__msg chat-panel__msg--${
              m.role === "user" ? "user" : "assistant"
            }`}
          >
            <div className="chat-panel__avatar">
              {m.role === "user" ? <User size={14} /> : <Bot size={14} />}
            </div>
            <div className="chat-panel__bubble">
              {m.role === "model" ? (
                <div className="chat-panel__markdown">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {m.content}
                  </ReactMarkdown>
                </div>
              ) : (
                m.content
              )}

              {m.applying && (
                <div className="chat-panel__status">
                  <Loader2 size={12} className="animate-spin" />
                  <span>Menerapkan ke dokumen…</span>
                </div>
              )}
              {m.applied && (
                <div className="chat-panel__status chat-panel__status--ok">
                  ✓ Diterapkan ke dokumen
                </div>
              )}
              {m.applyError && (
                <div className="chat-panel__status chat-panel__status--err">
                  ✕ {m.applyError}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && messages[messages.length - 1]?.content === "" && (
          <div className="chat-panel__msg chat-panel__msg--assistant">
            <div className="chat-panel__avatar">
              <Bot size={14} />
            </div>
            <div className="chat-panel__bubble chat-panel__bubble--loading">
              <Loader2 size={14} className="animate-spin" />
              <span>Sedang menulis…</span>
            </div>
          </div>
        )}
      </div>

      <div className="chat-panel__input-wrap">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Tanya apa saja… (Enter untuk kirim)"
          rows={1}
          disabled={loading}
          className="chat-panel__input"
        />

        <button
          onClick={send}
          disabled={!input.trim() || loading}
          className="chat-panel__send"
          title="Kirim (Enter)"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Send size={16} />
          )}
        </button>
      </div>
    </aside>
  );
}