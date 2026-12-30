<div align="center">

# SISTEM PENCARIAN LITERATUR JURNAL TERINTEGRASI / LEEYAH

<img src="assets/banner.svg" alt="Leeyah AI" width="100%">

**Cari jurnal · Tulis catatan · Hubungkan ide · Kerjakan bersama**

### 🌐 [Akses Leeyah AI → leeyah.my.id](https://leeyah.my.id)

![Next.js](https://img.shields.io/badge/Next.js-16-000?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-000?style=flat-square&logo=typescript)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-v4-000?style=flat-square&logo=tailwindcss)
![Supabase](https://img.shields.io/badge/Supabase-000?style=flat-square&logo=supabase)

[Tentang](#-tentang) · [Fitur](#-fitur) · [Alur](#-alur-riset) · [Mulai](#-mulai) · [Teknologi](#-teknologi) · [Tim](#-kelompok-4)

</div>

---

## ◼ Tentang

**Leeyah AI** adalah platform riset dan manajemen pengetahuan berbasis web. Pencarian jurnal, penulisan catatan, visualisasi graph, dan kolaborasi berada dalam satu workspace, untuk mahasiswa, siswa, dan institusi.

> Dari satu kata kunci, menjadi catatan, lalu menjadi peta pengetahuan.

## ◼ Fitur

| | Fitur | Yang dilakukan |
|:-:|---|---|
| 🔎 | **Pencarian Jurnal** | Mencari publikasi akademik lewat Crossref API |
| ✍️ | **Notebook** | Editor rich text (TipTap) dengan autosave |
| 🕸️ | **Graph** | Menautkan catatan menjadi **Buku** secara visual |
| 🤝 | **Connectivity** | Berbagi project dan berkolaborasi di graph |
| 🤖 | **Asisten Leeyah** | Memberi arahan perbaikan dan menimbang pernyataan dari konsekuensinya |
| 📄 | **Impor & Ekspor** | Dokumen PDF dan DOCX |
| 🗑️ | **Sampah** | Hapus sementara, bisa dipulihkan |

## ◼ Alur Riset

```mermaid
flowchart LR
    A[🔎 Cari jurnal] --> B[✍️ Tulis catatan]
    B --> C[🕸️ Hubungkan di Graph]
    C --> D[📚 Susun menjadi Buku]
    D --> E[🤝 Bagikan dan kolaborasi]
    F[🤖 Leeyah AI] -.membantu.-> B
    F -.membantu.-> C
```

## ◼ Mulai

```bash
git clone https://github.com/NissanEx/Leeyah.git leeyah
cd leeyah
npm install
npm run dev
```

Buat file `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# tambahkan API key untuk asisten chat
```

Buka [http://localhost:3000](http://localhost:3000), atau langsung pakai versi online di [leeyah.my.id](https://leeyah.my.id).

## ◼ Teknologi

| Lapisan | Teknologi |
|---|---|
| Framework | Next.js 16 (App Router) |
| Bahasa | TypeScript (strict) |
| Tampilan | Tailwind CSS v4 |
| Editor | TipTap v3 |
| Backend | Supabase: Auth, Postgres, Storage, Realtime |
| Hosting | Vercel |

---

## ◼ Kelompok 4

| No | Nama | NPM |
|:-:|---|---|
| 1 | Sandy Wiraabdy Pelong | 202343500591 |
| 2 | Garin Noval Arifki | 202343500600 |
| 3 | Ikhsan Nur Ramadann | 202343500617 |
| 4 | Daffa Firzatullah | 202343500592 |

---

<div align="center">

Dibuat oleh **Kelompok 4** · Repo: [@NissanEx](https://github.com/NissanEx)

</div>
