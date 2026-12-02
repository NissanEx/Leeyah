/* ============================================================
   TYPO DICTIONARY + FUZZY MATCHING
   ============================================================ */
export type Lang = "en" | "id";

export type TypoMatch = {
  word: string;
  suggestion: string;
  index: number;
  distance: number;
};

/* ============================================================
   1. KAMUS TYPO (exact match — auto-correct)
   ============================================================ */
export const TYPO_DICT: Record<Lang, Record<string, string>> = {
  en: {
    teh: "the", adn: "and", nad: "and", recieve: "receive",
    recieved: "received", seperate: "separate", seperated: "separated",
    definately: "definitely", definatly: "definitely", occured: "occurred",
    occuring: "occurring", neccessary: "necessary", neccesary: "necessary",
    acheive: "achieve", acheived: "achieved", beleive: "believe",
    beleived: "believed", wierd: "weird", occassion: "occasion",
    embarass: "embarrass", embarassed: "embarrassed", grammer: "grammar",
    enviroment: "environment", goverment: "government", tommorow: "tomorrow",
    tomorow: "tomorrow", untill: "until", thier: "their", wich: "which",
    becuase: "because", becasue: "because", freind: "friend",
    freinds: "friends", buisness: "business", calender: "calendar",
    carrer: "career", comming: "coming", completly: "completely",
    concensus: "consensus", dependancy: "dependency", diffrent: "different",
    dissapear: "disappear", existance: "existence", familar: "familiar",
    finaly: "finally", foriegn: "foreign", fourty: "forty",
    futher: "further", gaurd: "guard", gratefull: "grateful",
    happend: "happened", harrass: "harass", immediatly: "immediately",
    independant: "independent", knowlege: "knowledge", liason: "liaison",
    maintenence: "maintenance", occassionally: "occasionally",
    oppurtunity: "opportunity", paralell: "parallel",
    particurly: "particularly", pharoah: "pharaoh", posession: "possession",
    prefered: "preferred", privelege: "privilege", publically: "publicly",
    questionaire: "questionnaire", realy: "really", recomended: "recommended",
    refered: "referred", relevent: "relevant", religous: "religious",
    remeber: "remember", responsability: "responsibility", rythm: "rhythm",
    secratary: "secretary", sieze: "seize", similiar: "similar",
    sincerly: "sincerely", sucessful: "successful", successfull: "successful",
    suprise: "surprise", supress: "suppress", temperture: "temperature",
    tendancy: "tendency", therefor: "therefore", threshhold: "threshold",
    tounge: "tongue", truely: "truly", unforseen: "unforeseen",
    unfortunatly: "unfortunately", vaccuum: "vacuum", vegtable: "vegetable",
    vehical: "vehicle", visable: "visible", wether: "whether",
    whith: "with", wnat: "want", writting: "writing",
  },
  id: {
    adlah: "adalah", addalah: "adalah", yg: "yang", yng: "yang",
    dgn: "dengan", dengn: "dengan", utk: "untuk", untk: "untuk",
    tdk: "tidak", tdak: "tidak", tida: "tidak", gk: "tidak",
    gak: "tidak", ngga: "tidak", nggak: "tidak", bsa: "bisa",
    udh: "sudah", sdh: "sudah", dah: "sudah", krn: "karena",
    krna: "karena", karna: "karena", gmn: "bagaimana",
    bgmn: "bagaimana", gmna: "bagaimana", gimana: "bagaimana",
    ato: "atau", atw: "atau", sy: "saya", gw: "saya",
    gua: "saya", gue: "saya", mrk: "mereka", skrg: "sekarang",
    skr: "sekarang", skg: "sekarang", bsk: "besok", bsok: "besok",
    knp: "kenapa", napa: "kenapa", bgt: "sangat", bngt: "sangat",
    sm: "sama", sma: "sama", jg: "juga", jga: "juga",
    aj: "saja", aja: "saja", doang: "saja", emang: "memang",
    mmg: "memang", klo: "kalau", kalo: "kalau", ntar: "nanti",
    nnti: "nanti", skli: "sekali", hrs: "harus", hrus: "harus",
    bnr: "benar", bner: "benar", ksh: "kasih", ksih: "kasih",
    jd: "jadi", jdi: "jadi", jdwal: "jadwal", gini: "begini",
    gitu: "begitu", gtu: "begitu", trs: "terus", trus: "terus",
    analisa: "analisis", praktek: "praktik", aktifitas: "aktivitas",
    kwalitas: "kualitas", kwantitas: "kuantitas", tehnik: "teknik",
    tekhnik: "teknik", metoda: "metode", hipotesa: "hipotesis",
    sintesa: "sintesis", standarisasi: "standardisasi",
  },
};

/* ============================================================
   2. KATA UMUM (untuk fuzzy match — bukan typo)
   ============================================================ */
