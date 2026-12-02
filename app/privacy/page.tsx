export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 text-white">
      <h1 className="text-3xl font-bold">Kebijakan Privasi</h1>
      <p className="mt-4 text-gray-400">
        Terakhir diperbarui: 5 Oktober 2026
      </p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-300">
        <section>
          <h2 className="text-lg font-semibold text-white">1. Informasi yang Kami Kumpulkan</h2>
          <p className="mt-2">
            Kami mengumpulkan informasi yang kamu berikan langsung kepada kami,
            termasuk nama, alamat email, dan data penggunaan aplikasi.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">2. Penggunaan Informasi</h2>
          <p className="mt-2">
            Kami menggunakan informasi untuk menyediakan, memelihara, dan
            meningkatkan layanan Leeyah.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">3. Keamanan Data</h2>
          <p className="mt-2">
            Kami menggunakan langkah-langkah keamanan industri untuk melindungi
            data kamu.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">4. Hubungi Kami</h2>
          <p className="mt-2">
            Pertanyaan tentang privasi:{" "}
            <a href="mailto:privacy@leeyah.my.id" className="text-blue-400 underline">
              privacy@leeyah.my.id
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}