import type { Passage } from "./bible.ts";

export type FormatId = "plain" | "block" | "long";

export interface FormatOptions {
  smartPunctuation: boolean;
  boldQuotes: boolean;
  longBlockquote: boolean;
}

export const FORMATS: readonly { id: FormatId; name: string; desc: string }[] = [
  { id: "plain", name: "Plain text", desc: "Reference, then the passage as one paragraph" },
  { id: "block", name: "Blockquote", desc: "Reference, then the passage, in a blockquote" },
  { id: "long", name: "Long passage", desc: "Reference, then each verse with its number, separated by blank lines" },
];

/** Curly quotes and em dashes. */
export function smarten(s: string): string {
  return s
    .replace(/--/g, "—")
    .replace(/(^|[\s(\[{—–-])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s(\[{—–“-])'/g, "$1‘")
    .replace(/'/g, "’");
}

/** Turn BibleGateway markup into plain Markdown. */
export function cleanVerse(text: string, o: Pick<FormatOptions, "smartPunctuation" | "boldQuotes">): string {
  const t = text
    // Old Testament quotations: <b class="quote">text** (the closing tag is lost in conversion)
    .replace(/<b class="quote">(.*?)\*\*/g, o.boldQuotes ? "**$1**" : "$1")
    .replace(/<\/?b[^>]*>/g, "")
    .replace(/<em>(.*?)<\/em>/g, "*$1*")
    .replace(/<i>(.*?)<\/i>/g, "*$1*")
    .replace(/(\S)_Selah_/g, "$1 _Selah_")
    .replace(/_Selah_/g, "*Selah*")
    .replace(/\*\*\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return o.smartPunctuation ? smarten(t) : t;
}

/** The text to insert for one passage. */
export function format(passage: Passage, fmt: FormatId, o: FormatOptions): string {
  const { ref, verses } = passage;
  const body = verses.map((x) => cleanVerse(x.text, o));
  if (fmt === "plain" || fmt === "block") {
    // An ellipsis where verses are skipped (Luke 16:29, 31), and no space after a verse that
    // ends in a dash: "the Holy Spirit—that I have…"
    const joined = body.reduce(
      (acc, t, i) => (!acc ? t : verses[i].gap ? `${acc} … ${t}` : /[—–-]$/.test(acc) ? acc + t : `${acc} ${t}`),
      "",
    );
    return `${fmt === "block" ? ">" : ""}${ref} ${joined}`;
  }
  const multiChapter = verses[0].ch !== verses[verses.length - 1].ch;
  const lines = verses.map((x, i) => {
    const newChapter = i === 0 || x.ch !== verses[i - 1].ch;
    const num = multiChapter && newChapter ? `${x.ch}:${x.v}` : `${x.v}`;
    return `<sup>${num}</sup> ${body[i]}`;
  });
  const out = [ref, ...lines].join("\n\n");
  return o.longBlockquote ? out.split("\n").map((l) => ">" + l).join("\n") : out;
}

/** The text to insert for several passages: each formatted on its own, separated by a blank line. */
export function formatAll(passages: Passage[], fmt: FormatId, o: FormatOptions): string {
  return passages.map((p) => format(p, fmt, o)).join("\n\n");
}
