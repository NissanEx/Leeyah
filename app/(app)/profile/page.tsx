"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Trash2,
  UploadCloud,
  Save,
  Eye,
  Mail,
  MapPin,
  Check,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/hooks/useUser";

const AVATAR_BUCKET = "avatars";
const COVER_BUCKET = "covers";

export default function ProfilePage() {
  const router = useRouter();
  const supabase = createClient();
  const { user, initials, profile, profileLoading, refreshProfile } = useUser();

  const photoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<"avatar" | "cover" | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    display_name: "",
    phone: "",
    mobile: "",
    gender: "" as "" | "male" | "female" | "other",
    birth_date: "",
    location: "",
    bio: "",
  });

  /* Sync form saat profile loaded / berubah */
  useEffect(() => {
    if (!profile) return;
    setForm({
      full_name: profile.full_name || "",
      display_name: profile.display_name || "",
      phone: profile.phone || "",
      mobile: profile.mobile || "",
      gender: (profile.gender as any) || "",
      birth_date: profile.birth_date || "",
      location: profile.location || "",
      bio: profile.bio || "",
    });
  }, [profile]);

  /* ============================================================
     UPLOAD / HAPUS GAMBAR
     ============================================================ */
  const handleImageChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "avatar" | "cover"
  ) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    if (file.size > 10 * 1024 * 1024) {
      alert("Ukuran file maksimal 10MB");
      return;
    }

    setUploading(kind);
    try {
      const bucket = kind === "avatar" ? AVATAR_BUCKET : COVER_BUCKET;
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user.id}/${kind}-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from(bucket)
        .upload(path, file, { upsert: true, cacheControl: "3600" });
      if (upErr) throw upErr;

      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      const field = kind === "avatar" ? "avatar_url" : "cover_url";

      const { error: dbErr } = await supabase
        .from("profiles")
        .upsert(
          { id: user.id, [field]: data.publicUrl, updated_at: new Date().toISOString() },
          { onConflict: "id" }
        );
      if (dbErr) throw dbErr;

      await refreshProfile();
    } catch (err) {
      alert("Gagal upload: " + (err instanceof Error ? err.message : ""));
    } finally {
      setUploading(null);
      e.target.value = "";
    }
  };

  const handleImageRemove = async (kind: "avatar" | "cover") => {
    if (!user?.id) return;
    if (!confirm(`Hapus ${kind === "avatar" ? "foto" : "cover"}?`)) return;

    try {
      const bucket = kind === "avatar" ? AVATAR_BUCKET : COVER_BUCKET;
      const field = kind === "avatar" ? "avatar_url" : "cover_url";

      // Hapus file di storage
      const { data: list } = await supabase.storage.from(bucket).list(user.id);
      if (list && list.length > 0) {
        const prefix = kind === "avatar" ? "avatar-" : "cover-";
        const targets = list
          .filter((f) => f.name.startsWith(prefix))
          .map((f) => `${user.id}/${f.name}`);
        if (targets.length) {
          await supabase.storage.from(bucket).remove(targets);
        }
      }

      // Null-kan di DB
      const { error } = await supabase
        .from("profiles")
        .upsert(
          { id: user.id, [field]: null, updated_at: new Date().toISOString() },
          { onConflict: "id" }
        );
      if (error) throw error;

      await refreshProfile();
    } catch (err) {
      alert("Gagal hapus: " + (err instanceof Error ? err.message : ""));
    }
  };

  /* ============================================================
     SAVE TEXT FIELDS
     ============================================================ */
  const handleSave = async () => {
    if (!user?.id) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          full_name: form.full_name || null,
          display_name: form.display_name || null,
          phone: form.phone || null,
          mobile: form.mobile || null,
          gender: form.gender || null,
          birth_date: form.birth_date || null,
          location: form.location || null,
          bio: form.bio || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (error) throw error;

      await refreshProfile();
      window.dispatchEvent(new CustomEvent("profile-updated"));

      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      alert("Gagal simpan: " + (err instanceof Error ? err.message : ""));
    } finally {
      setSaving(false);
    }
  };

  const updateField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <div className="min-h-screen pb-24 text-gray-100 md:pb-8">
      <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-6">
        
        {/* Header */}
        <div className="mb-5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-gray-300 backdrop-blur-md transition-colors hover:bg-white/10 hover:text-white md:hidden"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
              Profil Saya
            </h1>
            <p className="mt-0.5 text-xs text-gray-400 sm:text-sm">
              Kelola informasi profil dan preferensi akunmu
            </p>
          </div>
        </div>

        {/* ============================================================
            FOTO PROFIL
            ============================================================ */}
        <section className="rounded-xl border border-white/20 bg-black/30 p-4 shadow-lg backdrop-blur-md sm:p-6">
          <h2 className="mb-4 text-sm font-bold text-white sm:text-base">
            Foto Profil
          </h2>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
            <div className="relative shrink-0">
              <div className="relative h-24 w-24 overflow-hidden rounded-full bg-gradient-to-br from-gray-800 to-gray-600 ring-4 ring-white/10 shadow-lg sm:h-28 sm:w-28">
                {profile?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatar_url}
                    alt="Avatar"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-white sm:text-3xl">
                    {initials}
                  </div>
                )}
                {uploading === "avatar" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <Loader2 size={20} className="animate-spin text-white" />
                  </div>
                )}
              </div>

              {profile?.avatar_url && (
                <button
                  type="button"
                  onClick={() => handleImageRemove("avatar")}
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1C1F26] bg-red-500 text-white shadow-md transition-transform hover:scale-110 active:scale-95"
                  title="Hapus foto"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="mb-3 text-xs leading-relaxed text-gray-300 sm:text-sm">
                Ukuran file maksimal <strong className="text-white">10MB</strong> dan minimal{" "}
                <strong className="text-white">400×400px</strong>. Gambar ini akan ditampilkan di
                direktori anggota dan halaman profilmu.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageChange(e, "avatar")}
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={uploading === "avatar"}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-gray-900 shadow-sm transition-colors hover:bg-gray-200 active:scale-95 disabled:opacity-50"
                >
                  {uploading === "avatar" ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <UploadCloud size={13} />
                  )}
                  Upload Foto
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            COVER PROFIL
            ============================================================ */}
        <section className="mt-4 rounded-xl border border-white/20 bg-black/30 p-4 shadow-lg backdrop-blur-md sm:mt-5 sm:p-6">
          <h2 className="mb-4 text-sm font-bold text-white sm:text-base">
            Cover Profil
          </h2>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
            <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl border-2 border-dashed border-white/20 bg-black/40 sm:h-28 sm:w-44">
              {profile?.cover_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.cover_url}
                  alt="Cover"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-gray-400">
                  <Camera size={20} />
                  <span className="text-[10px] font-medium">
                    Belum ada cover
                  </span>
                </div>
              )}
              {uploading === "cover" && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  <Loader2 size={20} className="animate-spin text-white" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="mb-3 text-xs leading-relaxed text-gray-300 sm:text-sm">
                Ukuran file maksimal <strong className="text-white">10MB</strong> dan minimal{" "}
                <strong className="text-white">1200×300px</strong>. Gambar ini akan ditampilkan sebagai
                banner header di halaman profilmu.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageChange(e, "cover")}
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={uploading === "cover"}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-gray-900 shadow-sm transition-colors hover:bg-gray-200 active:scale-95 disabled:opacity-50"
                >
                  {uploading === "cover" ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <UploadCloud size={13} />
                  )}
                  Upload Cover
                </button>
                {profile?.cover_url && (
                  <button
                    type="button"
                    onClick={() => handleImageRemove("cover")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-medium text-gray-300 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <Trash2 size={13} />
                    Hapus
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Action Buttons */}
        <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-5">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-gray-900 shadow-sm transition-colors hover:bg-gray-200 disabled:opacity-50 sm:text-sm"
          >
            {saving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : saved ? (
              <Check size={14} />
            ) : (
              <Save size={14} />
            )}
            {saving ? "Menyimpan..." : saved ? "Tersimpan" : "Simpan Perubahan"}
          </button>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-gray-300 shadow-sm transition-colors hover:bg-white/10 hover:text-white sm:text-sm"
          >
            <Eye size={14} />
            Lihat Dashboard
          </button>
        </div>

        {/* ============================================================
            DETAIL PRIBADI
            ============================================================ */}
        <section className="mt-6 rounded-xl border border-white/20 bg-black/30 p-4 shadow-lg backdrop-blur-md sm:mt-8 sm:p-6">
          <h2 className="mb-5 text-sm font-bold text-white sm:text-base">
            Detail Pribadi
          </h2>

          {profileLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 size={20} className="animate-spin text-gray-400" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              <Field
                label="Nama Lengkap"
                required
                value={form.full_name}
                onChange={(v) => updateField("full_name", v)}
                placeholder="James Griffin"
              />
              <Field
                label="Nama Panggilan"
                value={form.display_name}
                onChange={(v) => updateField("display_name", v)}
                placeholder="Talia"
              />
              <Field
                label="Nomor Telepon"
                type="tel"
                value={form.phone}
                onChange={(v) => updateField("phone", v)}
                placeholder="(099) 412 314 1"
              />
              <Field
                label="Nomor HP"
                type="tel"
                value={form.mobile}
                onChange={(v) => updateField("mobile", v)}
                placeholder="(099) 412 314 1"
              />
              <Field
                label="Jenis Kelamin"
                type="select"
                value={form.gender}
                onChange={(v) => updateField("gender", v)}
                options={[
                  { value: "", label: "Pilih" },
                  { value: "male", label: "Laki-laki" },
                  { value: "female", label: "Perempuan" },
                  { value: "other", label: "Lainnya" },
                ]}
              />
              <Field
                label="Tanggal Lahir"
                type="date"
                value={form.birth_date}
                onChange={(v) => updateField("birth_date", v)}
              />
              <Field
                label="Email"
                type="email"
                icon={<Mail size={14} />}
                value={user?.email || ""}
                onChange={() => {}}
                disabled
              />
              <Field
                label="Lokasi"
                icon={<MapPin size={14} />}
                value={form.location}
                onChange={(v) => updateField("location", v)}
                placeholder="Jakarta, Indonesia"
              />
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-gray-300">
                  Bio
                </label>
                <textarea
                  value={form.bio}
                  onChange={(e) => updateField("bio", e.target.value)}
                  rows={3}
                  placeholder="Ceritakan sedikit tentang dirimu..."
                  className="w-full resize-none rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-xs text-white outline-none transition-colors placeholder-gray-500 focus:border-white/40 focus:ring-1 focus:ring-white/20 sm:text-sm"
                />
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ============================================================
   FIELD COMPONENT
   ============================================================ */
function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required,
  options,
  icon,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: "text" | "tel" | "email" | "date" | "select";
  required?: boolean;
  options?: { value: string; label: string }[];
  icon?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-gray-300">
        {label}
        {required && <span className="ml-0.5 text-red-400">*</span>}
      </label>

      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            {icon}
          </span>
        )}

        {type === "select" ? (
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className="w-full appearance-none rounded-lg border border-white/20 bg-[#1C1F26] px-3 py-2 text-xs text-white outline-none transition-colors focus:border-white/40 focus:ring-1 focus:ring-white/20 disabled:bg-white/5 disabled:text-gray-500 sm:text-sm"
          >
            {options?.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#1C1F26]">
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className={`w-full rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-xs text-white outline-none transition-colors placeholder-gray-500 focus:border-white/40 focus:ring-1 focus:ring-white/20 disabled:bg-white/5 disabled:text-gray-500 sm:text-sm ${
              icon ? "pl-9" : ""
            }`}
          />
        )}

        {type === "select" && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            ▾
          </span>
        )}
      </div>
    </div>
  );
}