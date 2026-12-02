// app/api/classify-intent/route.ts
import { NextRequest, NextResponse } from "next/server";

const GEMINI_MODEL = "gemini-flash-lite-latest";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const VALID_FRAMEWORKS = [
  "nextjs",
  "vite-react",
  "vite-vue",
  "vite-svelte",
  "astro",
  "nuxt",
  "remix",
  "expo",
];

const FALLBACK = {
  intent: "chat" as const,
  confidence: 0,
  framework: null as string | null,
};

/* ============================================================
   PROMPT — STRICT
   ============================================================ */
const SYSTEM_PROMPT = `Kamu adalah intent classifier untuk aplikasi "Journal Assistant".

Tugasmu: klasifikasikan pesan user ke salah satu dari 3 intent.

═══════════════════════════════════════════════════════════
INTENT "builder" — SANGAT STRICT
═══════════════════════════════════════════════════════════
User harus EKSPLISIT minta DIBUATKAN project baru.
Kata kunci WAJIB ada: "buat", "bikin", "buatkan", "bikinin", "generate", "create".
DAN harus ada objek konkret: "website", "web", "app", "aplikasi", "portfolio", "landing page", "toko online", "dashboard".

CONTOH "builder" (BENAR):
- "buatkan website portfolio"              → builder
- "bikin landing page pakai React"        → builder
- "buatkan aplikasi todo"                 → builder
- "bikinin dashboard admin"               → builder

CONTOH BUKAN "builder" (SALAH kalau dianggap builder):
- "cara buat website?"                     → chat (pertanyaan)
- "saran framework buat web"               → chat (minta saran)
- "website yang bagus itu gimana?"         → chat (pertanyaan)
- "mau belajar React"                      → chat (niat, bukan aksi)
- "aku pakai Next.js"                      → chat (informasi)
- "framework apa yang cocok?"              → chat (pertanyaan)
- "react vs vue"                           → chat (perbandingan)
- "apa itu Next.js"                        → chat (penjelasan)

═══════════════════════════════════════════════════════════
INTENT "search" — SANGAT STRICT
═══════════════════════════════════════════════════════════
User harus EKSPLISIT minta CARI JURNAL/PAPER/REFERENSI/PENELITIAN.
Kata kunci WAJIB ada: "jurnal", "journal", "paper", "artikel ilmiah", "referensi", "publikasi", "penelitian", "riset", "skripsi", "thesis", "doi".
DAN harus ada kata: "cari", "carikan", "cariin", "kasih", "berikan", "tolong".

CONTOH "search" (BENAR):
- "cari jurnal tentang AI"                 → search
- "carikan paper machine learning"         → search
- "kasih 5 referensi soal quantum"         → search
- "cariin penelitian tentang iklim"        → search

CONTOH BUKAN "search" (SALAH kalau dianggap search):
- "cari 2 tema tentang anak muda"          → chat (minta tema)
- "kasih saran topik skripsi"              → chat (minta saran)
- "rekomendasi ide penelitian"             → chat (minta ide)
- "cariin aku judul yang menarik"          → chat (minta judul)
- "jurnal itu apa?"                        → chat (pertanyaan)
- "aku butuh referensi"                    → chat (statement, bukan action)
- "tentang AI"                             → chat (topik saja)

═══════════════════════════════════════════════════════════
INTENT "chat" — DEFAULT & PALING UMUM
═══════════════════════════════════════════════════════════
Semua yang BUKAN builder atau search, masuk ke "chat".
Termasuk: sapaan, pertanyaan, penjelasan, diskusi, opini, saran, ide, klarifikasi, follow-up.

Kalau kamu RAGU → SELALU pilih "chat". Jangan pernah menebak-nebak.
User yang cuma ngobrol HARUS dapat chat murni, bukan panel builder/search.

═══════════════════════════════════════════════════════════
DETEKSI FRAMEWORK (hanya kalau intent = builder)
═══════════════════════════════════════════════════════════
- "nextjs" untuk Next.js, NextJS
- "vite-react" untuk React, ReactJS
- "vite-vue" untuk Vue
- "vite-svelte" untuk Svelte
- "astro" untuk Astro
- "nuxt" untuk Nuxt
- "remix" untuk Remix
- "expo" untuk Expo, React Native

Kalau tidak ada framework spesifik → null.

═══════════════════════════════════════════════════════════
FORMAT JAWABAN
═══════════════════════════════════════════════════════════
Balas HANYA JSON valid:
{"intent": "builder"|"search"|"chat", "confidence": 0.0-1.0, "framework": "..."|null}

Confidence:
- 0.9-1.0 = SANGAT yakin
- 0.7-0.9 = yakin
- 0.5-0.7 = ragu (anggap chat)
- <0.5 = tidak yakin (anggap chat)`;

/* ============================================================
   CALL GEMINI WITH RETRY
   ============================================================ */
async function callGemini(
  apiKey: string,
  text: string,
  attempt = 1
): Promise<Response> {
  const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            { text: SYSTEM_PROMPT },
            { text: `Pesan user: "${text}"` },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 200,
        responseMimeType: "application/json",
      },
    }),
  });

  const isTransient = res.status === 503;
  const MAX_ATTEMPTS = 3;

  if (isTransient && attempt < MAX_ATTEMPTS) {
    const delay = 400 * Math.pow(2, attempt - 1);
    console.warn(
      `[classify-intent] 503, retry ${attempt}/${MAX_ATTEMPTS - 1} in ${delay}ms`
    );
    await new Promise((r) => setTimeout(r, delay));
    return callGemini(apiKey, text, attempt + 1);
  }

  return res;
}

/* ============================================================
   HANDLER
   ============================================================ */
export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Missing 'text'" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("[classify-intent] GEMINI_API_KEY not set");
      return NextResponse.json(FALLBACK);
    }

    const res = await callGemini(apiKey, text);

    if (!res.ok) {
      const errText = await res.text();
      console.error("[classify-intent] Gemini", res.status, errText);
      return NextResponse.json(FALLBACK);
    }

    const data = await res.json();
    const raw =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";

    let parsed: {
      intent?: string;
      confidence?: number;
      framework?: string | null;
    } = {};

    try {
      const cleaned = raw
        .replace(/^```json\s*/i, "")
        .replace(/```\s*$/, "")
        .trim();
      parsed = JSON.parse(cleaned);
    } catch {
      console.warn("[classify-intent] Failed to parse:", raw);
      return NextResponse.json(FALLBACK);
    }

    const intent = ["builder", "search", "chat"].includes(parsed.intent || "")
      ? parsed.intent!
      : "chat";

    const framework =
      parsed.framework && VALID_FRAMEWORKS.includes(parsed.framework)
        ? parsed.framework
        : null;

    return NextResponse.json({
      intent,
      confidence: parsed.confidence ?? 0,
      framework,
    });
  } catch (err) {
    console.error("[classify-intent] Error:", err);
    return NextResponse.json(FALLBACK);
  }
}