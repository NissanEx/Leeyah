// lib/exportPdf.ts
export function exportPdf(html: string, title: string) {
  // Buat elemen iframe tersembunyi untuk mencetak
  const iframe = document.createElement('iframe');
  iframe.style.position = 'absolute';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;

  // Tulis HTML ke dalam iframe
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title || 'Dokumen'}</title>
        <style>
          /* Styling dasar untuk PDF */
          body { 
            font-family: system-ui, -apple-system, sans-serif; 
            padding: 40px; 
            color: #1f2937; 
            line-height: 1.6;
          }
          h1, h2, h3 { color: #111827; }
          img { max-width: 100%; height: auto; }
          /* Tambahkan CSS penunjang TipTap di sini jika perlu */
        </style>
      </head>
      <body>${html}</body>
    </html>
  `);
  doc.close();

  // Tunggu gambar/aset termuat, lalu print
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    // Hapus iframe setelah selesai
    setTimeout(() => document.body.removeChild(iframe), 1000);
  }, 500);
}