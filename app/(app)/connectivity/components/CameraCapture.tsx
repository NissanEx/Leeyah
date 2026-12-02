"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X, RefreshCw, Check, Loader2 } from "lucide-react";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: File, dataUrl: string) => Promise<void>;
};

export default function CameraCapture({
  isOpen,
  onClose,
  onCapture,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  /* Start camera saat modal dibuka */
  useEffect(() => {
    if (!isOpen) return;

    let mounted = true;

    const start = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 720 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!mounted) {
          mediaStream.getTracks().forEach((t) => t.stop());
          return;
        }

        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("[Camera] error:", err);
        setError("Tidak bisa mengakses kamera. Cek izin browser.");
      }
    };

    start();

    return () => {
      mounted = false;
      stream?.getTracks().forEach((t) => t.stop());
      setStream(null);
      setPreview(null);
      setError("");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  /* Capture foto */
  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    setPreview(dataUrl);
  };

  /* Reset & retake */
  const handleRetake = () => {
    setPreview(null);
  };

  /* Confirm — kirim foto */
  const handleConfirm = async () => {
    if (!preview) return;
    setProcessing(true);
    try {
      const res = await fetch(preview);
      const blob = await res.blob();
      const file = new File([blob], `photo-${Date.now()}.jpg`, {
        type: "image/jpeg",
      });
      await onCapture(file, preview);
      onClose();
    } catch (err) {
      console.error("[Camera] confirm error:", err);
      alert("Gagal mengirim foto");
    } finally {
      setProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="fixed left-1/2 top-1/2 z-[70] flex w-full max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black text-white">
              <Camera size={14} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">Ambil Foto</p>
              <p className="text-[10px] text-gray-500">
                {preview ? "Review & kirim" : "Ambil foto dari kamera"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-900"
          >
            <X size={14} />
          </button>
        </div>

        {/* Camera viewport */}
        <div className="relative aspect-square w-full bg-black">
          {error ? (
            <div className="flex h-full items-center justify-center px-6 text-center">
              <p className="text-xs text-white/80">{error}</p>
            </div>
          ) : preview ? (
            <img
              src={preview}
              alt="Preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center justify-center gap-3 border-t border-gray-100 bg-white px-4 py-4">
          {preview ? (
            <>
              <button
                onClick={handleRetake}
                disabled={processing}
                className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                <RefreshCw size={13} />
                Ambil Ulang
              </button>
              <button
                onClick={handleConfirm}
                disabled={processing}
                className="flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {processing ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Check size={13} />
                )}
                Kirim Foto
              </button>
            </>
          ) : (
            <button
              onClick={handleCapture}
              disabled={!!error}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-black text-white ring-4 ring-gray-200 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
            >
              <Camera size={22} />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
