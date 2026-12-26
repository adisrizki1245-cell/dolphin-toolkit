export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeSimilar: boolean;
}

export interface PassphraseOptions {
  words: number;
  separator: string;
  capitalize: boolean;
  includeNumber: boolean;
}

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const NUMBERS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/";
const SIMILAR = new Set(["0", "O", "o", "1", "l", "I", "|"]);

// Clean bilingual-friendly memorable word list for offline client-side passphrase generation
const WORD_LIST = [
  "alam", "angin", "awan", "bahari", "bintang", "bulan", "bunga", "cahaya",
  "danau", "daun", "delta", "embun", "fajar", "gema", "gunung", "harapan",
  "hutan", "island", "jernih", "karya", "kelapa", "kilat", "langit", "laut",
  "lumba", "mentari", "mutiara", "nada", "ombak", "padang", "pagi", "pantai",
  "pelangi", "pohon", "pulau", "puncak", "rindu", "rimba", "samudra", "senja",
  "sinar", "sungai", "surga", "taman", "telaga", "terang", "tirta", "topaz",
  "amber", "atlas", "aurora", "breeze", "cedar", "cloud", "comet", "coral",
  "crest", "crystal", "drift", "falcon", "forest", "glacier", "harbor", "horizon",
  "ivory", "jasper", "lagoon", "lotus", "marble", "meadow", "nebula", "nectar",
  "oasis", "orbit", "orchid", "pebble", "planet", "prism", "quartz", "raven",
  "ridge", "ripple", "river", "safari", "sapphire", "silver", "solaris", "spark",
  "sprint", "stone", "summit", "tempo", "terra", "timber", "velvet", "voyage",
  "willow", "zephyr", "zenith", "horizon", "bambu", "jelita", "permata", "citra",
];

function secureRandomInt(max: number): number {
  if (max <= 0) throw new Error("Batas acak harus > 0");
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

function filterChars(chars: string, excludeSimilar: boolean): string {
  if (!excludeSimilar) return chars;
  return [...chars].filter((c) => !SIMILAR.has(c)).join("");
}

export function generatePassword(options: PasswordOptions): string {
  const length = Math.max(6, Math.min(128, Math.floor(options.length)));
  const pools: string[] = [];

  if (options.uppercase) pools.push(filterChars(UPPER, options.excludeSimilar));
  if (options.lowercase) pools.push(filterChars(LOWER, options.excludeSimilar));
  if (options.numbers) pools.push(filterChars(NUMBERS, options.excludeSimilar));
  if (options.symbols) pools.push(filterChars(SYMBOLS, options.excludeSimilar));

  if (pools.length === 0) {
    throw new Error("Pilih minimal satu jenis karakter");
  }

  const allChars = pools.join("");
  const chars: string[] = [];

  // Ensure at least one character from each enabled pool
  for (const pool of pools) {
    if (chars.length < length) {
      chars.push(pool[secureRandomInt(pool.length)]);
    }
  }

  while (chars.length < length) {
    chars.push(allChars[secureRandomInt(allChars.length)]);
  }

  // Fisher-Yates shuffle with CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join("");
}

export function generatePassphrase(options: PassphraseOptions): string {
  const count = Math.max(3, Math.min(10, Math.floor(options.words)));
  const picked: string[] = [];

  for (let i = 0; i < count; i++) {
    let word = WORD_LIST[secureRandomInt(WORD_LIST.length)];
    if (options.capitalize) {
      word = word.charAt(0).toUpperCase() + word.slice(1);
    }
    picked.push(word);
  }

  if (options.includeNumber) {
    const num = secureRandomInt(90) + 10; // 10..99
    picked[secureRandomInt(picked.length)] += String(num);
  }

  return picked.join(options.separator || "-");
}

export interface StrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  entropyBits: number;
  crackTimeLabel: string;
  warnings: string[];
}

function formatCrackTime(seconds: number): string {
  if (seconds < 1) return "Kurang dari 1 detik";
  if (seconds < 60) return `${Math.round(seconds)} detik`;
  const minutes = seconds / 60;
  if (minutes < 60) return `${Math.round(minutes)} menit`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} jam`;
  const days = hours / 24;
  if (days < 365) return `${Math.round(days)} hari`;
  const years = days / 365;
  if (years < 1e3) return `${Math.round(years)} tahun`;
  if (years < 1e6) return `${(years / 1e3).toFixed(1)} ribu tahun`;
  if (years < 1e9) return `${(years / 1e6).toFixed(1)} juta tahun`;
  return "Miliaran tahun+";
}

export function evaluatePasswordStrength(password: string): StrengthResult {
  if (!password) {
    return {
      score: 0,
      label: "Kosong",
      entropyBits: 0,
      crackTimeLabel: "—",
      warnings: ["Masukkan atau buat password terlebih dahulu."],
    };
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasNumber) poolSize += 10;
  if (hasSymbol) poolSize += 32;

  let entropy = password.length * Math.log2(Math.max(poolSize, 1));
  const warnings: string[] = [];

  if (password.length < 8) {
    warnings.push("Terlalu pendek — idealnya minimal 12 karakter.");
  } else if (password.length < 12) {
    warnings.push("Pertimbangkan 12–16 karakter untuk perlindungan lebih kuat.");
  }

  if (/(.)\1{2,}/.test(password)) {
    entropy -= 10;
    warnings.push("Ada karakter berulang berurutan.");
  }

  if (/1234|abcd|qwerty|password|admin|sayang|rahasia/i.test(password)) {
    entropy -= 24;
    warnings.push("Mengandung pola atau kata umum yang mudah ditebak.");
  }

  const uniqueRatio = new Set(password).size / password.length;
  if (password.length >= 6 && uniqueRatio < 0.5) {
    entropy -= 10;
    warnings.push("Variasi karakter cukup rendah.");
  }

  if ([hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length < 2) {
    warnings.push("Campurkan huruf besar, kecil, angka, atau simbol.");
  }

  const entropyBits = Math.max(0, Math.round(entropy));
  // Assume fast offline cracking rate ~10^10 guesses/sec
  const guesses = Math.pow(2, Math.min(entropyBits, 128));
  const avgSeconds = guesses / 2 / 1e10;

  let score: 0 | 1 | 2 | 3 | 4;
  let label: string;
  if (entropyBits < 28) {
    score = 0;
    label = "Sangat lemah";
  } else if (entropyBits < 45) {
    score = 1;
    label = "Lemah";
  } else if (entropyBits < 65) {
    score = 2;
    label = "Cukup";
  } else if (entropyBits < 90) {
    score = 3;
    label = "Kuat";
  } else {
    score = 4;
    label = "Sangat kuat";
  }

  return {
    score,
    label,
    entropyBits,
    crackTimeLabel: formatCrackTime(avgSeconds),
    warnings,
  };
}
