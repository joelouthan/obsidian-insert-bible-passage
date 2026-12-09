import { ALIAS_PATTERN, BOOKS, bookIndex } from "./books.ts";

export interface Verse {
  ch: number;
  v: number;
  text: string;
  /** Not continuous with the verse before it, as in Luke 16:29, 31. */
  gap?: boolean;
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

// A book name at the start of a reference: "2 Tim. 3:15", "Is 8:20", "First John 1:9"
const BOOK_RE = new RegExp(`^(${ALIAS_PATTERN})\\.?\\s*(?=\\d)`, "i");
// One part of a reference: 16, 16:29, 16:29-31, 8:38-9:2, 8-9, 8-9:2
const PART_RE = /^(\d{1,3})(?:\s*[:.]\s*(\d{1,3}))?(?:\s*[-–—]\s*(\d{1,3})(?:\s*[:.]\s*(\d{1,3}))?)?$/;

function bookName(book: number, singleChapter: boolean): string {
  const name = BOOKS[book].name;
  return name === "Psalms" && singleChapter ? "Psalm" : name;
}

/** The numbers of a reference without the book: "3:16–18", "8:38–9:2", "23", "3". After a part in the
 *  same chapter, only the verses: the "31" in "Luke 16:29, 31". */
function span(c1: number, v1: number, c2: number, v2: number, whole: boolean, oneChapterBook: boolean, prevChapter?: number): string {
  const D = "–";
  if (whole) return c1 === c2 ? `${c1}` : `${c1}${D}${c2}`;
  if (oneChapterBook) return v1 === v2 ? `${v1}` : `${v1}${D}${v2}`;
  if (c1 !== c2) return `${c1}:${v1}${D}${c2}:${v2}`;
  const vs = v1 === v2 ? `${v1}` : `${v1}${D}${v2}`;
  return c1 === prevChapter ? vs : `${c1}:${vs}`;
}

/** "John 3:16–18", "Romans 8:38–9:2", "Psalm 23", "Jude 3". */
export function label(book: number, c1: number, v1: number, c2: number, v2: number, whole: boolean, oneChapterBook: boolean): string {
  return `${bookName(book, c1 === c2)} ${span(c1, v1, c2, v2, whole, oneChapterBook)}`;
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

  /**
   * The passages a reference or list of references names, one per `;`-separated reference:
   * "2 Tim. 3:15–17; Is. 8:20; Luke 16:29,31". A reference without a book uses the previous one
   * ("John 3:16; 4:1"). Null if the query isn't a reference to verses that exist.
   */
  lookup(query: string): Passage[] | null {
    const out: Passage[] = [];
    let book: number | undefined;
    for (const seg of query.split(";").map((s) => s.trim()).filter(Boolean)) {
      const m = BOOK_RE.exec(seg);
      if (m) book = bookIndex(m[1]);
      if (book === undefined) return null;
      const passage = this.reference(book, m ? seg.slice(m[0].length) : seg);
      if (!passage) return null;
      out.push(passage);
    }
    return out.length ? out : null;
  }

  /** One reference's numbers, possibly several comma-separated parts: "16:29, 31" or "1, 2". */
  private reference(book: number, numbers: string): Passage | null {
    // Ignore what's still being typed: "John 3:16-", "Luke 16:29,"
    const parts = numbers.replace(/[\s,:.\-–—]+$/, "").split(/\s*,\s*/);
    const one = this.oneChapter(book);
    const verses: Verse[] = [];
    const spans: string[] = [];
    let chapter: number | undefined; // chapter the previous part ended in
    let verseMode = false; // after a verse, a bare number is another verse
    const chapters = new Set<number>();
    for (const part of parts) {
      const m = PART_RE.exec(part);
      if (!m) return null;
      const [a, b, c, d] = m.slice(1, 5).map((s) => (s === undefined ? undefined : +s));
      let c1: number, c2: number, v1: number | undefined, v2: number | undefined;
      if (b !== undefined) {
        [c1, v1] = [a!, b];
        if (d !== undefined) [c2, v2] = [c!, d];
        else [c2, v2] = [a!, c ?? b];
        verseMode = true;
      } else if (one) {
        [c1, c2, v1, v2] = [1, 1, a, c ?? a];
      } else if (verseMode && chapter !== undefined) {
        [c1, v1] = [chapter, a];
        if (d !== undefined) [c2, v2] = [c!, d];
        else [c2, v2] = [chapter, c ?? a];
      } else {
        [c1, c2, v2] = [a!, c ?? a!, d];
      }
      const first = this.chapters.get(`${book}:${c1}`);
      const last = this.chapters.get(`${book}:${c2}`);
      if (!first || !last) return null;
      const whole = v1 === undefined && v2 === undefined;
      v1 ??= 1;
      v2 ??= last[last.length - 1].v;
      if (c2 < c1 || (c2 === c1 && v2 < v1)) return null;
      const got: Verse[] = [];
      for (let ch = c1; ch <= c2; ch++)
        for (const x of this.chapters.get(`${book}:${ch}`) ?? [])
          if ((ch > c1 || x.v >= v1) && (ch < c2 || x.v <= v2)) got.push({ ch, v: x.v, text: x.text });
      if (!got.length) return null;
      const prev = verses[verses.length - 1];
      if (prev && !(got[0].ch === prev.ch && got[0].v === prev.v + 1) && !(got[0].ch === prev.ch + 1 && got[0].v === 1))
        got[0] = { ...got[0], gap: true };
      verses.push(...got);
      spans.push(span(c1, v1, c2, v2, whole, one, verseMode && !whole ? chapter : undefined));
      for (let ch = c1; ch <= c2; ch++) chapters.add(ch);
      chapter = c2;
    }
    return { book, verses, ref: `${bookName(book, chapters.size === 1)} ${spans.join(", ")}` };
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
