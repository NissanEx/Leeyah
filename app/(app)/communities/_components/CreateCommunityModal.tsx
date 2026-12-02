"use client";

import { useRef, useState } from "react";
import {
  Loader2,
  AlertCircle,
  X,
  Image as ImageIcon,
  Trash2,
  ChevronDown,
  Check,
} from "lucide-react";
import {
  createCommunity,
  uploadCoverImage,
  type CommunityCategory,
  type CommunityVisibility,
} from "@/lib/supabase/communities";

const DEFAULT_COVER = "/images/community-cover-default.jpg";

/* ============================================================
   CATEGORIES
   ============================================================ */
const CATEGORIES: { value: CommunityCategory; label: string; desc: string }[] = [
  { value: "general", label: "General", desc: "Diskusi umum" },
  { value: "design", label: "Design", desc: "UI, UX, visual" },
  { value: "development", label: "Development", desc: "Coding & engineering" },
  { value: "research", label: "Research", desc: "Riset & analisis" },
  { value: "startup", label: "Startup", desc: "Bisnis & founder" },
  { value: "marketing", label: "Marketing", desc: "Growth & branding" },
  { value: "education", label: "Education", desc: "Belajar & mengajar" },
  { value: "gaming", label: "Gaming", desc: "Game & esport" },
  { value: "art", label: "Art", desc: "Ilustrasi & seni" },
  { value: "music", label: "Music", desc: "Musik & audio" },
];

/* ============================================================
   COMPONENT
   ============================================================ */
