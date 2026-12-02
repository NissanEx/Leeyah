"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Loader2,
  AlertCircle,
  Bookmark,
  X,
} from "lucide-react";
import {
  listCommunities,
  type Community,
} from "@/lib/supabase/communities";
import { createClient } from "@/lib/supabase/client";
import CreateCommunityModal from "./_components/CreateCommunityModal";

const DEFAULT_COVER = "/images/community-cover-default.jpg";

/* ============================================================
   PAGE
   ============================================================ */
export default function CommunitiesPage() {
  const router = useRouter();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    name: string;
    initials: string;
    avatarUrl: string | null;
  } | null>(null);

  /* ============================================================
     LOAD
     ============================================================ */
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      setCommunities(await listCommunities());
    } catch (err: any) {
      setError(err?.message || "Gagal memuat");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();

    (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      const name =
        profile?.full_name ?? user.user_metadata?.full_name ?? "User";
      const initials = name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w: string) => w[0])
        .join("")
        .toUpperCase();

      setCurrentUser({
        name,
        initials,
        avatarUrl: profile?.avatar_url ?? null,
      });
    })();
  }, []);

  /* ============================================================
     HANDLERS
     ============================================================ */
  const openCreate = () => setCreateOpen(true);

  /* ============================================================
     FILTER
     ============================================================ */
  const filtered = useMemo(() => {
    if (!search.trim()) return communities;
    const q = search.toLowerCase();
    return communities.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q)
    );
  }, [communities, search]);

  const featured = filtered[0] ?? null;
  const rest = filtered.slice(1);

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#0a0a0a] text-white">
      <div className="min-h-0 w-full flex-1 overflow-y-auto [scrollbar-width:thin]">
        <div className="w-full">
          {/* ============================================================
              HERO BANNER
              ============================================================ */}
          <section className="relative overflow-hidden border-b border-white/5 bg-gradient-to-br from-[#1a1a1f] via-[#15151a] to-[#0f0f12] px-8 py-14">
            {/* Decoration */}
            <div className="pointer-events-none absolute right-0 top-0 h-full w-1/2 opacity-30">
              <div className="absolute right-16 top-10 h-32 w-32 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500" />
              <div className="absolute right-40 top-32 h-24 w-24 rounded-full bg-gradient-to-br from-amber-400 to-orange-500" />
              <div className="absolute right-24 top-44 h-16 w-16 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500" />
              <div className="absolute right-8 top-52 h-20 w-20 rounded-full bg-gradient-to-br from-violet-500 to-purple-500" />
            </div>

            <div className="relative max-w-2xl">
              <h1 className="text-[38px] font-bold leading-[1.15] tracking-tight">
                Welcome to Leeyah,
                <br />
                a Community Platform.
              </h1>
              <p className="mt-4 max-w-lg text-[13px] leading-[1.7] text-gray-400">
                Connect with builders, designers, and researchers around the
                world. Join communities, share ideas, and grow together.
              </p>

              {/* Buttons */}
              <div className="mt-6 flex items-center gap-2">
                {/* Create Community — hijau */}
<button
  onClick={() => setCreateOpen(true)}
  className="flex h-10 items-center gap-1.5 bg-white px-4 text-[12.5px] font-semibold text-black transition-colors hover:bg-gray-200"
>
  Create Community
</button>

                {/* Search — expand inline, icon selalu terlihat */}
