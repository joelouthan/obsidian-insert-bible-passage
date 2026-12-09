import { ALIAS_PATTERN, BOOKS, bookIndex } from "./books.ts";

export interface Verse {
  ch: number;
  v: number;
  text: string;
}
export interface Passage {
  book: number;
  ref: string;
  verses: Verse[];
}

// ---------- Files ----------

/**
 * Which book and chapter a file holds, from its folder and file name:
 * "01 Genesis/Gen 1.md", "Genesis/Genesis 1.md", or "Gen 1.md" in any folder.
 */
export function chapterOf(folderName: string, basename: string): { book: number; ch: number } | null {
  const m = /^(.*?)\s*(\d+)$/.exec(basename);
  if (!m) return null;
  const book = bookIndex(folderName.replace(/^\d+[\s._-]*/, "")) ?? bookIndex(m[1]);
  return book === undefined ? null : { book, ch: +m[2] };
}

// BibleGateway-to-Obsidian without editorial headers glues each section heading onto the
// end of the verse before it, with no space: '…impossible for you."The Second Prediction of His Death'
const GLUED_HEADING = /([.?!;:,)\]a-z0-9][“”"'’]*)[A-Z][A-Za-z0-9 ,'’:?[\]\-]*[A-Za-z0-9’'?[\]]\s*$/;

// In the CSB, 22 headings fall mid-verse, glued between two sentences. Where the heading ends
// can't be told from the text, so they're listed. Other translations simply don't match.
const MID_HEADINGS = [
  "Daily Offerings", "Saul's Rash Oath", "The Ark Captured by the Philistines", "The Death of Bathsheba's Son",
  "Elijah's Encounter with the Lord", "Completion of the Bronze Works", "Gehazi's Greed Punished",
  "The Enthronement of Solomon", "Completion of the Bronze Furnishings", "News from Jerusalem",
  "Public Reading of the Law", "Interior Wooden Structures", "Prophecies about Persia and Greece",
  "Edom's Certain Judgment", "From David to the Babylonian Exile", "Crucified Between Two Criminals",
  "The Second Prediction of His Death", "Jesus or Barabbas", "The Crucifixion", "The Apostles on Trial Again",
  "Saul Proclaiming the Messiah", "False Doctrine and Human Greed",
];
const MID_RE = new RegExp(
  `([.?!;:,][”"'’]?)(?:${MID_HEADINGS.map((h) => h.replace(/'/g, "['’]")).join("|")}) (?=\\S)`,
  "g",
);

/**
 * Verses of a chapter file. A verse starts at a heading that is only a number (`###### 16`)
 * and runs until the next heading or `***` rule.
 */
export function parseChapter(md: string): { v: number; text: string }[] {
  const verses: { v: number; text: string }[] = [];
  let cur: { v: number; text: string } | null = null;
  for (const line of md.split(/\r?\n/)) {
    const h = /^#{1,6}\s+(\d+)\s*$/.exec(line);
    if (h) {
      cur = { v: +h[1], text: "" };
      verses.push(cur);
      continue;
    }
    if (/^(#|\*\*\*|---)/.test(line)) {
      cur = null;
      continue;
    }
    if (cur && line.trim()) {
      const t = line.trim().replace(GLUED_HEADING, "$1").replace(MID_RE, "$1 ");
      cur.text = (cur.text + " " + t).trim();
    }
  }
  return verses.filter((x) => x.text);
}

// ---------- References ----------

const N = "(\\d{1,3})";
const REF_RE = new RegExp(
  `^\\s*(${ALIAS_PATTERN})\\.?\\s*${N}(?:\\s*[:.]\\s*${N})?(?:\\s*[-–—]\\s*${N}(?:\\s*[:.]\\s*${N})?)?\\s*[:.\\-–]?\\s*$`,
  "i",
);

function bookName(book: number, singleChapter: boolean): string {
  const name = BOOKS[book].name;
  return name === "Psalms" && singleChapter ? "Psalm" : name;
}

/** "John 3:16–18", "Romans 8:38–9:2", "Psalm 23", "Jude 3". */
export function label(book: number, c1: number, v1: number, c2: number, v2: number, whole: boolean, oneChapterBook: boolean): string {
  const D = "–";
  const name = bookName(book, c1 === c2);
  if (whole) return c1 === c2 ? `${name} ${c1}` : `${name} ${c1}${D}${c2}`;
  if (oneChapterBook) return v1 === v2 ? `${name} ${v1}` : `${name} ${v1}${D}${v2}`;
  if (c1 !== c2) return `${name} ${c1}:${v1}${D}${c2}:${v2}`;
  return v1 === v2 ? `${name} ${c1}:${v1}` : `${name} ${c1}:${v1}${D}${v2}`;
}

// ---------- Index ----------

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[‘’]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface Entry extends Verse {
  book: number;
  n: string; // normalized text, padded with spaces for whole-word matching
}

export class BibleIndex {
  private chapters = new Map<string, { v: number; text: string }[]>();
  private chapterCounts = new Map<number, number>();
  readonly all: Entry[] = [];

  add(book: number, ch: number, verses: { v: number; text: string }[]): void {
    if (!verses.length) return;
    this.chapters.set(`${book}:${ch}`, verses);
    this.chapterCounts.set(book, Math.max(this.chapterCounts.get(book) ?? 0, ch));
    for (const x of verses) this.all.push({ book, ch, v: x.v, text: x.text, n: " " + norm(x.text) + " " });
  }

  /** Call once after the last add(). */
  finish(): this {
    this.all.sort((a, b) => a.book - b.book || a.ch - b.ch || a.v - b.v);
    return this;
  }

  private oneChapter(book: number): boolean {
    return this.chapterCounts.get(book) === 1;
  }

  /** The passage a reference names, or null if the query isn't a reference to verses that exist. */
  lookup(query: string): Passage | null {
    const m = REF_RE.exec(query);
    if (!m) return null;
    const book = bookIndex(m[1])!;
    const one = this.oneChapter(book);
    const [a, b, c, d] = m.slice(2, 6).map((s) => (s === undefined ? undefined : +s));
    let c1: number, c2: number, v1: number | undefined, v2: number | undefined;
    if (b !== undefined) {
      c1 = a!;
      v1 = b;
      if (d !== undefined) [c2, v2] = [c!, d];
      else [c2, v2] = [a!, c ?? b];
    } else if (one) {
      c1 = c2 = 1;
      v1 = a;
      v2 = c ?? a;
    } else {
      c1 = a!;
      c2 = c ?? a!;
      v2 = d;
    }
    const first = this.chapters.get(`${book}:${c1}`);
    const last = this.chapters.get(`${book}:${c2}`);
    if (!first || !last) return null;
    const whole = v1 === undefined && v2 === undefined;
    v1 ??= 1;
    v2 ??= last[last.length - 1].v;
    if (c2 < c1 || (c2 === c1 && v2 < v1)) return null;
    const verses: Verse[] = [];
    for (let ch = c1; ch <= c2; ch++)
      for (const x of this.chapters.get(`${book}:${ch}`) ?? [])
        if ((ch > c1 || x.v >= v1) && (ch < c2 || x.v <= v2)) verses.push({ ch, v: x.v, text: x.text });
    if (!verses.length) return null;
    return { book, verses, ref: label(book, c1, v1, c2, v2, whole, one) };
  }

  /**
   * Verses containing every word, in any order (the last word may be partial, for typing),
   * or an exact phrase in double quotes. Verses with the words in order come first.
   */
  search(query: string, limit = 100): Passage[] {
    const phrase = /^\s*"(.+?)"?\s*$/.exec(query);
    const q = norm(phrase ? phrase[1] : query);
    if (q.length < 2) return [];
    const words = q.split(" ");
    const last = words.pop()!;
    const exact: Entry[] = [];
    const rest: Entry[] = [];
    for (const x of this.all) {
      if (phrase) {
        if (x.n.includes(" " + q)) exact.push(x);
      } else if (x.n.includes(" " + last) && words.every((w) => x.n.includes(" " + w + " "))) {
        (x.n.includes(" " + q) ? exact : rest).push(x);
      }
      if (exact.length >= limit) break;
    }
    return exact
      .concat(rest)
      .slice(0, limit)
      .map((x) => ({
        book: x.book,
        verses: [{ ch: x.ch, v: x.v, text: x.text }],
        ref: label(x.book, x.ch, x.v, x.ch, x.v, false, this.oneChapter(x.book)),
      }));
  }
}
