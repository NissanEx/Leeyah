export type Step = {
  number: string;
  title: string;
  body: string;
};

export type Article = {
  title: string;
  description: string;
  steps: Step[];
};

export const ARTICLES: Record<string, Article> = {
  /* ============================================================
     GETTING STARTED
     ============================================================ */
  g1: {
    title: "How do I create a Leeyah account?",
    description:
      "Sign up for Leeyah and set up your profile in under two minutes.",
    steps: [
      { number: "01", title: "Buka halaman signup", body: "Kunjungi leeyah.com dan klik tombol Sign Up di kanan atas. Kamu bisa daftar lewat email atau akun Google." },
      { number: "02", title: "Isi email dan password", body: "Masukkan email aktif dan password minimal 8 karakter. Klik Create Account." },
      { number: "03", title: "Verifikasi email", body: "Cek inbox kamu untuk email verifikasi dari Leeyah. Klik link verifikasi di dalam email." },
      { number: "04", title: "Lengkapi profil", body: "Tambahkan nama lengkap dan foto profil. Ini akan tampil di Communities dan saat chat dengan koneksi kamu." },
      { number: "05", title: "Mulai jelajahi", body: "Kamu diarahkan ke Dashboard. Dari sini kamu bisa explore Communities, Notebook, dan fitur lainnya." },
    ],
  },
  g2: {
    title: "What is Leeyah and what can I do with it?",
    description:
      "Overview singkat tentang platform Leeyah dan fitur utamanya.",
    steps: [
      { number: "01", title: "Workspace all-in-one", body: "Leeyah menggabungkan AI, Notebook, Communities, Inbox, dan Calendar dalam satu aplikasi." },
      { number: "02", title: "Leeyah AI", body: "Chat dengan AI untuk membantu menulis, coding, riset, atau brainstorming ide." },
      { number: "03", title: "Notebook & Projects", body: "Simpan catatan, kode, dan dokumen Word/PPT dalam satu tempat. Terintegrasi dengan Terminal." },
      { number: "04", title: "Communities", body: "Join atau buat komunitas, share post, schedule event, dan berkolaborasi." },
      { number: "05", title: "Desktop Power Features", body: "Di Desktop App, kamu dapat native Terminal untuk menjalankan command langsung di PC." },
    ],
  },
  g3: {
    title: "How do I customize my profile?",
    description:
      "Update avatar, nama, dan informasi lain yang tampil ke koneksi kamu.",
    steps: [
      { number: "01", title: "Buka Profile", body: "Klik avatar kamu di kanan atas sidebar, lalu pilih Profile." },
      { number: "02", title: "Ubah avatar", body: "Klik foto profil, pilih foto baru. Format JPG/PNG maksimal 5MB." },
      { number: "03", title: "Update info", body: "Isi nama lengkap, username, dan bio. Ini akan tampil saat user lain connect dengan kamu." },
      { number: "04", title: "Simpan", body: "Klik Save. Perubahan langsung diterapkan ke seluruh aplikasi." },
    ],
  },
  g4: {
    title: "How do I connect with other users?",
    description:
      "Bangun network di Leeyah dengan mengirim connection request.",
    steps: [
      { number: "01", title: "Buka Connectivity", body: "Dari sidebar klik Connectivity. Kamu akan lihat graph view dari network kamu." },
      { number: "02", title: "Cari user", body: "Klik tombol Add Connection atau search user berdasarkan username." },
      { number: "03", title: "Kirim request", body: "Klik Connect di profil user. Mereka akan dapat notifikasi." },
      { number: "04", title: "Tunggu accept", body: "Setelah mereka terima, kalian bisa chat dan share notes lewat Inbox." },
    ],
  },
  g5: {
    title: "What is the Dashboard and how do I use it?",
    description:
      "Dashboard adalah halaman utama setelah login — pusat semua aktivitas.",
    steps: [
      { number: "01", title: "Overview aktivitas", body: "Dashboard menampilkan ringkasan: recent letters, communities, dan upcoming events." },
      { number: "02", title: "Quick actions", body: "Gunakan shortcut untuk langsung ke fitur yang sering dipakai — AI, Notebook, atau Inbox." },
      { number: "03", title: "Navigasi sidebar", body: "Semua fitur bisa diakses dari sidebar kiri. Klik logo Leeyah untuk balik ke Dashboard." },
      { number: "04", title: "Notifications", body: "Badge di icon bell menunjukkan notifikasi baru — connection requests, community updates, dll." },
    ],
  },
  g6: {
    title: "How do I use the sidebar navigation?",
    description:
      "Sidebar kiri adalah navigasi utama untuk semua fitur Leeyah.",
    steps: [
      { number: "01", title: "Top section", body: "Berisi Leeyah AI, Connectivity, dan Notification — untuk akses cepat fitur real-time." },
      { number: "02", title: "Main section", body: "Dashboard, Inbox, Communities, Projects, Extensions, Calendar, Reports, Terminal, Help, Settings." },
      { number: "03", title: "App badge", body: "Menu dengan badge hijau 'APP' (seperti Terminal) hanya aktif di Desktop App." },
      { number: "04", title: "Bottom actions", body: "Upgrade card, logout, dan shortcut profile ada di bagian bawah sidebar." },
    ],
  },
  g7: {
    title: "How do I search across Leeyah?",
    description:
      "Gunakan search bar untuk menemukan notes, communities, atau user dengan cepat.",
    steps: [
      { number: "01", title: "Global search", body: "Klik icon search di sidebar untuk membuka global search." },
      { number: "02", title: "Scope search", body: "Pilih scope: Notes, Communities, Users, atau Letters untuk mempersempit hasil." },
      { number: "03", title: "Quick jump", body: "Tekan Ctrl+K (Cmd+K di Mac) untuk buka search bar dari mana saja." },
      { number: "04", title: "Recent items", body: "Search juga menampilkan recent items — file yang baru kamu buka." },
    ],
  },

  /* ============================================================
     LEEYAH AI
     ============================================================ */
  ai1: {
    title: "What can Leeyah AI help me with?",
    description:
      "Kenali kemampuan Leeyah AI dan use case yang paling berguna.",
    steps: [
      { number: "01", title: "Writing & editing", body: "Draft email, artikel, atau caption. AI bisa improve tone, fix grammar, dan ubah style." },
      { number: "02", title: "Coding assistance", body: "Debug, refactor, atau explain code dalam berbagai bahasa pemrograman." },
      { number: "03", title: "Research & summarize", body: "Attach PDF atau teks panjang, minta AI summarize jadi poin-poin penting." },
      { number: "04", title: "Brainstorming", body: "Idea generation untuk nama, slogan, project structure, atau solusi masalah." },
      { number: "05", title: "Translation", body: "Terjemahkan antar bahasa dengan tone yang kamu tentukan." },
    ],
  },
  ai2: {
    title: "How do I start a conversation with Leeyah AI?",
    description:
      "Mulai chat dengan AI dalam hitungan detik.",
    steps: [
      { number: "01", title: "Buka Leeyah AI", body: "Dari sidebar klik Leeyah AI. Kamu masuk ke chat interface yang fresh." },
      { number: "02", title: "Ketik prompt", body: "Klik input di bawah, ketik pertanyaan, tekan Enter. AI akan merespon langsung." },
      { number: "03", title: "Attach files (opsional)", body: "Klik icon paperclip untuk upload dokumen atau gambar yang mau dianalisis AI." },
      { number: "04", title: "Refine response", body: "Kalau jawaban kurang tepat, reply dengan detail lebih atau minta AI coba angle lain." },
      { number: "05", title: "Save to Notebook", body: "Klik icon save di pesan AI untuk simpan ke Notebook sebagai referensi." },
    ],
  },
  ai3: {
    title: "Can I attach files to my AI prompts?",
    description:
      "Upload PDF, gambar, atau teks untuk dianalisis AI.",
    steps: [
      { number: "01", title: "Format didukung", body: "PDF, TXT, MD, JPG, PNG, WEBP. Maksimal 10MB per file." },
      { number: "02", title: "Cara attach", body: "Klik icon paperclip di samping input box, pilih file dari device." },
      { number: "03", title: "Multiple files", body: "Kamu bisa attach beberapa file sekaligus untuk analisis gabungan." },
      { number: "04", title: "Hasil analisis", body: "AI akan baca file dan respond berdasarkan isinya. Cocok untuk summarize paper atau extract data." },
    ],
  },
  ai4: {
    title: "How do I save AI responses to notes?",
    description:
      "Simpan jawaban AI ke Notebook untuk referensi masa depan.",
    steps: [
      { number: "01", title: "Cari icon save", body: "Setiap pesan AI punya icon save di bawahnya (bookmark atau download)." },
      { number: "02", title: "Klik save", body: "Klik icon tersebut. Modal kecil muncul untuk pilih folder Notebook." },
      { number: "03", title: "Beri nama", body: "Edit judul note sesuai topik. AI auto-generate judul berdasarkan konten." },
      { number: "04", title: "Akses nanti", body: "Buka Notebook untuk lihat note tersimpan. Bisa diedit atau di-share ke orang lain." },
    ],
  },
  ai5: {
    title: "Is my AI conversation private?",
    description:
      "Bagaimana Leeyah menangani data percakapan AI kamu.",
    steps: [
      { number: "01", title: "Data milikmu", body: "Leeyah tidak melatih model dengan konten chat kamu. Semua tersimpan terenkripsi." },
      { number: "02", title: "Tidak ada sharing", body: "Kami tidak jual atau share konten kamu ke pihak ketiga untuk marketing." },
      { number: "03", title: "Hapus kapan saja", body: "Kamu bisa hapus individual message atau seluruh conversation kapan pun." },
      { number: "04", title: "Local option", body: "Di Desktop App, sebagian fitur AI bisa jalan lokal tanpa kirim data ke server." },
    ],
  },
  ai6: {
    title: "What are the usage limits for AI?",
    description:
      "Pahami limit harian dan cara upgrade untuk lebih banyak quota.",
    steps: [
      { number: "01", title: "Free tier", body: "User gratis dapat quota harian yang cukup untuk pemakaian normal — sekitar 50 pesan per hari." },
      { number: "02", title: "Pro tier", body: "Upgrade ke Pro untuk limit lebih tinggi, priority processing, dan akses fitur lanjutan." },
      { number: "03", title: "Reset harian", body: "Quota reset setiap 24 jam. Kalau habis, tunggu reset atau upgrade." },
      { number: "04", title: "Cek usage", body: "Lihat status quota di Settings → Plans & Billing." },
    ],
  },
  ai7: {
    title: "How do I delete my AI conversation history?",
    description:
      "Hapus percakapan AI dari sidebar untuk privasi.",
    steps: [
      { number: "01", title: "Buka chat history", body: "Di panel kiri Leeyah AI, semua percakapan lama muncul." },
      { number: "02", title: "Hover & delete", body: "Hover ke conversation, klik icon trash yang muncul." },
      { number: "03", title: "Konfirmasi", body: "Klik Delete untuk konfirmasi. Conversation langsung hilang permanen." },
      { number: "04", title: "Hapus semua", body: "Untuk bersih total, klik Settings di AI panel dan pilih Clear All History." },
    ],
  },

  /* ============================================================
     COMMUNITIES
     ============================================================ */
  c1: {
    title: "How do I create a community?",
    description:
      "Buat komunitas sendiri dan mulai invite member dalam 5 langkah.",
    steps: [
      { number: "01", title: "Go to Communities", body: "Buka Communities dari sidebar. Kamu akan landing di halaman Trending." },
      { number: "02", title: "Click Create Community", body: "Di hero banner, klik tombol Create Community. Modal form terbuka." },
      { number: "03", title: "Isi detail", body: "Enter nama, description, dan upload cover image. Pilih kategori yang paling sesuai." },
      { number: "04", title: "Pilih visibility", body: "Public (siapa saja bisa join) atau Private (invite only). Bisa diubah nanti." },
      { number: "05", title: "Submit", body: "Klik Submit. Kamu di-redirect ke community baru. Sebagai creator, kamu otomatis jadi admin." },
    ],
  },
  c2: {
    title: "How do I join a community?",
    description:
      "Join komunitas publik atau terima invite dari admin.",
    steps: [
      { number: "01", title: "Browse Communities", body: "Buka halaman Communities untuk lihat semua komunitas publik." },
      { number: "02", title: "Buka detail", body: "Klik komunitas untuk lihat deskripsi, member, dan feed-nya." },
      { number: "03", title: "Klik Join", body: "Di sidebar kanan, klik tombol Join Community." },
      { number: "04", title: "Mulai interaksi", body: "Setelah join, kamu bisa bikin post, kasih komentar, dan lihat schedule." },
    ],
  },
  c3: {
    title: "What's the difference between public and private communities?",
    description:
      "Pahami dua tipe visibility dan kapan pakai masing-masing.",
    steps: [
      { number: "01", title: "Public", body: "Siapa saja bisa temukan di Communities list, klik Join Community, dan langsung masuk." },
      { number: "02", title: "Private", body: "Hanya muncul di search kalau tahu link. Join harus lewat invite dari admin." },
      { number: "03", title: "Ubah visibility", body: "Admin bisa switch antara public/private kapan saja via Edit Community." },
      { number: "04", title: "Rekomendasi", body: "Public untuk komunitas terbuka dan branding. Private untuk team internal atau paid membership." },
    ],
  },
  c4: {
    title: "How do I leave a community?",
    description:
      "Keluar dari komunitas yang tidak lagi relevan.",
    steps: [
      { number: "01", title: "Buka community", body: "Klik komunitas yang mau kamu leave dari list Communities kamu." },
      { number: "02", title: "Klik Unsubscribe", body: "Di sidebar kanan, klik Unsubscribe (muncul kalau kamu member)." },
      { number: "03", title: "Konfirmasi", body: "Konfirmasi dialog muncul. Klik OK untuk lanjut." },
      { number: "04", title: "Efek", body: "Kamu tidak lagi lihat post baru, schedule events, atau muncul di member list." },
    ],
  },
  c5: {
    title: "How do I invite members to my community?",
    description:
      "Cara grow community kamu dan invite member baru.",
    steps: [
      { number: "01", title: "Buka community kamu", body: "Navigate dari Communities list ke community yang kamu admin." },
      { number: "02", title: "Public community", body: "Kalau public, share link dari browser ke mana saja — mereka bisa join sendiri." },
      { number: "03", title: "Private community", body: "Untuk private, kirim link ke orang yang mau kamu invite lewat chat atau email." },
      { number: "04", title: "Share via Inbox", body: "Bisa juga kirim link lewat Leeyah Inbox ke connections kamu langsung." },
    ],
  },
  c6: {
    title: "How do I change member roles (admin / moderator)?",
    description:
      "Atur siapa yang bisa manage komunitas dengan role system.",
    steps: [
      { number: "01", title: "Buka tab Members", body: "Di community page, klik tab Members." },
      { number: "02", title: "Cari member", body: "Hover ke member yang mau diubah role-nya." },
      { number: "03", title: "Dropdown role", body: "Klik dropdown role dan pilih: Member, Moderator, atau Admin." },
      { number: "04", title: "Simpan", body: "Perubahan langsung diterapkan. Member akan dapat akses sesuai role baru." },
    ],
  },
  c7: {
    title: "How do I create a post in a community?",
    description:
      "Share update, announcement, atau diskusi ke member komunitas.",
    steps: [
      { number: "01", title: "Buka Feed tab", body: "Di community page, pastikan tab Feed aktif." },
      { number: "02", title: "Klik New Post", body: "Top-right Feed section, klik tombol + New Post." },
      { number: "03", title: "Tulis post", body: "Optional title di atas, content di bawah. Ctrl/Cmd+Enter untuk submit cepat." },
      { number: "04", title: "Attach files", body: "Klik icon paperclip untuk attach gambar atau file. Max 10MB." },
      { number: "05", title: "Post", body: "Klik Post. Post muncul di atas feed dan visible ke semua member." },
    ],
  },
  c8: {
    title: "How do I schedule an event for my community?",
    description:
      "Plan meeting atau event yang sync ke calendar member.",
    steps: [
      { number: "01", title: "Buka tab Schedule", body: "Dari community page, klik Schedule. Lihat list event upcoming dan past." },
      { number: "02", title: "Klik Add Schedule", body: "Top-right, klik tombol + Add Schedule." },
      { number: "03", title: "Isi detail", body: "Title, start/end datetime, location (opsional), dan description." },
      { number: "04", title: "Create", body: "Klik Create. Event masuk ke community schedule." },
      { number: "05", title: "Auto-sync ke Calendar", body: "Event otomatis muncul di personal Calendar kamu dan semua member juga." },
    ],
  },
  c9: {
    title: "How do I delete a community?",
    description:
      "Hapus komunitas permanen — hanya admin yang bisa.",
    steps: [
      { number: "01", title: "Buka community", body: "Navigate ke community yang kamu admin." },
      { number: "02", title: "Klik Delete", body: "Di sidebar kanan, klik tombol Delete (merah)." },
      { number: "03", title: "Konfirmasi", body: "Dialog muncul minta konfirmasi. Tindakan ini tidak bisa dibatalkan." },
      { number: "04", title: "Efek", body: "Semua post, schedule, dan member hilang permanen. Event di calendar member juga terhapus." },
    ],
  },

  /* ============================================================
     NOTEBOOK
     ============================================================ */
  n1: {
    title: "How do I create a new note?",
    description:
      "Buat note baru dengan format Text, Code, atau Word/PPT.",
    steps: [
      { number: "01", title: "Buka Notebook", body: "Klik Notebook dari sidebar. Kamu lihat file dan folder kamu." },
      { number: "02", title: "Klik tombol +", body: "Di atas Notebook tree, klik icon + untuk buka dropdown format." },
      { number: "03", title: "Pilih format", body: "Text (catatan biasa), Code (Notepad), atau Word/PPT (dokumen)." },
      { number: "04", title: "Mulai nulis", body: "Editor terbuka dengan template. Note auto-save saat kamu ngetik." },
      { number: "05", title: "Organize", body: "Drag & drop note ke folder untuk rapi. Gunakan search box untuk cari cepat." },
    ],
  },
  n2: {
    title: "How do I organize notes into folders?",
    description:
      "Susun note dalam struktur folder seperti file manager.",
    steps: [
      { number: "01", title: "Buat folder", body: "Klik icon FolderPlus di toolbar Notebook. Beri nama folder." },
      { number: "02", title: "Drag & drop", body: "Tarik note ke folder tujuan. Note otomatis pindah." },
      { number: "03", title: "Nested folders", body: "Bisa bikin subfolder di dalam folder. Tidak ada limit kedalaman." },
      { number: "04", title: "Rename", body: "Right-click folder atau note → Rename untuk ubah nama." },
    ],
  },
  n3: {
    title: "How do I import files into my notebook?",
    description:
      "Upload file dari komputer atau copy folder ke Notebook.",
    steps: [
      { number: "01", title: "Klik Import", body: "Di Notebook toolbar, klik icon upload (panah ke atas) atau FolderPlus." },
      { number: "02", title: "Pilih tipe import", body: "File (upload 1+ file) atau Folder (copy seluruh folder)." },
      { number: "03", title: "Pilih dari device", body: "File dialog terbuka. Pilih file/folder yang mau di-import." },
      { number: "04", title: "Tunggu proses", body: "Import berjalan di background. File muncul di Notebook tree setelah selesai." },
    ],
  },
  n4: {
    title: "How do I share a note with a collaborator?",
    description:
      "Bagikan note ke connection kamu dengan akses edit.",
    steps: [
      { number: "01", title: "Buka note", body: "Klik note yang mau di-share dari Notebook tree." },
      { number: "02", title: "Klik Share", body: "Di toolbar atas, klik icon Share atau user-plus." },
      { number: "03", title: "Pilih collaborator", body: "Search connection kamu, klik untuk tambah sebagai collaborator." },
      { number: "04", title: "Kirim invite", body: "Collaborator dapat notifikasi. Setelah accept, mereka bisa lihat & edit note." },
    ],
  },
  n5: {
    title: "How do I restore a deleted note?",
    description:
      "Kembalikan note yang sengaja atau tidak sengaja dihapus.",
    steps: [
      { number: "01", title: "Buka Trash", body: "Di Notebook sidebar, klik folder Trash. Semua note terhapus masuk sini." },
      { number: "02", title: "Cari note", body: "Gunakan search atau scroll untuk temukan note." },
      { number: "03", title: "Restore", body: "Right-click note → Restore. Note kembali ke lokasi asalnya." },
      { number: "04", title: "Auto-hapus", body: "Note di Trash otomatis dihapus permanen setelah 30 hari." },
    ],
  },
  n6: {
    title: "How do I use the code Notepad?",
    description:
      "Tulis dan save code snippet dengan syntax highlighting.",
    steps: [
      { number: "01", title: "Buka Code note", body: "Di Notebook, klik + dan pilih Code. Notepad editor terbuka." },
      { number: "02", title: "Pilih language", body: "Pilih dari JavaScript, TypeScript, Python, HTML, CSS, atau plain text." },
      { number: "03", title: "Tulis code", body: "Ketik atau paste code. Line number muncul di kiri untuk referensi." },
      { number: "04", title: "Save & share", body: "Auto-save. Share code note via Inbox — penerima bisa buka di Notepad mereka." },
    ],
  },
  n7: {
    title: "What file formats are supported in Notepad?",
    description:
      "Format file yang bisa dibuka dan diedit di Notepad.",
    steps: [
      { number: "01", title: "Code formats", body: ".js, .jsx, .ts, .tsx, .py, .rb, .go, .rs, .java, .c, .cpp, .php, .sh" },
      { number: "02", title: "Web formats", body: ".html, .css, .scss, .json, .xml, .yaml, .yml" },
      { number: "03", title: "Docs & text", body: ".txt, .md, .log, .csv" },
      { number: "04", title: "Auto-detect", body: "Notepad auto-detect bahasa berdasarkan extension file." },
    ],
  },
  n8: {
    title: "How do I create Word / PPT documents?",
    description:
      "Buat dokumen Word atau presentasi langsung di Notebook.",
    steps: [
      { number: "01", title: "Buat note baru", body: "Klik + di Notebook dan pilih Word atau PPT." },
      { number: "02", title: "Editor terbuka", body: "Toolbar muncul dengan formatting: bold, italic, list, heading, dsb." },
      { number: "03", title: "Untuk PPT", body: "Setiap halaman baru = slide baru. Atur layout dari sidebar kanan." },
      { number: "04", title: "Export", body: "Klik File → Export untuk download sebagai .docx atau .pptx." },
      { number: "05", title: "Share", body: "Attach note Word/PPT ke letter lewat Inbox — penerima bisa edit atau download." },
    ],
  },

  /* ============================================================
     INBOX
     ============================================================ */
  i1: {
    title: "How do I send a letter to someone?",
    description:
      "Kirim surat ke connection kamu lewat Inbox.",
    steps: [
      { number: "01", title: "Buka Inbox", body: "Klik Inbox dari sidebar. Kamu lihat received dan sent letters." },
      { number: "02", title: "Klik Compose", body: "Top-right Inbox header, klik icon + untuk buka New Message modal." },
      { number: "03", title: "Pilih penerima", body: "Ketik nama di field To. Hanya connection kamu yang muncul." },
      { number: "04", title: "Tulis isi", body: "Isi subject (opsional) dan body. Format text pakai bold, italic, list." },
      { number: "05", title: "Attach files", body: "Klik paperclip untuk upload file ATAU klik Notebook untuk attach note." },
      { number: "06", title: "Kirim", body: "Klik Send. Letter langsung muncul di Inbox penerima." },
    ],
  },
  i2: {
    title: "How do I attach files to a letter?",
    description:
      "Upload file atau note dari Notebook ke letter.",
    steps: [
      { number: "01", title: "Compose letter", body: "Klik Compose untuk buka form surat baru." },
      { number: "02", title: "Scroll ke Lampiran", body: "Di bagian bawah form, kamu lihat section Lampiran." },
      { number: "03", title: "Pilih Upload atau Notebook", body: "Upload = dari device. Notebook = dari note kamu." },
      { number: "04", title: "Tambah & kirim", body: "Attach file, dan klik Send saat sudah siap." },
    ],
  },
  i3: {
    title: "What's the difference between Inbox and Sent?",
    description:
      "Pahami tab Inbox dan Sent di letter system.",
    steps: [
      { number: "01", title: "Inbox tab", body: "Semua letter yang kamu terima dari orang lain." },
      { number: "02", title: "Sent tab", body: "Semua letter yang kamu kirim ke orang lain." },
      { number: "03", title: "All tab", body: "Gabungan semua letter — baik masuk maupun keluar." },
      { number: "04", title: "Unread badge", body: "Letter yang belum dibaca muncul bold dengan indikator unread." },
    ],
  },
  i4: {
    title: "How do I star or archive a letter?",
    description:
      "Tandai letter penting dengan star atau archive.",
    steps: [
      { number: "01", title: "Star letter", body: "Klik icon bintang di letter — baik di list atau saat baca." },
      { number: "02", title: "Lihat starred", body: "Starred letter muncul di filter khusus di sidebar." },
      { number: "03", title: "Archive", body: "Klik icon archive di top bar letter view untuk arsip." },
      { number: "04", title: "Unarchive", body: "Buka folder Archive untuk kembalikan letter ke Inbox." },
    ],
  },
  i5: {
    title: "What file types can I attach?",
    description:
      "Format file yang didukung untuk attachment letter.",
    steps: [
      { number: "01", title: "Dokumen", body: "PDF, DOCX, DOC, XLSX, XLS, PPTX, PPT, TXT, MD — max 10MB each." },
      { number: "02", title: "Gambar", body: "JPG, JPEG, PNG, GIF, WEBP, SVG didukung." },
      { number: "03", title: "Arsip", body: "ZIP dan RAR untuk bundle beberapa file." },
      { number: "04", title: "Notebook notes", body: "Selain file, kamu bisa attach note Word/PPT/Code dari Notebook." },
      { number: "05", title: "Size limit", body: "Setiap file max 10MB. Untuk lebih besar, kompres dulu." },
    ],
  },
  i6: {
    title: "How do I attach a note from my Notebook?",
    description:
      "Share note langsung lewat letter tanpa download.",
    steps: [
      { number: "01", title: "Compose letter", body: "Buka form new letter lewat Compose." },
      { number: "02", title: "Pilih tab Notebook", body: "Di section Lampiran, klik tab Notebook." },
      { number: "03", title: "Cari note", body: "Search atau filter berdasarkan tipe (Word/PPT/Code)." },
      { number: "04", title: "Tambah note", body: "Klik note untuk tambah sebagai attachment. Muncul di list." },
      { number: "05", title: "Kirim", body: "Penerima akan bisa buka note langsung di Notebook mereka." },
    ],
  },
  i7: {
    title: "How do I download all attachments at once?",
    description:
      "Download semua file dari letter sekaligus.",
    steps: [
      { number: "01", title: "Buka letter", body: "Klik letter yang punya multiple attachments." },
      { number: "02", title: "Klik Download All", body: "Di atas list attachments, klik tombol Download All." },
      { number: "03", title: "Tunggu download", body: "Setiap file didownload dengan delay kecil supaya browser tidak block." },
      { number: "04", title: "Cek folder Downloads", body: "Semua file masuk ke default Downloads folder browser." },
    ],
  },

  /* ============================================================
     CONNECTIVITY
     ============================================================ */
  cn1: {
    title: "How do I add a new connection?",
    description:
      "Kirim connection request untuk build network kamu.",
    steps: [
      { number: "01", title: "Buka Connectivity", body: "Dari sidebar klik Connectivity untuk lihat network graph." },
      { number: "02", title: "Cari user", body: "Klik Add Connection atau search berdasarkan username." },
      { number: "03", title: "Kirim request", body: "Buka profil user dan klik tombol Connect." },
      { number: "04", title: "Tunggu accept", body: "Setelah mereka accept, koneksi aktif dan kalian bisa chat." },
    ],
  },
  cn2: {
    title: "What is the connection graph view?",
    description:
      "Visualisasi network kamu dengan node dan edges.",
    steps: [
      { number: "01", title: "Node = user", body: "Setiap lingkaran merepresentasikan satu user — termasuk kamu di tengah." },
      { number: "02", title: "Edge = connection", body: "Garis antar node menunjukkan hubungan — solid untuk accepted, dashed untuk pending." },
      { number: "03", title: "Drag node", body: "Kamu bisa drag node untuk atur layout graph. Posisi tersimpan otomatis." },
      { number: "04", title: "Klik node", body: "Klik node untuk lihat profil dan mulai chat atau kirim letter." },
    ],
  },
  cn3: {
    title: "How do I remove a connection?",
    description:
      "Putuskan koneksi dengan user lain.",
    steps: [
      { number: "01", title: "Buka profil user", body: "Klik node mereka di graph atau cari dari list Connections." },
      { number: "02", title: "Klik Remove", body: "Tombol Remove/Disconnect ada di profil mereka." },
      { number: "03", title: "Konfirmasi", body: "Dialog konfirmasi muncul. Klik OK untuk lanjut." },
      { number: "04", title: "Efek", body: "Kamu tidak bisa lagi kirim letter atau chat dengan mereka sampai connect lagi." },
    ],
  },
  cn4: {
    title: "How do I accept or reject requests?",
    description:
      "Manage connection request yang masuk.",
    steps: [
      { number: "01", title: "Buka Notification", body: "Badge merah di icon bell menunjukkan request baru." },
      { number: "02", title: "Lihat request", body: "Klik notification untuk lihat daftar pending requests." },
      { number: "03", title: "Accept atau Reject", body: "Setiap request punya dua tombol. Accept = connect, Reject = tolak." },
      { number: "04", title: "Lihat graf", body: "Setelah accept, node user baru muncul di connectivity graph kamu." },
    ],
  },
  cn5: {
    title: "How do I send a direct message?",
    description:
      "Chat real-time dengan connection kamu.",
    steps: [
      { number: "01", title: "Buka Connectivity", body: "Dari sidebar, klik Connectivity." },
      { number: "02", title: "Pilih user", body: "Klik user dari list connections atau node di graph." },
      { number: "03", title: "Ketik pesan", body: "Input di bawah chat box. Enter untuk kirim." },
      { number: "04", title: "Real-time", body: "Pesan langsung muncul di chat user tanpa perlu refresh." },
    ],
  },
  cn6: {
    title: "Can I share notes in chat?",
    description:
      "Bagikan note Notebook langsung di conversation.",
    steps: [
      { number: "01", title: "Buka chat", body: "Klik user di Connectivity untuk buka chat panel." },
      { number: "02", title: "Klik icon note", body: "Di toolbar chat, klik icon note untuk buka note picker." },
      { number: "03", title: "Pilih note", body: "Cari dan klik note. Note muncul sebagai preview di chat." },
      { number: "04", title: "Terima note", body: "Penerima bisa klik preview untuk buka note di Notebook mereka sendiri." },
    ],
  },
  cn7: {
    title: "How do I share images in chat?",
    description:
      "Kirim gambar di chat dengan cepat.",
    steps: [
      { number: "01", title: "Buka chat", body: "Klik user untuk buka chat panel." },
      { number: "02", title: "Klik icon image", body: "Di toolbar, klik icon gambar/photo." },
      { number: "03", title: "Pilih gambar", body: "Upload atau drag-drop gambar dari device." },
      { number: "04", title: "Kirim", body: "Gambar tampil inline di chat. Klik untuk full view." },
    ],
  },

  /* ============================================================
     CALENDAR
     ============================================================ */
  cal1: {
    title: "How do I create a calendar event?",
    description:
      "Tambah event personal ke calendar mingguan kamu.",
    steps: [
      { number: "01", title: "Buka Calendar", body: "Klik Calendar dari sidebar. Kamu lihat view mingguan." },
      { number: "02", title: "Klik slot waktu", body: "Klik di grid untuk buat event pada waktu itu — atau klik + New di atas." },
      { number: "03", title: "Isi detail", body: "Title, start/end time, description (opsional), location (opsional)." },
      { number: "04", title: "Pilih kategori & warna", body: "Event, Meeting, atau Task. Pilih warna untuk grouping visual." },
      { number: "05", title: "Save", body: "Klik Create. Event langsung muncul di calendar." },
    ],
  },
  cal2: {
    title: "How do I edit or delete an event?",
    description:
      "Ubah atau hapus event yang sudah ada.",
    steps: [
      { number: "01", title: "Klik event", body: "Klik block event di calendar untuk buka modal edit." },
      { number: "02", title: "Edit fields", body: "Ubah title, time, description, atau color sesuai kebutuhan." },
      { number: "03", title: "Save", body: "Klik Save Changes. Event langsung updated." },
      { number: "04", title: "Delete", body: "Untuk hapus, klik icon trash di modal edit, lalu konfirmasi." },
    ],
  },
  cal3: {
    title: "Can I change the view to day/week/month?",
    description:
      "Toggle antara tiga mode view calendar.",
    steps: [
      { number: "01", title: "Toggle di atas", body: "Di atas calendar, ada toggle Day / Week / Month." },
      { number: "02", title: "Day view", body: "Fokus ke satu hari — bagus untuk time blocking detail." },
      { number: "03", title: "Week view", body: "Default view — lihat seminggu sekaligus dengan time slots." },
      { number: "04", title: "Month view", body: "Overview sebulan — cocok untuk planning jangka menengah." },
    ],
  },
  cal4: {
    title: "How do community schedules sync with my calendar?",
    description:
      "Event komunitas otomatis muncul di calendar pribadi kamu.",
    steps: [
      { number: "01", title: "Join community", body: "Saat kamu join komunitas, kamu otomatis eligible terima scheduled events." },
      { number: "02", title: "Auto-sync", body: "Event yang dibuat admin komunitas muncul di calendar kamu otomatis." },
      { number: "03", title: "Visual style", body: "Event komunitas tampil biru dengan kategori 'meeting' supaya beda dari personal events." },
      { number: "04", title: "Leave untuk stop", body: "Kalau leave community, event mereka hilang dari calendar di refresh berikutnya." },
    ],
  },
  cal5: {
    title: "How do I see events from my communities?",
    description:
      "Filter calendar untuk lihat event komunitas spesifik.",
    steps: [
      { number: "01", title: "Semua event by default", body: "Secara default, semua event (personal + komunitas) muncul di calendar." },
      { number: "02", title: "Filter kategori", body: "Klik tombol Filter di atas untuk filter berdasarkan Meeting / Event / Task." },
      { number: "03", title: "Buka community", body: "Untuk lihat event spesifik komunitas, buka community page dan klik tab Schedule." },
      { number: "04", title: "Add ke calendar", body: "Event dari Schedule sudah otomatis muncul di calendar kamu." },
    ],
  },

  /* ============================================================
     TERMINAL
     ============================================================ */
  t1: {
    title: "What is the Leeyah Terminal?",
    description:
      "Native shell embedded di Desktop App untuk run command di PC kamu.",
    steps: [
      { number: "01", title: "Native shell access", body: "Terminal memberi live shell di komputer kamu — sama seperti terminal Linux/macOS biasa." },
      { number: "02", title: "Desktop-only", body: "Terminal hanya jalan di Leeyah Desktop App. Di browser, muncul mode Web Only." },
      { number: "03", title: "Run any command", body: "ls, cd, git, npm, python, node, curl — semua command yang didukung system." },
      { number: "04", title: "Folder integration", body: "Klik folder di Notebook tree untuk ubah working directory terminal ke folder itu." },
      { number: "05", title: "Persistent CWD", body: "Terminal ingat current directory antar command, jadi cd lalu ls bekerja normal." },
    ],
  },
  t2: {
    title: "Why can I only use Terminal in the Desktop App?",
    description:
      "Alasan teknis Terminal butuh native environment.",
    steps: [
      { number: "01", title: "Browser sandbox", body: "Browser tidak izinkan akses filesystem atau spawn process untuk alasan keamanan." },
      { number: "02", title: "Electron native bridge", body: "Desktop App pakai Electron yang bisa spawn child process via Node.js." },
      { number: "03", title: "Security by design", body: "Batasan ini melindungi user dari command berbahaya di web preview." },
      { number: "04", title: "Install Desktop App", body: "Download Desktop App dari leeyah.com/download untuk akses Terminal dan fitur native lain." },
    ],
  },
  t3: {
    title: "How do I navigate folders in Terminal?",
    description:
      "Movement dasar di filesystem via Terminal.",
    steps: [
      { number: "01", title: "Lihat posisi kamu", body: "Ketik pwd + Enter untuk print current working directory." },
      { number: "02", title: "List files", body: "Ketik ls untuk lihat isi folder. ls -la untuk detail + hidden files." },
      { number: "03", title: "Change directory", body: "cd <folder> untuk masuk. cd .. naik satu level." },
      { number: "04", title: "Absolute paths", body: "Bisa langsung: cd /home/user/Projects atau cd ~/Downloads." },
      { number: "05", title: "Jump dari Notebook", body: "Klik folder di Notebook tree, Terminal otomatis cd ke sana." },
    ],
  },
  t4: {
    title: "How do I run commands like ls, git, npm?",
    description:
      "Jalankan command umum untuk development.",
    steps: [
      { number: "01", title: "Basic commands", body: "ls, pwd, mkdir, rm, mv, cp — semua command Unix standar bekerja." },
      { number: "02", title: "Git", body: "git status, git add, git commit, git push — seperti biasa. Login credentials di-handle OS." },
      { number: "03", title: "npm / node", body: "npm install, npm run dev, node script.js — semua berjalan normal." },
      { number: "04", title: "Long-running", body: "Command seperti npm run dev akan terus jalan. Klik tombol Stop atau Ctrl+C di terminal." },
      { number: "05", title: "Output real-time", body: "stdout dan stderr muncul live. Scroll untuk lihat history." },
    ],
  },
  t5: {
    title: "Why is my Terminal command failing?",
    description:
      "Troubleshoot error umum di Terminal.",
    steps: [
      { number: "01", title: "Exit code 254", body: "Sering berarti PATH kosong — restart app atau reinstall Desktop App versi terbaru." },
      { number: "02", title: "Command not found", body: "Tool tidak terinstall atau tidak di PATH. Coba which <command> untuk cek." },
      { number: "03", title: "Permission denied", body: "Coba sudo untuk command yang butuh akses root (hati-hati!)." },
      { number: "04", title: "Wrong directory", body: "Cek pwd. Kalau salah, cd ke folder yang benar dulu." },
    ],
  },
  t6: {
    title: "Why is my Terminal showing wrong directory?",
    description:
      "Fix masalah Terminal tidak di folder yang benar.",
    steps: [
      { number: "01", title: "Cek pwd", body: "Ketik pwd untuk lihat current directory." },
      { number: "02", title: "cd manual", body: "Ketik cd /path/yang/benar untuk pindah ke folder yang kamu mau." },
      { number: "03", title: "Klik folder", body: "Alternatif: klik folder di Notebook tree — Terminal auto-cd ke situ." },
      { number: "04", title: "Restart Terminal", body: "Kalau masih bermasalah, klik tombol Clear atau restart Desktop App." },
    ],
  },

  /* ============================================================
     REPORTS
     ============================================================ */
  r1: {
    title: "What metrics are available in Reports?",
    description:
      "Overview metrics yang bisa kamu track di Reports.",
    steps: [
      { number: "01", title: "Activity metrics", body: "Jumlah post, letter, dan AI conversation per periode waktu." },
      { number: "02", title: "Community metrics", body: "Member growth, engagement rate, dan popular posts." },
      { number: "03", title: "Notebook metrics", body: "Jumlah note, storage used, dan top folder." },
      { number: "04", title: "Custom range", body: "Pilih date range untuk analisis periode tertentu." },
    ],
  },
  r2: {
    title: "How do I export a report?",
    description:
      "Download report untuk analisis eksternal.",
    steps: [
      { number: "01", title: "Pilih periode", body: "Set date range di Reports page sesuai data yang mau di-export." },
      { number: "02", title: "Klik Export", body: "Di toolbar Reports, klik tombol Export." },
      { number: "03", title: "Pilih format", body: "CSV untuk spreadsheet, PDF untuk report siap share." },
      { number: "04", title: "Download", body: "File langsung didownload ke folder Downloads kamu." },
    ],
  },
  r3: {
    title: "How do I filter reports by date range?",
    description:
      "Persempit laporan ke rentang waktu spesifik.",
    steps: [
      { number: "01", title: "Buka date picker", body: "Klik tombol date di atas Report untuk buka calendar picker." },
      { number: "02", title: "Pilih range", body: "Klik tanggal mulai dan tanggal akhir. Bisa juga pilih preset (Last 7d, Last 30d, This Year)." },
      { number: "03", title: "Apply", body: "Klik Apply. Reports langsung update dengan data periode tersebut." },
      { number: "04", title: "Reset", body: "Klik Clear untuk kembali ke default range." },
    ],
  },

  /* ============================================================
     SETTINGS
     ============================================================ */
  s1: {
    title: "How do I change my password?",
    description:
      "Update password akun Leeyah kamu.",
    steps: [
      { number: "01", title: "Buka Settings", body: "Klik Settings dari sidebar paling bawah." },
      { number: "02", title: "Ke Security", body: "Pilih tab Security di Settings page." },
      { number: "03", title: "Change Password", body: "Klik Change Password. Masukkan current password, lalu new password dua kali." },
      { number: "04", title: "Konfirmasi", body: "Klik Save. Password baru aktif langsung di semua device kecuali yang ini." },
    ],
  },
  s2: {
    title: "How do I update my email or avatar?",
    description:
      "Ganti email dan foto profil kamu.",
    steps: [
      { number: "01", title: "Buka Profile", body: "Klik avatar kamu di sidebar, pilih Profile." },
      { number: "02", title: "Update email", body: "Di tab Account, ubah email. Perlu verifikasi via link yang dikirim ke email baru." },
      { number: "03", title: "Update avatar", body: "Klik foto profil, upload foto baru. Format JPG/PNG max 5MB." },
      { number: "04", title: "Save", body: "Klik Save Changes. Update diterapkan ke seluruh aplikasi." },
    ],
  },
  s3: {
    title: "How do I delete my account?",
    description:
      "Hapus akun Leeyah permanen — tidak bisa dibatalkan.",
    steps: [
      { number: "01", title: "Backup dulu", body: "Export notes dan letters penting sebelum lanjut." },
      { number: "02", title: "Buka Settings", body: "Settings → Account → Danger Zone." },
      { number: "03", title: "Klik Delete Account", body: "Konfirmasi dengan ketik username kamu untuk verifikasi." },
      { number: "04", title: "Konfirmasi final", body: "Klik Delete permanently. Semua data (notes, letters, community) akan dihapus dalam 30 hari." },
    ],
  },
  s4: {
    title: "How do I manage notification preferences?",
    description:
      "Atur notification apa yang mau kamu terima.",
    steps: [
      { number: "01", title: "Buka Settings", body: "Settings → Notifications." },
      { number: "02", title: "Toggle kategori", body: "Aktif/matikan per kategori: Connections, Communities, Inbox, AI, System." },
      { number: "03", title: "Channel", body: "Pilih channel: in-app, email, atau push. Setiap kategori bisa beda channel." },
      { number: "04", title: "Simpan", body: "Klik Save. Preference berlaku langsung." },
    ],
  },
  s5: {
    title: "Can I mute notifications from a community?",
    description:
      "Matikan notif dari komunitas tertentu tanpa leave.",
    steps: [
      { number: "01", title: "Buka community", body: "Navigate ke community yang mau di-mute." },
      { number: "02", title: "Klik More", body: "Di top-right community page, klik icon titik tiga." },
      { number: "03", title: "Mute notifications", body: "Pilih Mute notifications. Kamu tetap jadi member tapi tidak dapat notif." },
      { number: "04", title: "Unmute", body: "Kalau berubah pikiran, klik lagi dan pilih Unmute." },
    ],
  },
  s6: {
    title: "What's included in the Pro plan?",
    description:
      "Fitur yang terbuka saat kamu upgrade ke Pro.",
    steps: [
      { number: "01", title: "Unlimited projects", body: "Buat dan manage unlimited notes, communities, dan reports." },
      { number: "02", title: "Advanced AI", body: "Limit AI lebih tinggi, priority processing, dan file attachment di prompt." },
      { number: "03", title: "Priority support", body: "Response time lebih cepat dari team support Leeyah." },
      { number: "04", title: "Extended history", body: "Simpan AI conversation history dan file version lebih lama." },
      { number: "05", title: "Upgrade anytime", body: "Klik Upgrade Now di sidebar card untuk lihat pricing dan plan." },
    ],
  },
  s7: {
    title: "How do I upgrade or cancel my subscription?",
    description:
      "Manage subscription Leeyah Pro kamu.",
    steps: [
      { number: "01", title: "Klik Upgrade card", body: "Di sidebar bawah, klik Upgrade Now atau buka Settings → Billing." },
      { number: "02", title: "Pilih plan", body: "Lihat pilihan plan: Monthly atau Yearly (lebih hemat)." },
      { number: "03", title: "Isi payment", body: "Masukkan detail kartu. Pembayaran diproses aman lewat Stripe." },
      { number: "04", title: "Cancel", body: "Untuk cancel, buka Billing → Cancel Subscription. Kamu tetap Pro sampai akhir periode." },
    ],
  },
  s8: {
    title: "How do I view my billing history?",
    description:
      "Lihat invoice dan riwayat pembayaran.",
    steps: [
      { number: "01", title: "Buka Settings", body: "Klik Settings di sidebar." },
      { number: "02", title: "Ke Billing", body: "Pilih tab Billing." },
      { number: "03", title: "Lihat history", body: "Semua invoice muncul dengan tanggal, jumlah, dan status." },
      { number: "04", title: "Download invoice", body: "Klik invoice untuk download PDF untuk keperluan accounting." },
    ],
  },

  /* ============================================================
     DEVELOPER — DESKTOP
     ============================================================ */
  d1: {
    title: "How do I install the Leeyah Desktop App?",
    description:
      "Install Desktop App untuk akses fitur native seperti Terminal.",
    steps: [
      { number: "01", title: "Download installer", body: "Kunjungi leeyah.com/download dan pilih platform (Linux, macOS, Windows)." },
      { number: "02", title: "Run installer", body: "Jalankan file installer. Ikuti wizard step-by-step." },
      { number: "03", title: "Allow permissions", body: "Desktop App butuh akses filesystem untuk Notebook dan Terminal. Approve saat prompt muncul." },
      { number: "04", title: "Login", body: "Buka app dan login dengan akun Leeyah yang sama." },
      { number: "05", title: "Selesai", body: "Semua fitur native (Terminal, filesystem, notifications) langsung aktif." },
    ],
  },
  d2: {
    title: "Which platforms are supported?",
    description:
      "Sistem operasi yang bisa jalan Desktop App Leeyah.",
    steps: [
      { number: "01", title: "Linux", body: "Ubuntu 20.04+, Fedora 35+, Arch, dan distro lain dengan glibc modern. Format AppImage dan .deb." },
      { number: "02", title: "macOS", body: "macOS 11 (Big Sur) ke atas — support Intel dan Apple Silicon." },
      { number: "03", title: "Windows", body: "Windows 10 versi 1909 ke atas, dan Windows 11. Installer .exe dan .msi." },
      { number: "04", title: "Auto-update", body: "Desktop App update sendiri tanpa perlu download ulang manual." },
    ],
  },
  d3: {
    title: "How do I update the Desktop App?",
    description:
      "Update Leeyah Desktop ke versi terbaru.",
    steps: [
      { number: "01", title: "Auto-check", body: "App otomatis cek update saat startup dan setiap 24 jam." },
      { number: "02", title: "Notification", body: "Kalau ada update, badge muncul di sidebar Settings." },
      { number: "03", title: "Install update", body: "Klik badge → Download update. Restart app untuk apply." },
      { number: "04", title: "Manual check", body: "Settings → About → Check for updates untuk cek manual kapan saja." },
    ],
  },
  d4: {
    title: "What features are only in the Desktop App?",
    description:
      "Fitur yang tidak tersedia di web version.",
    steps: [
      { number: "01", title: "Terminal", body: "Native shell access untuk run command di PC kamu." },
      { number: "02", title: "Filesystem integration", body: "Notebook bisa baca file langsung dari disk kamu." },
      { number: "03", title: "Native notifications", body: "System-level notifications seperti app desktop lain." },
      { number: "04", title: "Offline mode", body: "Sebagian fitur (notes, AI dengan local model) bisa jalan tanpa internet." },
      { number: "05", title: "Global hotkeys", body: "Shortcut keyboard untuk akses cepat Leeyah dari mana saja." },
    ],
  },
  d5: {
    title: "How does the native Terminal work?",
    description:
      "Arsitektur di balik Terminal fitur di Desktop App.",
    steps: [
      { number: "01", title: "Electron main process", body: "Terminal spawn shell sebagai child process dari main Electron process." },
      { number: "02", title: "IPC bridge", body: "Input dari renderer dikirim via IPC ke main process, yang forward ke shell." },
      { number: "03", title: "Streaming output", body: "stdout dan stderr di-stream back ke renderer real-time untuk ditampilkan." },
      { number: "04", title: "Persistent CWD", body: "Main process tracking current directory antar command untuk pengalaman shell normal." },
    ],
  },
  d6: {
    title: "How does the Notebook filesystem work?",
    description:
      "Bagaimana Notebook simpan dan manage file kamu.",
    steps: [
      { number: "01", title: "Local directory", body: "Notebook data disimpan di ~/Leeyah/notebook di PC kamu." },
      { number: "02", title: "Direct file access", body: "File bisa diakses lewat OS file manager biasa — bukan format proprietary." },
      { number: "03", title: "Cloud sync (opsional)", body: "Kalau enable sync, file di-encrypt dan backup ke cloud Leeyah." },
      { number: "04", title: "Conflict resolution", body: "Kalau edit dari 2 device, sync pakai last-write-wins dengan backup version." },
    ],
  },

  /* ============================================================
     DEVELOPER — API
     ============================================================ */
  a1: {
    title: "How do I get an API key?",
    description:
      "Generate API key untuk integrasi eksternal.",
    steps: [
      { number: "01", title: "Buka Settings", body: "Settings → Developer → API Keys." },
      { number: "02", title: "Generate key", body: "Klik Generate New Key. Beri nama untuk identifikasi (misal 'Production server')." },
      { number: "03", title: "Copy & simpan", body: "Key hanya muncul sekali. Copy dan simpan di secure vault (bukan di Git!)." },
      { number: "04", title: "Rotate", body: "Untuk security, rotate key secara berkala dari halaman yang sama." },
    ],
  },
  a2: {
    title: "What is the rate limit?",
    description:
      "Limit request per menit untuk API Leeyah.",
    steps: [
      { number: "01", title: "Free tier", body: "60 request per menit dan 10,000 per hari." },
      { number: "02", title: "Pro tier", body: "600 request per menit dan 100,000 per hari." },
      { number: "03", title: "Headers info", body: "Setiap response berisi header X-RateLimit-Remaining dan X-RateLimit-Reset." },
      { number: "04", title: "Kalau kena limit", body: "Response 429 Too Many Requests. Tunggu sampai reset atau upgrade plan." },
    ],
  },
  a3: {
    title: "Where can I find the API docs?",
    description:
      "Dokumentasi API lengkap untuk developer.",
    steps: [
      { number: "01", title: "URL docs", body: "Kunjungi docs.leeyah.com/api untuk reference lengkap." },
      { number: "02", title: "OpenAPI spec", body: "Download OpenAPI spec dari docs untuk generate client di bahasa apapun." },
      { number: "03", title: "Contoh code", body: "Setiap endpoint punya contoh request dalam cURL, JavaScript, dan Python." },
      { number: "04", title: "Changelog", body: "Subscribe changelog untuk dapat update breaking changes via email." },
    ],
  },
  a4: {
    title: "How do I authenticate requests?",
    description:
      "Cara authenticate API request dengan key.",
    steps: [
      { number: "01", title: "Bearer token", body: "Sertakan header: Authorization: Bearer YOUR_API_KEY pada setiap request." },
      { number: "02", title: "HTTPS only", body: "Semua request harus via HTTPS. HTTP request akan di-reject otomatis." },
      { number: "03", title: "Server-side only", body: "Jangan taruh API key di client-side code. Selalu lewat backend server kamu." },
      { number: "04", title: "Rotate key", body: "Kalau key bocor, langsung revoke dari dashboard dan generate baru." },
    ],
  },
  a5: {
    title: "What endpoints are available?",
    description:
      "List endpoint utama di API Leeyah.",
    steps: [
      { number: "01", title: "/notes", body: "CRUD notes — baca, tulis, update, hapus notes di Notebook." },
      { number: "02", title: "/communities", body: "List communities, join, dan post ke feed via API." },
      { number: "03", title: "/letters", body: "Kirim dan baca letters." },
      { number: "04", title: "/ai/chat", body: "Programmatic access ke Leeyah AI untuk integrasi chatbot kamu." },
      { number: "05", title: "/user", body: "Info profile, connections, dan permissions." },
    ],
  },

  /* ============================================================
     DEVELOPER — EXTENSIONS
     ============================================================ */
  e1: {
    title: "How do I build an extension?",
    description:
      "Panduan mulai bikin extension untuk Leeyah.",
    steps: [
      { number: "01", title: "Setup project", body: "Jalankan npx create-leeyah-extension untuk generate boilerplate." },
      { number: "02", title: "Tulis manifest", body: "Isi manifest.json dengan nama, versi, permissions, dan entry point." },
      { number: "03", title: "Implement logic", body: "Tulis code di src/index.ts. Extension bisa akses API Leeyah lewat SDK." },
      { number: "04", title: "Test lokal", body: "Jalankan npm run dev untuk test extension di local Leeyah instance." },
      { number: "05", title: "Publish", body: "Build dengan npm run build lalu submit ke marketplace." },
    ],
  },
  e2: {
    title: "What SDK is available?",
    description:
      "SDK resmi untuk membangun extension Leeyah.",
    steps: [
      { number: "01", title: "JavaScript/TypeScript", body: "SDK utama di @leeyah/sdk — support Node.js dan browser." },
      { number: "02", title: "Python", body: "Python SDK di leeyah-sdk di PyPI untuk backend integration." },
      { number: "03", title: "UI Components", body: "Set komponen React pre-built di @leeyah/ui untuk UI konsisten." },
      { number: "04", title: "CLI", body: "leeyah-cli untuk scaffold, test, dan publish extension." },
    ],
  },
  e3: {
    title: "How do I publish my extension?",
    description:
      "Rilis extension kamu ke marketplace Leeyah.",
    steps: [
      { number: "01", title: "Persiapan", body: "Pastikan extension punya README, icon, dan versi di manifest.json." },
      { number: "02", title: "Build", body: "Jalankan npm run build untuk generate production bundle." },
      { number: "03", title: "Submit", body: "Login ke developer.leeyah.com dan submit bundle + screenshot." },
      { number: "04", title: "Review", body: "Tim Leeyah review extension kamu dalam 3-5 hari kerja." },
      { number: "05", title: "Publish", body: "Setelah approve, extension langsung muncul di marketplace dan bisa diinstall user lain." },
    ],
  },
};

export function buildDefaultArticle(title: string): Article {
  return {
    title,
    description:
      "Panduan lengkap akan segera hadir. Sementara ini, ikuti langkah-langkah umum di bawah.",
    steps: [
      { number: "01", title: "Buka fitur terkait", body: "Dari sidebar, klik fitur yang berkaitan dengan topik ini." },
      { number: "02", title: "Cari pengaturan atau menu", body: "Lihat menu, tab, atau tombol yang tersedia di halaman tersebut." },
      { number: "03", title: "Ikuti alur di layar", body: "Setiap aksi akan memberi feedback visual atau toast notification." },
      { number: "04", title: "Butuh bantuan?", body: "Kalau macet, kembali ke halaman Help Center dan pilih topik lain, atau hubungi support." },
    ],
  };
}