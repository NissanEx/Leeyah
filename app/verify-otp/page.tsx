"use client";

import { useState, Suspense, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function VerifyOtpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [resending, setResending] = useState(false);

  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (otp.length !== 6) {
      setError("Kode OTP harus 6 digit");
      return;
    }

    setLoading(true);

    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: "signup", // ← "signup" untuk konfirmasi akun baru
    });

    setLoading(false);

    if (verifyError) {
      setError(verifyError.message || "Kode OTP salah atau kadaluarsa");
      return;
    }

    // Sukses — sesi otomatis dibuat
    setSuccess(true);
    setTimeout(() => router.push("/dashboard"), 1500);
  };

  const handleResend = async () => {
    setResending(true);
    setError("");

    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
    });

    setResending(false);

    if (resendError) {
      setError(resendError.message || "Gagal kirim ulang kode");
      return;
    }

    alert("Kode OTP baru sudah dikirim ke email");
  };

  if (!email) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a1128] p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">
          <AlertCircle size={40} className="mx-auto mb-4 text-red-500" />
          <h1 className="mb-2 text-xl font-bold">Email tidak ditemukan</h1>
          <p className="mb-6 text-sm text-gray-500">
            Link verifikasi tidak valid. Silakan registrasi ulang.
          </p>
          <Link
            href="/register"
            className="inline-block rounded-lg bg-[#1e88e5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e6bc2]"
          >
            Kembali ke Register
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a1128] p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E0F2FE]">
            <Mail size={24} className="text-[#1e88e5]" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            Verifikasi Email
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Kode OTP dikirim ke{" "}
            <span className="font-medium text-gray-700">{email}</span>
          </p>
        </div>

        {success ? (
          <div className="rounded-lg bg-green-50 p-6 text-center">
            <CheckCircle2 size={40} className="mx-auto mb-3 text-green-500" />
            <h2 className="mb-1 text-lg font-bold text-green-900">
              Verifikasi Berhasil
            </h2>
            <p className="text-sm text-green-700">
              Mengarahkan ke dashboard...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Kode OTP
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] placeholder-gray-300 focus:border-[#1e88e5] focus:outline-none"
                autoFocus
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1e88e5] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1e6bc2] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Memverifikasi...
                </>
              ) : (
                "Verifikasi"
              )}
            </button>

            <div className="text-center text-sm text-gray-500">
              Tidak menerima kode?{" "}
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="font-medium text-[#1e88e5] hover:underline disabled:opacity-50"
              >
                {resending ? "Mengirim..." : "Kirim ulang"}
              </button>
            </div>

            <div className="border-t border-gray-100 pt-4 text-center text-sm">
              <Link
                href="/register"
                className="text-gray-500 hover:text-gray-700"
              >
                ← Kembali ke Register
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0a1128]">
          <Loader2 size={32} className="animate-spin text-white" />
        </div>
      }
    >
      <VerifyOtpForm />
    </Suspense>
  );
}