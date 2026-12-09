// The 66 books, in canonical order, with the abbreviations accepted in searches and file names.
export const BOOKS: readonly { name: string; abbr: readonly string[] }[] = [
  { name: "Genesis", abbr: ["Gen", "Ge", "Gn"] },
  { name: "Exodus", abbr: ["Exod", "Exo", "Ex"] },
  { name: "Leviticus", abbr: ["Lev", "Lv"] },
  { name: "Numbers", abbr: ["Num", "Nu", "Nm"] },
  { name: "Deuteronomy", abbr: ["Deut", "Dt"] },
  { name: "Joshua", abbr: ["Josh", "Jos"] },
  { name: "Judges", abbr: ["Judg", "Jdg"] },
  { name: "Ruth", abbr: ["Ru", "Rth"] },
  { name: "1 Samuel", abbr: ["1 Sam", "1 Sa"] },
  { name: "2 Samuel", abbr: ["2 Sam", "2 Sa"] },
  { name: "1 Kings", abbr: ["1 Kgs", "1 Ki"] },
  { name: "2 Kings", abbr: ["2 Kgs", "2 Ki"] },
  { name: "1 Chronicles", abbr: ["1 Chron", "1 Chr", "1 Ch"] },
  { name: "2 Chronicles", abbr: ["2 Chron", "2 Chr", "2 Ch"] },
  { name: "Ezra", abbr: ["Ezr"] },
  { name: "Nehemiah", abbr: ["Neh"] },
  { name: "Esther", abbr: ["Esth", "Est"] },
  { name: "Job", abbr: ["Jb"] },
  { name: "Psalms", abbr: ["Psalm", "Pss", "Psa", "Ps"] },
  { name: "Proverbs", abbr: ["Prov", "Prv", "Pro", "Pr"] },
  { name: "Ecclesiastes", abbr: ["Eccles", "Eccl", "Ecc", "Qoh"] },
  { name: "Song of Solomon", abbr: ["Song of Songs", "Song", "Sg"] },
  { name: "Isaiah", abbr: ["Isa", "Is"] },
  { name: "Jeremiah", abbr: ["Jer"] },
  { name: "Lamentations", abbr: ["Lam"] },
  { name: "Ezekiel", abbr: ["Ezek", "Eze", "Ezk"] },
  { name: "Daniel", abbr: ["Dan", "Dn"] },
  { name: "Hosea", abbr: ["Hos"] },
  { name: "Joel", abbr: ["Jl"] },
  { name: "Amos", abbr: ["Am"] },
  { name: "Obadiah", abbr: ["Obad", "Ob"] },
  { name: "Jonah", abbr: ["Jon", "Jnh"] },
  { name: "Micah", abbr: ["Mic"] },
  { name: "Nahum", abbr: ["Nah"] },
  { name: "Habakkuk", abbr: ["Hab"] },
  { name: "Zephaniah", abbr: ["Zeph", "Zep"] },
  { name: "Haggai", abbr: ["Hag"] },
  { name: "Zechariah", abbr: ["Zech", "Zec"] },
  { name: "Malachi", abbr: ["Mal"] },
  { name: "Matthew", abbr: ["Matt", "Mt"] },
  { name: "Mark", abbr: ["Mrk", "Mk"] },
  { name: "Luke", abbr: ["Luk", "Lk"] },
  { name: "John", abbr: ["Jhn", "Jn"] },
  { name: "Acts", abbr: ["Ac"] },
  { name: "Romans", abbr: ["Rom", "Ro", "Rm"] },
  { name: "1 Corinthians", abbr: ["1 Cor", "1 Co"] },
  { name: "2 Corinthians", abbr: ["2 Cor", "2 Co"] },
  { name: "Galatians", abbr: ["Gal"] },
  { name: "Ephesians", abbr: ["Eph"] },
  { name: "Philippians", abbr: ["Phil", "Php"] },
  { name: "Colossians", abbr: ["Col"] },
  { name: "1 Thessalonians", abbr: ["1 Thess", "1 Thes", "1 Th"] },
  { name: "2 Thessalonians", abbr: ["2 Thess", "2 Thes", "2 Th"] },
  { name: "1 Timothy", abbr: ["1 Tim", "1 Ti"] },
  { name: "2 Timothy", abbr: ["2 Tim", "2 Ti"] },
  { name: "Titus", abbr: ["Tit"] },
  { name: "Philemon", abbr: ["Philem", "Phlm", "Phm"] },
  { name: "Hebrews", abbr: ["Heb"] },
  { name: "James", abbr: ["Jas", "Jm"] },
  { name: "1 Peter", abbr: ["1 Pet", "1 Pe", "1 Pt"] },
  { name: "2 Peter", abbr: ["2 Pet", "2 Pe", "2 Pt"] },
  { name: "1 John", abbr: ["1 Jn", "1 Jhn"] },
  { name: "2 John", abbr: ["2 Jn", "2 Jhn"] },
  { name: "3 John", abbr: ["3 Jn", "3 Jhn"] },
  { name: "Jude", abbr: ["Jud"] },
  { name: "Revelation", abbr: ["Revelations", "Rev", "Re", "Rv"] },
];

const PREFIXES: Record<string, string[]> = {
  "1": ["1 ", "1", "1st ", "i ", "first "],
  "2": ["2 ", "2", "2nd ", "ii ", "second "],
  "3": ["3 ", "3", "3rd ", "iii ", "third "],
};

/** Lowercase name or abbreviation → book index. "1 John", "1John", "I John", "First John" all map to 1 John. */
export const ALIAS = new Map<string, number>();
BOOKS.forEach(({ name, abbr }, i) => {
  for (const form of [name, ...abbr]) {
    const m = /^([123]) (.+)$/.exec(form);
    const forms = m ? PREFIXES[m[1]].map((p) => p + m[2]) : [form];
    for (const f of forms) ALIAS.set(f.toLowerCase(), i);
  }
});

/** Regex alternation of every alias, longest first so "1 John" wins over "John". */
export const ALIAS_PATTERN = [...ALIAS.keys()]
  .sort((a, b) => b.length - a.length)
  .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  .join("|");

/** Book index for a name or abbreviation, ignoring case and a trailing period. */
export function bookIndex(name: string): number | undefined {
  return ALIAS.get(name.trim().replace(/\.$/, "").toLowerCase());
}
