export type RemoveBgProgress = {
  stage: "loading" | "processing" | "done";
  percent?: number;
};

export async function removeBackground(
  file: File,
  onProgress?: (p: RemoveBgProgress) => void
): Promise<Blob> {
  onProgress?.({ stage: "loading", percent: 0 });

  const { removeBackground: removeBg } = await import(
    "@imgly/background-removal"
  );

  try {
    const resultBlob = await removeBg(file, {
      progress: (key, current, total) => {
        const percent = Math.round((current / total) * 100);
        onProgress?.({ stage: "loading", percent });
      },
    });

    onProgress?.({ stage: "done" });
    return resultBlob;
  } catch (err) {
    console.error("[removeBg] error:", err);
    throw new Error("Gagal menghapus background. Coba gambar lain.");
  }
}

export async function urlToFile(
  url: string,
  filename = "image.png"
): Promise<File> {
  const res = await fetch(url);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type });
}

export function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}