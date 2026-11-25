// Bangla and English spellings of a name match (FR-EASY-09): "রহিম" finds "Rahim", "Hossain"
// finds "হোসেন". Both are reduced to a consonant skeleton (vowels dropped, sound-alikes merged),
// so small spelling differences don't matter.

const BANGLA: Record<string, string> = {
  "ক": "k", "খ": "k", "গ": "g", "ঘ": "g", "ঙ": "ng", "চ": "c", "ছ": "c", "জ": "j", "ঝ": "j", "ঞ": "n",
  "ট": "t", "ঠ": "t", "ড": "d", "ঢ": "d", "ণ": "n", "ত": "t", "থ": "t", "দ": "d", "ধ": "d", "ন": "n",
  "প": "p", "ফ": "f", "ব": "b", "ভ": "b", "ম": "m", "য": "j", "র": "r", "ল": "l", "শ": "s", "ষ": "s",
  "স": "s", "হ": "h", "ৎ": "t", "ং": "ng", "ঃ": "h"
};
// ড় ঢ় য় are a letter plus a dot (nukta, U+09BC) once decomposed; Unicode keeps them that way.
const NUKTA: Record<string, string> = { "ড": "r", "ঢ": "r", "য": "y" };
const HAS_BANGLA = /[ঀ-৿]/;

/** The consonant skeleton of one word, from Bangla or English. */
function wordKey(word: string): string {
  let s = word.normalize("NFD");
  if (HAS_BANGLA.test(s)) {
    const chars = [...s];
    s = chars.map((ch, i) => (chars[i + 1] === "়" && NUKTA[ch] ? NUKTA[ch] : BANGLA[ch] ?? "")).join("");
  } else {
    s = s.toLowerCase().replace(/[^a-z]/g, "")
      .replace(/sh/g, "s").replace(/ph/g, "f").replace(/bh/g, "b").replace(/kh/g, "k").replace(/gh/g, "g")
      .replace(/ch/g, "c").replace(/th/g, "t").replace(/dh/g, "d").replace(/jh/g, "j")
      .replace(/z/g, "j").replace(/q/g, "k").replace(/v/g, "b").replace(/x/g, "ks")
      .replace(/y$/, "") // a final y sounds like a vowel: Chowdhury
      .replace(/[aeiouw]/g, "");
  }
  return s.replace(/(.)\1+/g, "$1"); // Hossain / হোসেন: double letters count once
}

/** Skeletons of every word in a name. */
export const nameKeys = (name: string) => name.split(/\s+/).map(wordKey).filter(Boolean);

/**
 * True when the query sounds like the start of a word in the name, in either script. Needs at
 * least 2 skeleton letters for a Bangla query and 3 for an English one, so short typing doesn't
 * match everyone.
 */
export function soundsLike(name: string, query: string): boolean {
  const q = query.trim();
  const keys = nameKeys(q);
  if (keys.length === 0) return false;
  const min = HAS_BANGLA.test(q) ? 2 : 3;
  if (keys.join("").length < min) return false;
  const words = nameKeys(name);
  // Every query word must start one of the name's words, in order of typing (e.g. "রহিম উদ্দিন").
  return keys.every((k) => words.some((w) => w.startsWith(k)));
}
