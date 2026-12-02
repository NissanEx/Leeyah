"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Search,
  Globe,
  CheckCircle2,
  Users,
  Loader2,
  AlertCircle,
  ChevronRight,
  Settings,
  X,
  Crown,
  Shield,
  User as UserIcon,
  UserMinus,
  Image as ImageIcon,
  Trash2,
  Calendar as CalendarIcon,
  Send,
  MapPin,
  Clock,
  Plus,
  ChevronDown,
  Check,
  Folder as FolderIcon,
  Lock,
} from "lucide-react";
import {
  getCommunityDetail,
  joinCommunity,
  leaveCommunity,
  updateCommunity,
  deleteCommunity,
  updateMemberRole,
  kickMember,
  uploadCoverImage,
  getCommunityPosts,
  createCommunityPost,
  deleteCommunityPost,
  getCommunitySchedules,
  createCommunitySchedule,
  deleteCommunitySchedule,
  type CommunityDetail,
  type MemberRole,
  type CommunityPost,
  type CommunitySchedule,
  type CommunityCategory,
  type CommunityVisibility,
} from "@/lib/supabase/communities";

type Tab = "feed" | "schedule" | "members";

const DEFAULT_COVER = "/images/community-cover-default.jpg";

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
   HELPERS
   ============================================================ */
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  const w = Math.floor(d / 7);
  if (w < 5) return `${w}w`;
  return formatDate(iso);
}

/* ============================================================
   AVATAR
   ============================================================ */
function Avatar({
  src,
  initials,
  size = 36,
  fallbackClass = "bg-white/5 text-gray-300",
}: {
  src?: string | null;
  initials: string;
  size?: number;
  fallbackClass?: string;
}) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={initials}
        className="shrink-0 rounded-full object-cover ring-1 ring-white/10"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${fallbackClass}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.3),
      }}
    >
      {initials}
    </span>
  );
}

/* ============================================================
   PAGE
   ============================================================ */
