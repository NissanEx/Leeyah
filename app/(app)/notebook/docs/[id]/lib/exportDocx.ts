"use client";

export async function exportDocx(
  html: string,
  title: string
): Promise<void> {
  try {
    const res = await fetch("/api/notebook/docs/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ html, title }),
    });

    if (!res.ok) {
      // Coba ambil pesan error dari response API (jika ada)
      let errorMsg = `HTTP ${res.status}`;
      try {
        const errorData = await res.json();
        errorMsg = errorData.error || errorData.message || errorMsg;
      } catch {
        // Abaikan jika response bukan JSON
      }
      throw new Error(`Export gagal: ${errorMsg}`);
    }

    // Berhasil, proses download
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "dokumen").replace(/[^\w\-]+/g, "_")}.docx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("[exportDocx Error]:", error);
    throw error; // Lemparkan kembali agar ditangkap oleh handleExport di DocsPage
  }
}