export const COMMON_WORDS: Record<Lang, string[]> = {
  en: [
    // 100+ kata umum EN
    "the","be","to","of","and","a","in","that","have","it","for","not","on",
    "with","he","as","you","do","at","this","but","his","by","from","they",
    "we","say","her","she","or","an","will","my","one","all","would","there",
    "their","what","so","up","out","if","about","who","get","which","go","me",
    "when","make","can","like","time","no","just","him","know","take","people",
    "into","year","your","good","some","could","them","see","other","than",
    "then","now","look","only","come","its","over","think","also","back","after",
    "use","two","how","our","work","first","well","way","even","new","want",
    "because","any","these","give","day","most","us","something","nothing",
    "everything","anything","someone","everyone","anyone","today","tomorrow",
    "yesterday","here","there","where","why","how","what","when","which","who",
    "gonna","wanna","gotta","kinda","sorta","dunno","forever","whatever",
    "however","whenever","wherever","together","already","always","never",
    "often","sometimes","usually","really","actually","basically","literally",
    "maybe","perhaps","probably","definitely","absolutely","certainly",
  ],
  id: [
    // 100+ kata umum ID
    "saya","aku","kamu","anda","dia","kami","kita","mereka","kalian",
    "adalah","akan","atau","agar","bila","bisa","bukan","dengan","dari",
    "dalam","dan","di","itu","ini","jadi","jika","juga","karena","ke",
    "kalau","ketika","lagi","lain","maka","mau","meski","namun","oleh",
    "pada","punya","saat","saja","sangat","sebagai","seperti","sudah",
    "tidak","untuk","yang","apa","siapa","mana","kapan","dimana","mengapa",
    "bagaimana","besar","kecil","tinggi","rendah","panjang","pendek",
    "baru","lama","baik","buruk","banyak","sedikit","semua","setiap",
    "hanya","juga","masih","belum","telah","pernah","sering","jarang",
    "selalu","kadang","sementara","kemudian","sekarang","besok","kemarin",
    "hari","minggu","bulan","tahun","pagi","siang","sore","malam",
    "rumah","sekolah","kantor","jalan","kota","negara","orang","anak",
    "ibu","ayah","kakak","adik","teman","keluarga","makan","minum",
    "tidur","bangun","kerja","belajar","main","baca","tulis","dengar",
    "lihat","bicara","tanya","jawab","pikir","tahu","mengerti","ingat",
    "lupa","suka","benci","takut","sedih","senang","marah","tenang",
    "banyak","banyaknya","jumlah","kualitas","kuantitas","analisis",
    "penelitian","pengembangan","pembelajaran","pendidikan","masyarakat",
  ],
};

/* ============================================================
   3. LEVENSHTEIN DISTANCE
   ============================================================ */
function levenshtein(a: string, b: string): number {
  const al = a.length;
  const bl = b.length;
  if (al === 0) return bl;
  if (bl === 0) return al;

  const prev = new Array<number>(bl + 1);
  const curr = new Array<number>(bl + 1);

  for (let j = 0; j <= bl; j++) prev[j] = j;

  for (let i = 1; i <= al; i++) {
    curr[0] = i;
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,       // delete
        curr[j - 1] + 1,   // insert
        prev[j - 1] + cost // substitute
      );
    }
    for (let j = 0; j <= bl; j++) prev[j] = curr[j];
  }

  return curr[bl];
}

/* ============================================================
   4. FUZZY SUGGESTION — cari kata terdekat
   ============================================================ */
function getThreshold(len: number): number {
  if (len <= 4) return 1;
  if (len <= 8) return 2;
  return 3;
}

function findClosest(
  word: string,
  dict: string[]
): { suggestion: string; distance: number } | null {
  const len = word.length;
  const threshold = getThreshold(len);

  let best: { suggestion: string; distance: number } | null = null;

  for (const candidate of dict) {
    // Skip kalau panjang beda > threshold
    if (Math.abs(candidate.length - len) > threshold) continue;

    const d = levenshtein(word, candidate);
    if (d <= threshold && (!best || d < best.distance)) {
      best = { suggestion: candidate, distance: d };
      if (d === 1) break; // early exit
    }
  }

  return best;
}

/* ============================================================
   5. DETEKSI TYPO (untuk highlight + auto-correct)
   ============================================================ */
export function detectTypos(text: string, lang: Lang): TypoMatch[] {
  if (!text) return [];

  const typoDict = TYPO_DICT[lang];
  const commonWords = COMMON_WORDS[lang];
  const commonSet = new Set(commonWords);
  const matches: TypoMatch[] = [];

  const words = text.split(/(\s+)/);

  words.forEach((chunk, i) => {
    const clean = chunk.toLowerCase().replace(/[^a-z]/g, "");
    if (!clean || clean.length < 3) return;

    // 1. Exact match di kamus typo
    if (typoDict[clean]) {
      matches.push({
        word: chunk,
        suggestion: typoDict[clean],
        index: i,
        distance: 0,
      });
      return;
    }

    // 2. Fuzzy match kalau bukan kata umum
    if (commonSet.has(clean)) return;

    // Skip kata yang sangat panjang (nama, istilah teknis)
    if (clean.length > 15) return;

    const closest = findClosest(clean, commonWords);
    if (closest) {
      matches.push({
        word: chunk,
        suggestion: closest.suggestion,
        index: i,
        distance: closest.distance,
      });
    }
  });

  return matches;
}

/* ============================================================
   6. FUZZY UNTUK AUTO-CORRECT di extension
   ============================================================ */
export function findCorrection(word: string, lang: Lang): string | null {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean || clean.length < 3) return null;

  // 1. Exact dari kamus typo
  if (TYPO_DICT[lang][clean]) return TYPO_DICT[lang][clean];

  // 2. Fuzzy — hanya untuk distance 1 atau 2 (hindari false positive)
  const commonWords = COMMON_WORDS[lang];
  const commonSet = new Set(commonWords);

  if (commonSet.has(clean)) return null;
  if (clean.length > 15) return null;

  const closest = findClosest(clean, commonWords);

  // Auto-correct hanya untuk jarak ≤ 2
  if (closest && closest.distance <= 2) {
    return closest.suggestion;
  }

  return null;
}