export default function CommunityDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const [data, setData] = useState<CommunityDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("feed");
  const [busy, setBusy] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const d = await getCommunityDetail(id);
      if (!d) setError("Community tidak ditemukan");
      else setData(d);
    } catch (err: any) {
      setError(err?.message || "Gagal memuat");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleJoin = async () => {
    if (!data) return;
    setBusy(true);
    try {
      await joinCommunity(data.community.id);
      await load();
    } catch (err: any) {
      alert("Gagal join: " + err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (!data) return;
    if (!confirm("Yakin keluar dari komunitas ini?")) return;
    setBusy(true);
    try {
      await leaveCommunity(data.community.id);
      await load();
    } catch (err: any) {
      alert("Gagal leave: " + err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!data) return;
    if (!confirm(`Hapus "${data.community.name}"? Tidak bisa dibatalkan.`))
      return;
    setBusy(true);
    try {
      await deleteCommunity(data.community.id);
      router.push("/communities");
    } catch (err: any) {
      alert("Gagal: " + err.message);
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0a0a0a]">
        <Loader2 size={24} className="animate-spin text-gray-500" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#0a0a0a] text-white">
        <AlertCircle size={28} className="mb-2 text-red-400" />
        <p className="text-[13px] text-red-300">{error}</p>
        <button
          onClick={() => router.push("/communities")}
          className="mt-4 text-[12px] text-blue-400 hover:text-blue-300"
        >
          ← Kembali
        </button>
      </div>
    );
  }

  const { community, members, memberCount, isMember, isAdmin } = data;
  const admin = members.find((m) => m.role === "admin");

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0a0a0a] text-white">
      {/* TOP BAR */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/5 px-6">
        <div className="flex items-center gap-1.5 text-[13px]">
          <button
            onClick={() => router.push("/communities")}
            className="text-gray-500 transition-colors hover:text-gray-300"
          >
            Communities
          </button>
          <ChevronRight size={13} className="text-gray-600" />
          <span className="font-medium text-white">{community.name}</span>
        </div>
        <div className="flex h-8 w-56 items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-3">
          <Search size={13} className="text-gray-500" />
          <input
            type="text"
            placeholder="Search"
            className="flex-1 bg-transparent text-[12px] text-white placeholder-gray-500 outline-none"
          />
        </div>
      </header>

      {/* COVER */}
      <div className="shrink-0 px-6 pt-5">
        <div className="relative h-[200px] w-full overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-sky-400/30 via-blue-500/20 to-purple-500/30">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={community.coverUrl || DEFAULT_COVER}
            alt={community.name}
            className="h-full w-full object-cover object-center"
            onError={(e) => {
              (e.target as HTMLImageElement).style.opacity = "0";
            }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/40 via-transparent to-transparent" />
        </div>
      </div>

      {/* TABS */}
      <div className="mt-5 flex shrink-0 items-center gap-1 border-b border-white/5 px-6">
        {(["feed", "schedule", "members"] as const).map((t) => {
          const active = tab === t;
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`relative px-4 py-3 text-[12.5px] font-medium capitalize transition-colors ${
                active ? "text-white" : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {t}
              {active && (
                <span className="absolute -bottom-px left-3 right-3 h-0.5 rounded-full bg-white" />
              )}
            </button>
          );
        })}
      </div>

      {/* TWO COLUMN */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-hidden px-6 py-5 lg:grid-cols-[1fr_320px]">
        {/* LEFT */}
        <div className="min-h-0 overflow-hidden">
          {tab === "feed" && (
            <FeedTab
              communityId={community.id}
              isMember={isMember}
              currentUserId={data.currentUserId}
              isAdmin={isAdmin}
            />
          )}
          {tab === "schedule" && (
            <div className="h-full overflow-y-auto pr-1 [scrollbar-width:thin]">
              <ScheduleTab
                community={community}
                isMember={isMember}
                currentUserId={data.currentUserId}
                isAdmin={isAdmin}
              />
            </div>
          )}
          {tab === "members" && (
            <div className="h-full overflow-y-auto pr-1 [scrollbar-width:thin]">
              <MembersTab
                members={members}
                isAdmin={isAdmin}
                currentUserId={data.currentUserId}
                onRefresh={load}
              />
            </div>
          )}
        </div>

        {/* RIGHT — sidebar */}
        <div className="min-h-0 space-y-4 overflow-y-auto pr-1 [scrollbar-width:thin]">
          {/* Title + description */}
          <div>
            <h2 className="text-[16px] font-semibold tracking-tight">
              {community.name}
            </h2>
            <p className="mt-2 text-[12px] leading-[1.6] text-gray-400">
              {community.description ||
                "From cozy cafes to casual meet-ups, this community is a place for collaboration, creating a warm and dynamic atmosphere that fosters friendships brought to life."}
            </p>
          </div>

          {/* Visibility + Created */}
          <div className="flex flex-wrap items-center gap-3 text-[11.5px]">
            <span className="flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-gray-300">
              {community.visibility === "public" ? (
                <>
                  <Globe size={11} />
                  Public
                </>
              ) : (
                <>
                  <Lock size={11} />
                  Private
                </>
              )}
            </span>
            <span className="flex items-center gap-1.5 font-medium text-emerald-400">
              <CheckCircle2 size={12} />
              Created {formatDate(community.createdAt)}
            </span>
          </div>

          {/* Category card */}
          <div className="rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3">
            <p className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
              Category
            </p>
            <p className="mt-1 text-[15px] font-semibold capitalize text-white">
              {community.category}
            </p>
          </div>

          {/* Admin */}
          {admin && (
            <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-3">
              <Avatar
                src={admin.profile?.avatarUrl}
                initials={admin.profile?.initials ?? "?"}
                size={36}
                fallbackClass="bg-gradient-to-br from-orange-400 to-red-500 text-white"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium text-white">
                  {admin.profile?.name}
                </p>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
                Admin
              </span>
            </div>
          )}

          {/* Stats */}
          <div className="space-y-2.5 border-t border-white/5 pt-4 text-[12px]">
            <StatRow
              icon={<Users size={12} />}
              label="Members"
              value={String(memberCount)}
            />
            <StatRow
              icon={<Globe size={12} />}
              label="Visibility"
              value={
                <span className="capitalize">{community.visibility}</span>
              }
            />
            <StatRow
              icon={<FolderIcon size={12} />}
              label="Category"
              value={
                <span className="capitalize">{community.category}</span>
              }
            />
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-2">
            {isAdmin ? (
              <>
                <div className="flex gap-2">
                  <button className="flex-1 rounded-lg border border-white/30 bg-transparent py-2 text-[12px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.04]">
                    Edit Members
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={busy}
                    className="flex-1 rounded-lg border border-white/30 bg-transparent py-2 text-[12px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.04] disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
                <button
                  onClick={() => setEditOpen(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/30 bg-transparent py-2 text-[12px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.04]"
                >
                  <Settings size={12} />
                  Edit Community
                </button>
              </>
            ) : isMember ? (
              <button
                onClick={handleLeave}
                disabled={busy}
                className="w-full rounded-lg border border-white/30 bg-transparent py-2 text-[12px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.04] disabled:opacity-50"
              >
                {busy ? "Loading..." : "Unsubscribe"}
              </button>
            ) : (
              <button
                onClick={handleJoin}
                disabled={busy}
                className="w-full rounded-lg bg-white py-2 text-[12px] font-semibold text-black transition-colors hover:bg-gray-200 disabled:opacity-50"
              >
                {busy ? "Loading..." : "Join Community"}
              </button>
            )}
          </div>
        </div>
      </div>

      {editOpen && (
        <EditCommunityModal
          community={community}
          onClose={() => setEditOpen(false)}
          onSaved={async () => {
            setEditOpen(false);
            await load();
          }}
        />
      )}
    </div>
  );
}

/* ============================================================
   STAT ROW
   ============================================================ */
function StatRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-gray-500">
        {icon}
        {label}
      </span>
      <span className="font-medium text-gray-200">{value}</span>
    </div>
  );
}

/* ============================================================
   FEED TAB
   ============================================================ */
function FeedTab({
  communityId,
  isMember,
  currentUserId,
  isAdmin,
}: {
  communityId: string;
  isMember: boolean;
  currentUserId: string | null;
  isAdmin: boolean;
}) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setPosts(await getCommunityPosts(communityId));
    } catch (err: any) {
      setError(err?.message || "Gagal memuat posts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [communityId]);

  const handleDelete = async (postId: string) => {
    if (!confirm("Hapus post ini?")) return;
    try {
      await deleteCommunityPost(postId);
      await load();
    } catch (err: any) {
      alert("Gagal hapus: " + err.message);
    }
  };

  return (
    <div className="h-full overflow-y-auto pr-1 [scrollbar-width:thin]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[12.5px] font-semibold text-white">
              Community Feed
            </p>
            <p className="mt-0.5 text-[11px] text-gray-500">
              Update dan diskusi komunitas
            </p>
          </div>
          {isMember && (
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-white/30 bg-transparent px-3 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.04]"
            >
              <Plus size={12} strokeWidth={2.4} />
              New Post
            </button>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
            <AlertCircle size={12} />
            {error}
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 size={18} className="animate-spin text-gray-500" />
          </div>
        )}

        {!loading && posts.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-[12.5px] text-gray-500">
              Belum ada post. Jadilah yang pertama!
            </p>
          </div>
        )}

        {!loading &&
          posts.map((p) => {
            const canDelete =
              p.authorId === currentUserId || isAdmin === true;

            return (
              <div key={p.id} className="group relative font-mono">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="text-[13.5px] font-bold leading-snug tracking-tight text-white">
                    {p.title || (p.author?.name ?? "Anonim")}
                  </h3>
                  {p.title && (
                    <span className="text-[13.5px] font-normal text-gray-300">
                      {p.author?.name ?? "Anonim"}
                    </span>
                  )}
                </div>

                <p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-[1.6] text-gray-300">
                  {p.content}
                </p>

                <p className="mt-2 text-[12px] text-gray-500">
                  {new Date(p.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>

                {canDelete && (
                  <button
                    onClick={() => handleDelete(p.id)}
                    title="Hapus"
                    className="absolute right-0 top-0 flex h-6 w-6 items-center justify-center rounded-md text-gray-600 opacity-0 transition-all hover:bg-red-500/20 hover:text-red-400 group-hover:opacity-100"
                  >
                    <Trash2 size={11} />
                  </button>
                )}
              </div>
            );
          })}
      </div>

      {modalOpen && (
        <PostModal
          communityId={communityId}
          onClose={() => setModalOpen(false)}
          onSaved={async () => {
            setModalOpen(false);
            await load();
          }}
        />
      )}
    </div>
  );
}

/* ============================================================
   POST MODAL
   ============================================================ */
function PostModal({
  communityId,
  onClose,
  onSaved,
}: {
  communityId: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      setError("Konten tidak boleh kosong");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await createCommunityPost(communityId, { title, content });
      await onSaved();
    } catch (err: any) {
      setError(err?.message || "Gagal posting");
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#0f0f0f] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold">New Post</h3>
            <p className="mt-0.5 text-[11px] text-gray-500">
              Bagikan sesuatu ke komunitas
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5">
          {error && (
            <div className="mb-3 flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
              <AlertCircle size={12} />
              {error}
            </div>
          )}

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul post (opsional)"
            autoFocus
            className="w-full border-0 bg-transparent px-0 text-[15px] font-semibold text-white placeholder-gray-600 outline-none focus:ring-0"
          />

          <div className="my-3 h-px bg-white/5" />

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={6}
            placeholder="Tulis sesuatu..."
            className="w-full resize-none border-0 bg-transparent px-0 text-[13px] leading-[1.65] text-gray-200 placeholder-gray-600 outline-none focus:ring-0"
          />

          <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
            <span className="text-[10px] text-gray-600">
              {content.length}/1000
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/30 bg-transparent px-4 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.04]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !content.trim()}
                className="flex items-center gap-1.5 rounded-lg border border-white/30 bg-transparent px-4 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.04] disabled:opacity-40"
              >
                {saving ? (
                  <>
                    <Loader2 size={11} className="animate-spin" />
                    Posting...
                  </>
                ) : (
                  <>
                    <Send size={11} />
                    Post
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================
   SCHEDULE TAB
   ============================================================ */
function ScheduleTab({
  community,
  isMember,
  currentUserId,
  isAdmin,
}: {
  community: any;
  isMember: boolean;
  currentUserId: string | null;
  isAdmin: boolean;
}) {
  const [schedules, setSchedules] = useState<CommunitySchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setSchedules(await getCommunitySchedules(community.id));
    } catch (err: any) {
      setError(err?.message || "Gagal memuat jadwal");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [community.id]);

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus jadwal ini?")) return;
    try {
      await deleteCommunitySchedule(id);
      await load();
    } catch (err: any) {
      alert("Gagal: " + err.message);
    }
  };

  const now = Date.now();
  const upcoming = schedules.filter((s) => new Date(s.startAt).getTime() >= now);
  const past = schedules.filter((s) => new Date(s.startAt).getTime() < now);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[12.5px] font-semibold text-white">
            Jadwal Komunitas
          </p>
          <p className="mt-0.5 text-[11px] text-gray-500">
            Otomatis muncul di kalender kamu
          </p>
        </div>
        {isMember && (
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-white/30 bg-transparent px-3 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.04]"
          >
            <Plus size={12} strokeWidth={2.4} />
            Add Schedule
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
          <AlertCircle size={12} />
          {error}
        </div>
      )}

      {loading && (
        <div className="flex justify-center py-12">
          <Loader2 size={18} className="animate-spin text-gray-500" />
        </div>
      )}

      {!loading && schedules.length === 0 && (
        <div className="py-16 text-center">
          <CalendarIcon
            size={28}
            className="mx-auto mb-3 text-gray-600"
            strokeWidth={1.4}
          />
          <p className="text-[12.5px] text-gray-500">
            Belum ada jadwal untuk komunitas ini
          </p>
          <p className="mt-1 text-[11px] text-gray-600">
            Jadwal pertemuan, event, dan kegiatan akan muncul di sini
          </p>
        </div>
      )}

      {!loading && upcoming.length > 0 && (
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
            Upcoming
          </p>
          <div className="space-y-1">
            {upcoming.map((s) => (
              <ScheduleRow
                key={s.id}
                schedule={s}
                canDelete={s.createdBy === currentUserId || isAdmin}
                onDelete={() => handleDelete(s.id)}
              />
            ))}
          </div>
        </div>
      )}

      {!loading && past.length > 0 && (
        <div>
          <p className="mb-2 mt-4 text-[10px] font-semibold uppercase tracking-wider text-gray-600">
            Past
          </p>
          <div className="space-y-1 opacity-60">
            {past.map((s) => (
              <ScheduleRow
                key={s.id}
                schedule={s}
                canDelete={false}
                onDelete={() => handleDelete(s.id)}
              />
            ))}
          </div>
        </div>
      )}

      {modalOpen && (
        <ScheduleModal
          communityId={community.id}
          onClose={() => setModalOpen(false)}
          onSaved={async () => {
            setModalOpen(false);
            await load();
          }}
        />
      )}
    </div>
  );
}

/* ============================================================
   SCHEDULE ROW
   ============================================================ */
function ScheduleRow({
  schedule,
  canDelete,
  onDelete,
}: {
  schedule: CommunitySchedule;
  canDelete: boolean;
  onDelete: () => void;
}) {
  const start = new Date(schedule.startAt);
  const end = new Date(schedule.endAt);

  const fmtTime = (d: Date) =>
    d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-white/[0.03]">
      <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-white/10 bg-white/[0.02]">
        <span className="text-[8px] font-semibold uppercase tracking-wider text-gray-500">
          {start.toLocaleDateString("en-GB", { month: "short" })}
        </span>
        <span className="text-[14px] font-semibold leading-none text-white">
          {start.getDate()}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-medium text-white">
          {schedule.title}
        </p>
        <div className="mt-0.5 flex items-center gap-2 text-[10.5px] text-gray-500">
          <span className="flex items-center gap-1">
            <Clock size={9} />
            {fmtTime(start)}–{fmtTime(end)}
          </span>
          {schedule.location && (
            <span className="flex min-w-0 items-center gap-1">
              <MapPin size={9} />
              <span className="truncate">{schedule.location}</span>
            </span>
          )}
        </div>
      </div>

      {canDelete && (
        <button
          onClick={onDelete}
          title="Hapus"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-600 opacity-0 transition-all hover:bg-red-500/20 hover:text-red-400 group-hover:opacity-100"
        >
          <Trash2 size={11} />
        </button>
      )}
    </div>
  );
}

/* ============================================================
   MEMBERS TAB
   ============================================================ */
function MembersTab({
  members,
  isAdmin,
  currentUserId,
  onRefresh,
}: {
  members: any[];
  isAdmin: boolean;
  currentUserId: string | null;
  onRefresh: () => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleRoleChange = async (memberId: string, role: MemberRole) => {
    setBusyId(memberId);
    try {
      await updateMemberRole(memberId, role);
      await onRefresh();
    } catch (err: any) {
      alert("Gagal: " + err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleKick = async (member: any) => {
    if (!confirm(`Keluarkan "${member.profile?.name}"?`)) return;
    setBusyId(member.id);
    try {
      await kickMember(member.id);
      await onRefresh();
    } catch (err: any) {
      alert("Gagal: " + err.message);
    } finally {
      setBusyId(null);
    }
  };

  const roleIcon = (role: MemberRole) => {
    if (role === "admin") return <Crown size={11} className="text-amber-400" />;
    if (role === "moderator")
      return <Shield size={11} className="text-blue-400" />;
    return <UserIcon size={11} className="text-gray-500" />;
  };

  return (
    <div className="space-y-0">
      {members.map((m) => {
        const isSelf = m.userId === currentUserId;
        const isBusy = busyId === m.id;

        return (
          <div
            key={m.id}
            className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-white/[0.03]"
          >
            <Avatar
              src={m.profile?.avatarUrl}
              initials={m.profile?.initials ?? "?"}
              size={36}
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-medium text-white">
                {m.profile?.name ?? "Anonim"}
                {isSelf && (
                  <span className="ml-2 text-[10px] text-gray-500">(you)</span>
                )}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] capitalize text-gray-500">
                {roleIcon(m.role)}
                {m.role}
              </p>
            </div>

            {isAdmin && !isSelf && (
              <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <select
                  value={m.role}
                  onChange={(e) =>
                    handleRoleChange(m.id, e.target.value as MemberRole)
                  }
                  disabled={isBusy}
                  style={{ colorScheme: "dark" }}
                  className="h-7 rounded-md border border-white/5 bg-white/[0.03] px-2 text-[11px] text-gray-300 outline-none transition-colors hover:bg-white/[0.06] disabled:opacity-50"
                >
                  <option value="member">Member</option>
                  <option value="moderator">Moderator</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  onClick={() => handleKick(m)}
                  disabled={isBusy}
                  title="Kick"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-red-500/20 hover:text-red-400 disabled:opacity-50"
                >
                  {isBusy ? (
                    <Loader2 size={11} className="animate-spin" />
                  ) : (
                    <UserMinus size={12} />
                  )}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   SCHEDULE MODAL
   ============================================================ */
function ScheduleModal({
  communityId,
  onClose,
  onSaved,
}: {
  communityId: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const defaultStart = new Date();
  defaultStart.setMinutes(0, 0, 0);
  defaultStart.setHours(defaultStart.getHours() + 1);
  const defaultEnd = new Date(defaultStart.getTime() + 60 * 60 * 1000);

  const toLocal = (d: Date) => {
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
      d.getDate()
    )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [startAt, setStartAt] = useState(toLocal(defaultStart));
  const [endAt, setEndAt] = useState(toLocal(defaultEnd));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await createCommunitySchedule({
        communityId,
        title,
        description,
        location,
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
      });
      await onSaved();
    } catch (err: any) {
      setError(err?.message || "Gagal menyimpan");
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#0f0f0f] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold">New Schedule</h3>
            <p className="mt-0.5 text-[11px] text-gray-500">
              Otomatis masuk ke kalender kamu
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 p-5">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
              <AlertCircle size={12} />
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Weekly meeting"
              autoFocus
              className="w-full rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[13px] text-white placeholder-gray-600 outline-none focus:border-white/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-gray-400">
                Start
              </label>
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                style={{ colorScheme: "dark" }}
                className="w-full rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[12px] text-white outline-none focus:border-white/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-gray-400">
                End
              </label>
              <input
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                style={{ colorScheme: "dark" }}
                className="w-full rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[12px] text-white outline-none focus:border-white/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Zoom, office, etc."
              className="w-full rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[12px] text-white placeholder-gray-600 outline-none focus:border-white/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Optional"
              className="w-full resize-none rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[12px] text-white placeholder-gray-600 outline-none focus:border-white/20"
            />
          </div>

          <div className="flex items-center gap-2 border-t border-white/5 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-white/30 bg-transparent py-2 text-[12px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.04]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-lg bg-white py-2 text-[12px] font-semibold text-black transition-colors hover:bg-gray-200 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================
   EDIT COMMUNITY MODAL
   ============================================================ */
function EditCommunityModal({
  community,
  onClose,
  onSaved,
}: {
  community: any;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(community.description ?? "");
  const [coverUrl, setCoverUrl] = useState(community.coverUrl ?? "");
  const [category, setCategory] = useState<CommunityCategory>(
    community.category ?? "general"
  );
  const [visibility, setVisibility] = useState<CommunityVisibility>(
    community.visibility ?? "public"
  );

  const [categoryOpen, setCategoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedCategory = CATEGORIES.find((c) => c.value === category);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setSaving(true);
    setError("");
    try {
      await updateCommunity(community.id, {
        name,
        description,
        coverUrl,
        category,
        visibility,
      });
      await onSaved();
    } catch (err: any) {
      setError(err?.message || "Gagal menyimpan");
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#0f0f0f] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold">Edit Community</h3>
            <p className="mt-0.5 text-[11px] text-gray-500">
              Update info komunitas kamu
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-h-[70vh] space-y-3 overflow-y-auto p-5 [scrollbar-width:thin]"
        >
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
              <AlertCircle size={12} />
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[13px] text-white outline-none transition-colors focus:border-white/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full resize-none rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[12px] text-white outline-none transition-colors focus:border-white/20"
            />
          </div>

          {/* Cover Upload */}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Cover Image
            </label>

            <div className="flex items-center gap-3">
              <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/[0.02]">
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
                  <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] text-gray-300">
                    Default
                  </span>
                )}
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                    <Loader2 size={16} className="animate-spin text-white" />
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  title="Upload gambar"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-transparent text-white transition-colors hover:border-white hover:bg-white/[0.04] disabled:opacity-50"
                >
                  {uploading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <ImageIcon size={14} />
                  )}
                </button>

                {coverUrl && (
                  <button
                    type="button"
                    onClick={() => setCoverUrl("")}
                    title="Hapus gambar"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-transparent text-white transition-colors hover:border-white hover:bg-white/[0.04]"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            <p className="mt-1.5 text-[10px] text-gray-500">
              JPG, PNG, WEBP, atau GIF. Max 5MB.
            </p>
          </div>

          {/* Category — custom dropdown */}
          <div className="relative">
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Category
            </label>

            <button
              type="button"
              onClick={() => setCategoryOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-left text-[12.5px] text-white transition-colors hover:border-white/20 focus:border-white/30 focus:outline-none"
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
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setCategoryOpen(false)}
                />
                <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-lg border border-white/10 bg-[#0f0f0f] py-1 shadow-2xl [scrollbar-width:thin]">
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
                          active ? "bg-white/[0.06]" : "hover:bg-white/[0.04]"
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

          {/* Visibility */}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400">
              Visibility
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVisibility("public")}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  visibility === "public"
                    ? "border-white/40 bg-white/[0.06]"
                    : "border-white/10 bg-white/[0.02] hover:border-white/20"
                }`}
              >
                <p className="text-[12px] font-medium text-white">Public</p>
                <p className="mt-0.5 text-[10px] text-gray-500">
                  Siapa saja bisa lihat & join
                </p>
              </button>
              <button
                type="button"
                onClick={() => setVisibility("private")}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  visibility === "private"
                    ? "border-white/40 bg-white/[0.06]"
                    : "border-white/10 bg-white/[0.02] hover:border-white/20"
                }`}
              >
                <p className="text-[12px] font-medium text-white">Private</p>
                <p className="mt-0.5 text-[10px] text-gray-500">
                  Hanya lewat invite
                </p>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-white/5 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-white/30 bg-transparent py-2 text-[12px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.04]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-lg bg-white py-2 text-[12px] font-semibold text-black transition-colors hover:bg-gray-200 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}