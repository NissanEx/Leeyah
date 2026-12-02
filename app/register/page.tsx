"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, Variants } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const } 
  },
};

const container: Variants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1, 
    transition: { staggerChildren: 0.1 } 
  },
};

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();

  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { full_name: form.name } },
      });
      if (signUpError) throw new Error(signUpError.message || "Gagal mendaftar");
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        throw new Error("Email ini sudah terdaftar.");
      }
      router.push("/ai");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal mendaftar");
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: "google" | "facebook") => {
    setError("");
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: provider === "google" ? { prompt: "select_account" } : undefined,
      },
    });
    if (oauthError) setError(oauthError.message);
  };

  return (
    <main className="flex min-h-screen bg-black text-white overflow-hidden">
      
      {/* === KOLOM KIRI: GAMBAR === */}
      <div className="relative hidden w-1/2 md:flex p-4">
        <div className="relative h-full w-full overflow-hidden rounded-[32px]">
          <img
            src="/images/register.png"
            alt="Register Illustration"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      </div>
      {/* === KOLOM KANAN: FORM === */}
      <div className="relative flex w-full flex-col justify-between px-6 py-8 md:w-1/2 md:px-16 lg:px-24">
        
        {/* Header: Logo & Tombol Login */}
        <motion.header 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="flex items-center justify-between"
        >
<Link href="/" className="flex items-center">
  <img src="/images/icon.svg" alt="Leeyah" className="h-8 w-auto brightness-0 invert object-contain" />
</Link>
          <Link
            href="/login"
            className="rounded-lg border border-white/20 bg-transparent px-6 py-2.5 text-sm font-medium transition-colors hover:bg-white/10"
          >
            Login
          </Link>
        </motion.header>

        {/* Konten Form Utama */}
        <div className="mx-auto flex w-full max-w-md flex-col justify-center py-12">
          <motion.div initial="hidden" animate="visible" variants={container}>
            
            <motion.h1 variants={fadeUp} className="mb-2 text-4xl font-serif font-medium tracking-tight sm:text-5xl">
              Start Your Journey
            </motion.h1>
            <motion.p variants={fadeUp} className="mb-8 text-sm text-gray-400">
              Terintegrasi dengan berbagai sumber
            </motion.p>

            {/* Social Login Icons */}
            <motion.div variants={fadeUp} className="mb-8 flex items-center gap-6">
              
              {/* 1. Google (Bingkai dihapus) */}
              <button 
                onClick={() => handleSocialLogin("google")} 
                className="flex items-center justify-center transition-all hover:scale-110 hover:opacity-80"
                title="Login with Google"
              >
                <img src="/google.svg" alt="Google" className="h-8 w-8 object-contain" />
              </button>

              {/* 2. Crossref (Bingkai dihapus, ukuran menyesuaikan) */}
              <button 
                className="flex items-center justify-center transition-all hover:scale-110 hover:opacity-80"
                title="Crossref"
              >
                <img 
                  src="/crossref.svg" 
                  alt="Crossref" 
                  className="h-10 w-auto object-contain" 
                />
              </button>

              {/* 3. Wikipedia (Bingkai dihapus) */}
              <button 
                className="flex items-center justify-center transition-all hover:scale-110 hover:opacity-80"
                title="Wikipedia"
              >
                <img 
                  src="/Wikipedia_logo_(svg).svg.webp" 
                  alt="Wikipedia" 
                  className="h-8 w-8 object-contain" 
                />
              </button>
              
            </motion.div>

            {error && (
              <motion.div variants={fadeUp} className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {error}
              </motion.div>
            )}

            {/* Form Inputs */}
            <motion.form onSubmit={handleSubmit} className="space-y-5" variants={fadeUp}>
              <div>
                <label className="mb-2 block text-xs text-gray-400">Full Name :</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={update("name")}
                  className="w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3.5 text-sm text-white placeholder-gray-600 transition-colors focus:border-white/30 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-2 block text-xs text-gray-400">Email :</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={update("email")}
                  className="w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3.5 text-sm text-white placeholder-gray-600 transition-colors focus:border-white/30 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-2 block text-xs text-gray-400">Password :</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={update("password")}
                  className="w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3.5 text-sm text-white placeholder-gray-600 transition-colors focus:border-white/30 focus:outline-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => handleSocialLogin("google")}
                  className="rounded-xl border border-white/20 bg-transparent px-6 py-3.5 text-sm font-medium transition-colors hover:bg-white/5"
                >
                  Google
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="group flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-medium text-black transition-all hover:bg-gray-200 disabled:opacity-70"
                >
                  {loading ? "Loading..." : "Create Account"}
                  {!loading && <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />}
                </button>
              </div>
            </motion.form>
          </motion.div>
        </div>

        {/* Footer Icons */}
        <div className="flex items-center gap-4 text-gray-500">
           <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14h-2v-4H8v-2h2V9c0-1.1.9-2 2-2h2v2h-2v2h2v2h-2v4z"/></svg>
           <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.39v-1.2h-2.84v8.37h2.84v-4.63c0-.76.16-1.5 1.1-1.5.92 0 .92.82.92 1.55v4.58h2.84M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>
           <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"/></svg>
        </div>
      </div>
    </main>
  );
}