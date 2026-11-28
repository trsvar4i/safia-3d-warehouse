// Converts Cyrillic text (Uzbek Cyrillic, plus Russian and Kazakh letters that
// appear in the Safia catalog's "uz" fields) to the official Uzbek Latin script.
const map: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "j",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "x",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sh",
  ъ: "ʼ",
  ы: "i",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
  ў: "oʻ",
  қ: "q",
  ғ: "gʻ",
  ҳ: "h",
  // Kazakh letters found in some catalog entries
  ә: "a",
  ө: "o",
  ү: "u",
  ұ: "u",
  і: "i",
  ң: "ng",
  һ: "h",
};
const vowels = new Set("аеёиоуыэюяўәөүұі");
const cyrillic = /[Ѐ-ӿ]/;

function letter(ch: string, prev: string): string {
  const lower = ch.toLowerCase();
  let out = map[lower];
  if (out === undefined) return ch;
  // "е" at the start of a word or after a vowel reads as "ye".
  if (
    lower === "е" &&
    (!prev || !/[Ѐ-ӿ]/.test(prev) || vowels.has(prev.toLowerCase()))
  )
    out = "ye";
  if (ch === lower || !out) return out;
  return out[0].toUpperCase() + out.slice(1);
}

// Turkish letters that sometimes appear in the catalog's Latin "uz" names.
const turkish: Record<string, string> = {
  ş: "sh",
  Ş: "Sh",
  ç: "ch",
  Ç: "Ch",
  ğ: "gʻ",
  Ğ: "Gʻ",
  ı: "i",
};

export function toUzLatin(raw: string): string {
  const text = raw.replace(/[şŞçÇğĞı]/g, (c) => turkish[c]);
  if (!cyrillic.test(text)) return text;
  let result = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    let out = letter(ch, text[i - 1] ?? "");
    // Keep all-caps words all-caps ("КОФЕ" → "KOFE", not "KoFE").
    const next = text[i + 1] ?? "";
    if (
      out.length > 1 &&
      ch !== ch.toLowerCase() &&
      next &&
      next !== next.toLowerCase()
    )
      out = out.toUpperCase();
    result += out;
  }
  return result;
}
