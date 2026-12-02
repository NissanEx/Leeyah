"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

const BASIC_FEATURES = [
  "5 Projects",
  "10 GB Storage",
  "Basic Support (Email)",
  "Access to Community Forums",
  "Single User License",
];

const PREMIUM_FEATURES = [
  "Unlimited Projects",
  "100 GB Storage",
  "Priority Support (Email & Chat)",
  "Access to Premium Resources",
  "Multiple User Licenses (up to 5 users)",
  "Advanced Analytics",
];

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options: {
          onSuccess?: (result: any) => void;
          onPending?: (result: any) => void;
          onError?: (result: any) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

export default function UpgradeModal({ isOpen, onClose }: Props) {
  const router = useRouter();
  const [processing, setProcessing] = useState<"basic" | "premium" | null>(
    null
  );
  const [error, setError] = useState("");

  const handleChoose = async (plan: "basic" | "premium") => {
    if (processing) return;
    setError("");
    setProcessing(plan);

    try {
      /* 1. Minta token ke backend */
      const res = await fetch("/api/payment/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Gagal membuat transaksi");
      }

      const data = await res.json();

      /* 2. Buka Snap popup */
      if (typeof window !== "undefined" && window.snap) {
        window.snap.pay(data.token, {
          onSuccess: () => {
            setProcessing(null);
            onClose();
            router.push("/dashboard?payment=success");
          },
          onPending: () => {
            setProcessing(null);
            onClose();
            router.push("/dashboard?payment=pending");
          },
          onError: () => {
            setError("Pembayaran gagal. Silakan coba lagi.");
            setProcessing(null);
          },
          onClose: () => {
            setProcessing(null);
          },
        });
      } else {
        /* Fallback: redirect ke halaman Midtrans */
        window.location.href = data.redirect_url;
      }
    } catch (err: any) {
      console.error("[UpgradeModal] error:", err);
      setError(err?.message || "Terjadi kesalahan");
      setProcessing(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={processing ? undefined : onClose}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed inset-0 z-[101] flex items-center justify-center p-4"
          >
            <div className="relative w-full max-w-3xl">
              {/* Close button */}
              <button
                type="button"
                onClick={onClose}
                disabled={!!processing}
                aria-label="Tutup"
                className="absolute -right-3 -top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-700 shadow-lg transition-all hover:scale-105 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={16} />
              </button>

              {/* Error message */}
              {error && (
                <div className="mb-3 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
                  {error}
                </div>
              )}

              <div className="relative flex flex-col gap-4 md:block">
                {/* BASIC */}
                <div className="relative z-0 w-full md:w-[52%] md:-rotate-[3deg] md:origin-bottom-right">
                  <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-2xl sm:p-7">
                    <div className="mb-6 inline-flex items-center rounded-full border border-gray-300 px-3 py-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                        Basic
                      </span>
                    </div>

                    <h3 className="mb-6 text-2xl font-bold leading-tight tracking-tight text-black sm:text-[26px]">
                      Get Started with the Basic Plan
                    </h3>

                    <ul className="mb-6 space-y-3">
                      {BASIC_FEATURES.map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <Check
                            size={14}
                            strokeWidth={2.5}
                            className="mt-0.5 shrink-0 text-gray-400"
                          />
                          <span className="text-sm text-gray-700">{f}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <span className="text-2xl font-bold text-black">
                          Rp 49.000
                        </span>
                        <span className="text-sm text-gray-400">
                          {" "}
                          / bulan
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleChoose("basic")}
                        disabled={!!processing}
                        className="flex items-center gap-1.5 rounded-full bg-black px-5 py-2.5 text-xs font-semibold text-white transition-all hover:bg-gray-800 active:scale-95 disabled:opacity-50 sm:text-sm"
                      >
                        {processing === "basic" ? (
                          <>
                            <Loader2 size={12} className="animate-spin" />
                            Loading...
                          </>
                        ) : (
                          "Choose Basic"
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* PREMIUM */}
                <div className="relative z-10 w-full md:absolute md:right-0 md:top-8 md:w-[52%] md:rotate-[2deg]">
                  <div className="rounded-3xl bg-black p-6 shadow-2xl ring-1 ring-white/10 sm:p-7">
                    <div className="mb-6 inline-flex items-center rounded-full border border-white/20 px-3 py-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                        Premium
                      </span>
                    </div>

                    <h3 className="mb-6 text-2xl font-bold leading-tight tracking-tight text-white sm:text-[26px]">
                      Upgrade to the Premium Plan
                    </h3>

                    <ul className="mb-6 space-y-3">
                      {PREMIUM_FEATURES.map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <Check
                            size={14}
                            strokeWidth={2.5}
                            className="mt-0.5 shrink-0 text-white/50"
                          />
                          <span className="text-sm text-white/80">{f}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <span className="text-2xl font-bold text-white">
                          Rp 149.000
                        </span>
                        <span className="text-sm text-white/40">
                          {" "}
                          / bulan
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleChoose("premium")}
                        disabled={!!processing}
                        className="flex items-center gap-1.5 rounded-full bg-[#c8f560] px-5 py-2.5 text-xs font-bold text-black transition-all hover:bg-[#d4ff70] active:scale-95 disabled:opacity-50 sm:text-sm"
                      >
                        {processing === "premium" ? (
                          <>
                            <Loader2 size={12} className="animate-spin" />
                            Loading...
                          </>
                        ) : (
                          "Choose Premium"
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}