"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  initialExtensions,
  readInstalledMap,
  type Extension,
} from "../components/extensions-data";

export default function ExtensionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isDetailView = pathname !== "/notebook/extensions";

  /* Detail view → render children apa adanya */
  if (isDetailView) {
    return (
      <div className="h-full min-h-0 w-full overflow-hidden">{children}</div>
    );
  }

  /* List view → render children (page.tsx handle UI) */
  return (
    <div className="h-full min-h-0 w-full overflow-hidden">{children}</div>
  );
}