export default function CreateCommunityModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (communityId: string) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [category, setCategory] = useState<CommunityCategory>("general");
  const [visibility, setVisibility] =
    useState<CommunityVisibility>("public");

  const [categoryOpen, setCategoryOpen] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedCategory = CATEGORIES.find((c) => c.value === category);

  /* ============================================================
     HANDLERS
     ============================================================ */
  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const url = await uploadCoverImage(file);
      setCoverUrl(url);
    } catch (err: any) {
      setError(err?.message || "Gagal upload gambar");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Nama komunitas wajib diisi");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const c = await createCommunity({
        name: name.trim(),
        description: description.trim() || undefined,
        coverUrl: coverUrl || undefined,
        category,
        visibility,
      });
      onCreated(c.id);
    } catch (err: any) {
      setError(err?.message || "Gagal membuat komunitas");
      setSaving(false);
    }
  };

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="grid max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-[#0f0f0f] shadow-2xl md:grid-cols-[280px_1fr]"
      >
        {/* ============================================================
            LEFT — Blue info panel
            ============================================================ */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-500 to-blue-700 p-7 md:flex">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-white/5" />

          <div className="relative">
            <h2 className="text-[16px] font-bold leading-snug text-white">
              Build your community with Leeyah.
            </h2>
            <p className="mt-3 text-[12px] leading-[1.65] text-blue-50/90">
              Create a space for your team, audience, or collaborators to
              connect, share ideas, and grow together.
            </p>

            <p className="mt-5 text-[11.5px] font-semibold text-white">
              What you can do:
            </p>
            <ul className="mt-2 space-y-1.5 text-[12px] text-blue-50/90">
              <li className="flex gap-2">
                <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-white/70" />
                Share posts & announcements
              </li>
              <li className="flex gap-2">
                <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-white/70" />
                Schedule meetings & events
              </li>
              <li className="flex gap-2">
                <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-white/70" />
                Manage members & roles
              </li>
              <li className="flex gap-2">
                <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-white/70" />
                Sync with your calendar
              </li>
            </ul>
          </div>

          <div className="relative mt-6">
            <p className="text-[11px] text-blue-50/70">
              You can edit everything later.
            </p>
            <p className="mt-1 text-[11px] font-medium text-white">
              Let's get started →
            </p>
          </div>
        </aside>

        {/* ============================================================
            RIGHT — Form
            ============================================================ */}
        <div className="flex max-h-[90vh] flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
            <div>
              <h3 className="text-[15px] font-semibold text-white">
                Create Community
              </h3>
              <p className="mt-0.5 text-[11px] text-gray-500">
                Isi detail komunitas kamu
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>

          {/* Form body */}
          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5 [scrollbar-width:thin]">
              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
                  <AlertCircle size={12} />
                  {error}
                </div>
              )}

              {/* Name */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-gray-400">
                  Community Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Design Community"
                  autoFocus
                  className="w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[13px] text-white placeholder-gray-600 outline-none transition-colors focus:border-white/30"
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-gray-400">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Ceritakan tentang komunitas kamu..."
                  className="w-full resize-none rounded-md border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[12.5px] leading-[1.6] text-white placeholder-gray-600 outline-none transition-colors focus:border-white/30"
                />
              </div>

              {/* Cover Upload */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-gray-400">
                  Cover Image
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative h-[70px] w-[110px] shrink-0 overflow-hidden rounded-md border border-white/10 bg-white/[0.02]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverUrl || DEFAULT_COVER}
                      alt="cover"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.opacity = "0.3";
                      }}
                    />
                    {!coverUrl && (
                      <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1.5 py-0.5 text-[8.5px] text-gray-300">
                        Default
                      </span>
                    )}
                    {uploading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                        <Loader2 size={14} className="animate-spin text-white" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      title="Upload gambar"
                      className="flex h-9 w-9 items-center justify-center rounded-md border border-white/20 text-white transition-colors hover:border-white/50 hover:bg-white/[0.04] disabled:opacity-50"
                    >
                      {uploading ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <ImageIcon size={13} />
                      )}
                    </button>
                    {coverUrl && (
                      <button
                        type="button"
                        onClick={() => setCoverUrl("")}
                        title="Hapus gambar"
                        className="flex h-9 w-9 items-center justify-center rounded-md border border-white/20 text-white transition-colors hover:border-white/50 hover:bg-white/[0.04]"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* ============================================================
                  Category — custom dropdown
                  ============================================================ */}
              <div className="relative">
                <label className="mb-1 block text-[11px] font-medium text-gray-400">
                  Category
                </label>

                <button
                  type="button"
                  onClick={() => setCategoryOpen((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left text-[12.5px] text-white transition-colors hover:border-white/20 focus:border-white/30 focus:outline-none"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {selectedCategory?.label ?? "Select"}
                    </p>
                    {selectedCategory?.desc && (
                      <p className="mt-0.5 truncate text-[10.5px] text-gray-500">
                        {selectedCategory.desc}
                      </p>
                    )}
                  </div>
                  <ChevronDown
                    size={14}
                    className={`shrink-0 text-gray-500 transition-transform ${
                      categoryOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {categoryOpen && (
                  <>
                    {/* Backdrop */}
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setCategoryOpen(false)}
                    />

                    {/* Dropdown list */}
                    <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-md border border-white/10 bg-[#0f0f0f] py-1 shadow-2xl [scrollbar-width:thin]">
                      {CATEGORIES.map((c) => {
                        const active = c.value === category;
                        return (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => {
                              setCategory(c.value);
                              setCategoryOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors ${
                              active
                                ? "bg-white/[0.06]"
                                : "hover:bg-white/[0.04]"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p
                                className={`truncate text-[12.5px] font-medium ${
                                  active ? "text-white" : "text-gray-200"
                                }`}
                              >
                                {c.label}
                              </p>
                              <p className="mt-0.5 truncate text-[10.5px] text-gray-500">
                                {c.desc}
                              </p>
                            </div>
                            {active && (
                              <Check
                                size={13}
                                className="shrink-0 text-emerald-400"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* ============================================================
                  Visibility
                  ============================================================ */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-gray-400">
                  Visibility
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibility("public")}
                    className={`rounded-md border px-3 py-2.5 text-left transition-colors ${
                      visibility === "public"
                        ? "border-white/40 bg-white/[0.06]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/20"
                    }`}
                  >
                    <p className="text-[12px] font-medium text-white">
                      Public
                    </p>
                    <p className="mt-0.5 text-[10px] text-gray-500">
                      Siapa saja bisa lihat & join
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility("private")}
                    className={`rounded-md border px-3 py-2.5 text-left transition-colors ${
                      visibility === "private"
                        ? "border-white/40 bg-white/[0.06]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/20"
                    }`}
                  >
                    <p className="text-[12px] font-medium text-white">
                      Private
                    </p>
                    <p className="mt-0.5 text-[10px] text-gray-500">
                      Hanya lewat invite
                    </p>
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-white/5 px-6 py-4">
              <button
                type="submit"
                disabled={saving || uploading || !name.trim()}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-rose-500 text-[12.5px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-rose-600 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Submit"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}