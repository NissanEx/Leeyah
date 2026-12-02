"use client";

import type { ReactNode } from "react";

export default function NotebookLayout({ children }: { children: ReactNode }) {
  return (
    // Hapus bg-white text-gray-900, ganti dengan bg-transparent text-gray-100
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-transparent text-gray-100">
      {children}
    </div>
  );
}