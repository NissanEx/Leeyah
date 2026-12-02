import "server-only";

// Dibaca saat dipanggil (bukan saat import) supaya build tidak gagal
// kalau env belum diisi. Sesuaikan nama dengan isi app/config.py lamamu.
function need(...names: string[]): string {
  for (const n of names) {
    const v = process.env[n];
    if (v) return v;
  }
  throw new Error(`Env belum diisi: ${names.join(" / ")}`);
}

export const env = {
  supabaseUrl: () => need("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: () =>
    need("SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  // JANGAN pakai awalan NEXT_PUBLIC_ untuk yang ini
  serviceRoleKey: () => need("SUPABASE_SERVICE_ROLE_KEY"),
};
