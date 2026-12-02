import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server mode (default Next.js)
  // Tidak pakai `output: "export"` karena project butuh:
  // - Supabase Auth (login, register, session)
  // - Dynamic DB query real-time
  // - Dynamic route /jurnal/[id]
  // - Middleware & API routes
  trailingSlash: false,
};

export default nextConfig;

// ─── OpenNext Cloudflare integration ───
// Hanya berpengaruh saat `next dev` — agar Cloudflare bindings
// (KV, D1, R2, dll.) bisa diakses lewat getCloudflareContext()
// selama pengembangan lokal. Tidak ada efek samping di production.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();