<div
  className={`flex h-10 items-center gap-2 overflow-hidden border transition-all duration-300 ${
    showSearch
      ? "w-64 border-white/20 bg-white/[0.02] px-3"
      : "w-10 cursor-pointer border-white/15 bg-transparent hover:border-white/30 hover:bg-white/[0.04]"
  }`}
                  onClick={() => {
                    if (!showSearch) setShowSearch(true);
                  }}
                >
                  <Search
                    size={15}
                    strokeWidth={2.2}
                    className="ml-2.5 shrink-0 text-white"
                  />

                  {showSearch && (
                    <>
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onBlur={(e) => {
                          const related =
                            e.relatedTarget as HTMLElement | null;
                          if (
                            !search.trim() &&
                            !related?.closest?.("[data-search-wrapper]")
                          ) {
                            setShowSearch(false);
                          }
                        }}
                        autoFocus
                        placeholder="Cari komunitas..."
                        data-search-wrapper
                        className="min-w-0 flex-1 bg-transparent text-[12.5px] text-white placeholder-gray-500 outline-none"
                      />

                      {search.trim() && (
                        <button
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => setSearch("")}
                          aria-label="Clear"
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          <X size={11} strokeWidth={2.4} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* ============================================================
              FEATURED SECTION
              ============================================================ */}
          <section className="px-8 py-8">
            <h2 className="mb-6 text-[13px] font-bold text-white">
              Featured communities
            </h2>

            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
                <AlertCircle size={13} />
                {error}
              </div>
            )}

            {loading && (
              <div className="flex justify-center py-20">
                <Loader2 size={22} className="animate-spin text-gray-500" />
              </div>
            )}

            {!loading && filtered.length === 0 && (
              <div className="py-20 text-center">
                <p className="text-[13px] text-gray-500">
                  {search ? "Tidak ada hasil" : "Belum ada komunitas"}
                </p>
                {!search && (
                  <button
                    onClick={openCreate}
                    className="mt-3 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-gray-300 transition-colors hover:bg-white/10"
                  >
                    Buat yang pertama
                  </button>
                )}
              </div>
            )}

            {/* Featured + compact grid */}
            {!loading && filtered.length > 0 && (
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1fr]">
                {/* LEFT — Hero featured */}
                {featured && (
                  <div
                    onClick={() => router.push(`/communities/${featured.id}`)}
                    className="group cursor-pointer"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-md bg-white/5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={featured.coverUrl || DEFAULT_COVER}
                        alt={featured.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.opacity = "0";
                        }}
                      />
                    </div>

                    <p className="mt-4 text-[10.5px] font-semibold uppercase tracking-wider text-gray-500">
                      Community
                    </p>
                    <h3 className="mt-1.5 text-[22px] font-bold leading-tight text-white group-hover:text-gray-200">
                      {featured.name}
                    </h3>
                    <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-[1.65] text-gray-400">
                      {featured.description ||
                        "A place for collaboration, learning, and sharing ideas with like-minded people."}
                    </p>

                    <div className="mt-3 flex items-center gap-2 text-[11px] text-gray-500">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-pink-500 text-[8px] font-bold text-white">
                        AD
                      </span>
                      <span className="font-medium text-gray-300">Admin</span>
                      <span>· Oct 4, 2026</span>
                      <span>· 5 min read</span>
                    </div>
                  </div>
                )}

                {/* RIGHT — Compact list */}
                <div className="space-y-6">
                  {rest.slice(0, 3).map((c, i) => (
                    <CompactItem
                      key={c.id}
                      community={c}
                      index={i}
                      onClick={() => router.push(`/communities/${c.id}`)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* More communities */}
            {!loading && rest.length > 3 && (
              <div className="mt-12 border-t border-white/5 pt-8">
                <h2 className="mb-6 text-[13px] font-bold text-white">
                  More communities
                </h2>
                <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.slice(3).map((c) => (
                    <GridCard
                      key={c.id}
                      community={c}
                      onClick={() => router.push(`/communities/${c.id}`)}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Create Community Modal */}
      {createOpen && (
        <CreateCommunityModal
          onClose={() => setCreateOpen(false)}
          onCreated={(id) => {
            setCreateOpen(false);
            router.push(`/communities/${id}`);
          }}
        />
      )}
    </div>
  );
}

/* ============================================================
   COMPACT ITEM
   ============================================================ */
function CompactItem({
  community,
  index,
  onClick,
}: {
  community: Community;
  index: number;
  onClick: () => void;
}) {
  const author = ["Eric Roshan", "Morgan Stanley", "Chintan bhatt"][index % 3];
  const initials = ["ER", "MS", "CB"][index % 3];
  const readTime = `${3 + (index % 3)} min read`;

  return (
    <div
      onClick={onClick}
      className="group flex cursor-pointer items-start gap-4 border-b border-white/5 pb-6 last:border-0"
    >
      <div className="h-[80px] w-[110px] shrink-0 overflow-hidden rounded bg-white/5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={community.coverUrl || DEFAULT_COVER}
          alt={community.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          onError={(e) => {
            (e.target as HTMLImageElement).style.opacity = "0";
          }}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 text-[15px] font-bold leading-tight text-white group-hover:text-gray-200">
            {community.name}
          </h3>
          <button
            onClick={(e) => e.stopPropagation()}
            className="flex h-6 w-6 shrink-0 items-center justify-center text-gray-600 transition-colors hover:text-white"
          >
            <Bookmark size={13} />
          </button>
        </div>

        <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-[1.6] text-gray-400">
          {community.description ||
            "The idea is to understand — the less the user has to think about the interface, the better."}
        </p>

        <div className="mt-2 flex items-center gap-2 text-[10.5px] text-gray-500">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-pink-500 text-[7px] font-bold text-white">
            {initials}
          </span>
          <span className="font-medium text-gray-400">{author}</span>
          <span>· Oct 4, 2026</span>
          <span>· {readTime}</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   GRID CARD
   ============================================================ */
function GridCard({
  community,
  onClick,
}: {
  community: Community;
  onClick: () => void;
}) {
  return (
    <div onClick={onClick} className="group cursor-pointer">
      <div className="aspect-[16/10] w-full overflow-hidden rounded bg-white/5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={community.coverUrl || DEFAULT_COVER}
          alt={community.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          onError={(e) => {
            (e.target as HTMLImageElement).style.opacity = "0";
          }}
        />
      </div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <h3 className="line-clamp-2 text-[15px] font-bold leading-tight text-white group-hover:text-gray-200">
          {community.name}
        </h3>
        <button
          onClick={(e) => e.stopPropagation()}
          className="flex h-6 w-6 shrink-0 items-center justify-center text-gray-600 transition-colors hover:text-white"
        >
          <Bookmark size={13} />
        </button>
      </div>

      <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-[1.6] text-gray-400">
        {community.description ||
          "A community for people who love building, sharing, and growing together."}
      </p>

      <div className="mt-2 flex items-center gap-2 text-[10.5px] text-gray-500">
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-pink-500 text-[7px] font-bold text-white">
          AD
        </span>
        <span className="font-medium text-gray-400">Admin</span>
        <span>· Oct 4, 2026</span>
      </div>
    </div>
  );
}