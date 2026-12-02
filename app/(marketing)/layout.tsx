"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Navbar } from "./components/Navbar";

const PAGES = ["/", "/about", "/future", "/dev"];

function getCurrentPath(pathname: string): string | undefined {
  const sorted = [...PAGES].sort((a, b) => b.length - a.length);
  return sorted.find((p) =>
    p === "/" ? pathname === "/" : pathname === p || pathname.startsWith(p + "/")
  );
}

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isLocked = useRef(false);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.defaultPrevented) return;

      const currentPath = getCurrentPath(pathname);
      if (!currentPath) return;

      if (isLocked.current) {
        e.preventDefault();
        return;
      }

      const currentIndex = PAGES.indexOf(currentPath);
      if (currentIndex === -1) return;

      if (e.deltaY > 30) {
        if (currentIndex < PAGES.length - 1) {
          e.preventDefault();
          isLocked.current = true;
          router.push(PAGES[currentIndex + 1]);
          setTimeout(() => { isLocked.current = false; }, 700);
        }
      } else if (e.deltaY < -30) {
        if (currentIndex > 0) {
          e.preventDefault();
          isLocked.current = true;
          router.push(PAGES[currentIndex - 1]);
          setTimeout(() => { isLocked.current = false; }, 700);
        }
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => window.removeEventListener("wheel", handleWheel);
  }, [pathname, router]);

  return (
    <div className="relative h-screen overflow-hidden bg-black">
      <Navbar />
      <div className="absolute inset-0">{children}</div>
    </div>
  );
}