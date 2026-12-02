"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export default function DashboardTopBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      {/* Search — full width */}
      <form
        onSubmit={handleSearch}
        className="relative w-full max-w-md"
      >
        <Search
          size={16}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search..."
          className="w-full rounded-[15px] border border-gray-200 bg-white py-2.5 pl-11 pr-14 text-sm text-gray-800 placeholder-gray-400 transition-colors focus:border-black focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Cari"
          className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-md border border-gray-200 px-1.5 py-0.5 text-[10px] font-medium text-gray-400 transition-colors hover:border-black hover:text-black"
        >
          ⌘K
        </button>
      </form>
    </div>
  );
}