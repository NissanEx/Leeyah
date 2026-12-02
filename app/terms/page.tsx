import Link from "next/link";

export const metadata = {
  title: "Syarat & Ketentuan — Leeyah",
  description:
    "Syarat dan ketentuan penggunaan layanan Leeyah. Baca dengan teliti sebelum menggunakan platform kami.",
};

export default function TermsPage() {
  const lastUpdated = "5 Oktober 2026";

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Navbar */}
      <header className="sticky top-0 z-10 border-b border-white/5 bg-[#0a0a0a]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/icon.svg"
              alt="Leeyah"
              className="h-7 w-auto object-contain brightness-0 invert"
            />
          </Link>

          <Link
            href="/register"
            className="rounded-lg border border-white/20 bg-white/5 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/10"
          >
            Daftar
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
        {/* Title */}
        <div className="mb-12 border-b border-white/5 pb-8">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Syarat &amp; Ketentuan
          </h1>
          <p className="mt-3 text-sm text-gray-500">
            Terakhir diperbarui: {lastUpdated}
          </p>
        </div>

        {/* Intro */}
        <section className="mb-10">
          <p className="text-[14px] leading-[1.75] text-gray-300">
            Selamat datang di Leeyah. Syarat dan Ketentuan ini
            (&quot;Ketentuan&quot;) mengatur penggunaan kamu atas platform,
            layanan, dan aplikasi Leeyah (&quot;Layanan&quot;). Dengan
            mengakses atau menggunakan Layanan, kamu setuju untuk terikat
            oleh Ketentuan ini. Jika kamu tidak setuju, mohon untuk tidak
            menggunakan Layanan.
          </p>
        </section>

        {/* Sections */}
        <Section number="1" title="Definisi">
          <p>
            <strong className="text-white">&quot;Leeyah&quot;</strong>,{" "}
            <strong className="text-white">&quot;kami&quot;</strong>, atau{" "}
            <strong className="text-white">&quot;milik kami&quot;</strong>{" "}
            merujuk pada platform Leeyah dan operatornya.
          </p>
          <p className="mt-3">
            <strong className="text-white">&quot;Pengguna&quot;</strong> atau{" "}
            <strong className="text-white">&quot;kamu&quot;</strong> merujuk
            pada individu yang mengakses atau menggunakan Layanan.
          </p>
          <p className="mt-3">
            <strong className="text-white">&quot;Konten&quot;</strong> merujuk
            pada semua data, teks, gambar, file, dan materi lain yang kamu
            unggah, buat, atau bagikan melalui Layanan.
          </p>
        </Section>

        <Section number="2" title="Akun Pengguna">
          <p>
            Untuk mengakses fitur tertentu, kamu harus membuat akun. Kamu
            bertanggung jawab untuk:
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Menjaga kerahasiaan kredensial akun kamu</li>
            <li>
              Semua aktivitas yang terjadi di bawah akun kamu, baik yang
              kamu sadari maupun tidak
            </li>
            <li>
              Memberikan informasi yang akurat, lengkap, dan terkini saat
              mendaftar
            </li>
            <li>
              Segera memberitahu kami jika ada penggunaan tidak sah atas
              akun kamu
            </li>
          </ul>
          <p className="mt-3">
            Kami berhak menangguhkan atau menutup akun kamu jika melanggar
            Ketentuan ini atau melakukan aktivitas yang merugikan pengguna
            lain atau Layanan.
          </p>
        </Section>

        <Section number="3" title="Penggunaan Layanan">
          <p>Kamu setuju untuk menggunakan Layanan hanya untuk tujuan yang sah dan tidak akan:</p>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              Melanggar hukum atau peraturan yang berlaku di yurisdiksi kamu
            </li>
            <li>
              Mengunggah konten yang melanggar hak kekayaan intelektual,
              bersifat SARA, atau melanggar kesusilaan
            </li>
            <li>
              Menyebarkan malware, virus, atau kode berbahaya lainnya
            </li>
            <li>
              Mengakses sistem atau data yang bukan milik kamu tanpa izin
            </li>
            <li>
              Menggunakan Layanan untuk spam, phishing, atau penipuan
            </li>
            <li>
              Melakukan reverse engineering, dekompilasi, atau membongkar
              kode sumber Layanan
            </li>
            <li>
              Menggunakan bot, scraper, atau alat otomatis untuk mengakses
              Layanan tanpa izin tertulis
            </li>
          </ul>
        </Section>

        <Section number="4" title="Konten Pengguna">
          <p>
            Kamu tetap memiliki hak atas Konten yang kamu unggah ke
            Layanan. Dengan mengunggah Konten, kamu memberikan kami lisensi
            non-eksklusif, worldwide, royalty-free untuk menyimpan,
            menampilkan, dan memproses Konten tersebut sebatas yang
            diperlukan untuk mengoperasikan Layanan.
          </p>
          <p className="mt-3">
            Kamu bertanggung jawab penuh atas Konten yang kamu unggah.
            Kami tidak memiliki kewajiban untuk memantau Konten, namun
            berhak menghapus Konten yang melanggar Ketentuan ini.
          </p>
        </Section>

        <Section number="5" title="Kekayaan Intelektual">
          <p>
            Semua hak kekayaan intelektual atas Layanan, termasuk tetapi
            tidak terbatas pada kode, desain, logo, merek dagang, dan
            dokumentasi, adalah milik Leeyah atau pemberi lisensinya.
            Kamu tidak diperbolehkan menggunakan hak kekayaan intelektual
            kami tanpa izin tertulis.
          </p>
        </Section>

        <Section number="6" title="Layanan Pihak Ketiga">
          <p>
            Layanan kami dapat terintegrasi dengan layanan pihak ketiga
            seperti Google, Supabase, atau layanan AI. Penggunaan layanan
            pihak ketiga tunduk pada syarat dan kebijakan masing-masing
            penyedia. Kami tidak bertanggung jawab atas praktik atau
            konten pihak ketiga.
          </p>
        </Section>

        <Section number="7" title="Ketersediaan Layanan">
          <p>
            Kami berusaha menjaga Layanan tetap tersedia 24/7, namun tidak
            menjamin ketersediaan tanpa gangguan. Layanan dapat dihentikan
            sementara untuk pemeliharaan, pembaruan, atau alasan teknis
            lainnya tanpa pemberitahuan sebelumnya.
          </p>
        </Section>

        <Section number="8" title="Penafian Jaminan">
          <p>
            Layanan disediakan &quot;sebagaimana adanya&quot; dan
            &quot;sebagaimana tersedia&quot; tanpa jaminan apapun, baik
            tersurat maupun tersirat. Kami tidak menjamin bahwa:
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Layanan akan bebas dari kesalahan atau bug</li>
            <li>Hasil dari penggunaan Layanan akan akurat atau dapat diandalkan</li>
            <li>Kualitas produk atau informasi yang diperoleh akan memenuhi harapan kamu</li>
          </ul>
        </Section>

        <Section number="9" title="Batasan Tanggung Jawab">
          <p>
            Sejauh diizinkan oleh hukum, Leeyah tidak bertanggung jawab
            atas kerugian tidak langsung, insidental, khusus, konsekuensial,
            atau hukuman, termasuk kehilangan keuntungan, data, atau
            penggunaan, yang timbul dari atau terkait dengan penggunaan
            Layanan kamu.
          </p>
        </Section>

        <Section number="10" title="Penghentian">
          <p>
            Kami dapat menangguhkan atau menghentikan akses kamu ke
            Layanan kapan saja, dengan atau tanpa alasan, dengan atau
            tanpa pemberitahuan. Kamu juga dapat berhenti menggunakan
            Layanan kapan saja dengan menghapus akun kamu.
          </p>
        </Section>

        <Section number="11" title="Perubahan Ketentuan">
          <p>
            Kami dapat mengubah Ketentuan ini dari waktu ke waktu. Jika
            ada perubahan material, kami akan memberitahu kamu melalui
            email atau notifikasi di dalam aplikasi. Penggunaan Layanan
            setelah perubahan berarti kamu menerima Ketentuan yang baru.
          </p>
        </Section>

        <Section number="12" title="Hukum yang Berlaku">
          <p>
            Ketentuan ini diatur oleh dan ditafsirkan sesuai dengan hukum
            Republik Indonesia. Setiap sengketa yang timbul akan
            diselesaikan melalui pengadilan yang berwenang di Indonesia.
          </p>
        </Section>

        <Section number="13" title="Hubungi Kami">
          <p>
            Jika kamu memiliki pertanyaan tentang Ketentuan ini, hubungi
            kami di:
          </p>
          <p className="mt-3 rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3 font-mono text-[13px] text-gray-300">
            Email:{" "}
            <a
              href="mailto:legal@leeyah.my.id"
              className="text-blue-400 underline-offset-2 hover:underline"
            >
              legal@leeyah.my.id
            </a>
          </p>
        </Section>

        {/* Footer */}
        <div className="mt-16 border-t border-white/5 pt-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-[11px] text-gray-500">
              Dengan menggunakan Leeyah, kamu menyetujui Syarat &amp;
              Ketentuan ini.
            </p>

            <div className="flex items-center gap-4 text-[12px]">
              <Link
                href="/privacy"
                className="text-gray-400 transition-colors hover:text-white"
              >
                Kebijakan Privasi
              </Link>
              <Link
                href="/register"
                className="text-gray-400 transition-colors hover:text-white"
              >
                Daftar
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ============================================================
   SECTION COMPONENT
   ============================================================ */
function Section({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-10 scroll-mt-20">
      <h2 className="mb-4 flex items-baseline gap-3 text-xl font-semibold tracking-tight text-white">
        <span className="text-[14px] font-mono text-gray-600">{number}.</span>
        {title}
      </h2>
      <div className="space-y-2 text-[14px] leading-[1.75] text-gray-300">
        {children}
      </div>
    </section>
  );
}