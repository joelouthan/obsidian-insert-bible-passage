import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { BibleIndex, chapterOf, parseChapter } from "../src/bible.ts";
import { format, type FormatOptions } from "../src/format.ts";
import { bookIndex } from "../src/books.ts";

// A chapter file as BibleGateway-to-Obsidian writes it.
const chapter = (verses: [number, string][], nav = "[[Gen 2|Genesis 2 →]]") =>
  `# Chapter\n\n${nav}\n\n***\n\n\n` + verses.map(([v, t]) => `###### ${v} \n${t} \n`).join("\n") + `\n***\n\n${nav}\n`;

const OPTS: FormatOptions = { smartPunctuation: true, boldQuotes: false, longBlockquote: true };

function sample(): BibleIndex {
  const idx = new BibleIndex();
  const add = (book: string, ch: number, verses: [number, string][]) => idx.add(bookIndex(book)!, ch, parseChapter(chapter(verses)));
  add("John", 3, [
    [16, "For God loved the world in this way: He gave his one and only Son, so that everyone who believes in him will not perish but have eternal life."],
    [17, "For God did not send his Son into the world to condemn the world, but to save the world through him."],
    [18, "Anyone who believes in him is not condemned."],
  ]);
  add("Romans", 8, [[38, "For I am persuaded that neither death nor life,"], [39, "nor any other created thing will be able to separate us from the love of God that is in Christ Jesus our Lord."]]);
  add("Romans", 9, [[1, "I speak the truth in Christ--I am not lying; my conscience testifies to me through the Holy Spirit--"], [2, "that I have great sorrow and unceasing anguish in my heart."]]);
  add("Jude", 1, [[3, "Dear friends, contend for the faith that was delivered to the saints once for all."]]);
  add("Psalms", 3, [[2, 'Many say about me, "There is no help for him in God."_Selah_']]);
  add("Matthew", 3, [[3, 'For he is the one spoken of through the prophet Isaiah, who said: <b class="quote">Prepare the way for the Lord;** <b class="quote">make his paths straight!**']]);
  add("Matthew", 17, [[20, 'Nothing will be impossible for you."The Second Prediction of His Death'], [22, "As they were gathering together in Galilee"]]);
  add("2 Kings", 5, [[19, 'So he said to him, "Go in peace."Gehazi\'s Greed Punished After Naaman had traveled a short distance from Elisha,']]);
  return idx.finish();
}

test("chapterOf: folder and file names", () => {
  assert.deepEqual(chapterOf("01 Genesis", "Gen 1"), { book: 0, ch: 1 });
  assert.deepEqual(chapterOf("62 1 John", "1 John 5"), { book: 61, ch: 5 });
  assert.deepEqual(chapterOf("Psalms", "Psalm 119"), { book: 18, ch: 119 });
  assert.deepEqual(chapterOf("Bible", "Rom 8"), { book: 44, ch: 8 });
  assert.equal(chapterOf("59 James", "James"), null); // the book's overview note
  assert.equal(chapterOf("Notes", "Meeting 3"), null);
});

test("parseChapter: verses, navigation, and glued headings", () => {
  const vs = parseChapter(chapter([[1, "In the beginning."], [2, 'Said "Hi."The Fall of Man'], [3, "Then."]]));
  assert.deepEqual(vs, [{ v: 1, text: "In the beginning." }, { v: 2, text: 'Said "Hi."' }, { v: 3, text: "Then." }]);
  // Front matter and omitted verses
  assert.deepEqual(parseChapter("---\naliases: [Gen 1]\n---\n###### 20\nA.\n\n###### 22\nB.\n"), [{ v: 20, text: "A." }, { v: 22, text: "B." }]);
});

test("lookup: references", () => {
  const idx = sample();
  const ref = (q: string) => idx.lookup(q)?.ref ?? null;
  assert.equal(ref("John 3:16"), "John 3:16");
  assert.equal(ref("jn 3.16-18"), "John 3:16–18");
  assert.equal(ref("John 3"), "John 3");
  assert.equal(ref("Rom 8:38-9:2"), "Romans 8:38–9:2");
  assert.equal(ref("Romans 8-9"), "Romans 8–9");
  assert.equal(ref("Jude 3"), "Jude 3");
  assert.equal(ref("Ps 3:2"), "Psalm 3:2");
  assert.equal(ref("John 3:16-"), "John 3:16"); // still typing
  assert.equal(ref("John 4"), null); // not in the vault
  assert.equal(ref("John 3:18-16"), null);
  assert.equal(ref("eternal life"), null);
  assert.equal(idx.lookup("Rom 8:38-9:2")!.verses.length, 4);
});

test("search: words and phrases", () => {
  const idx = sample();
  const refs = (q: string) => idx.search(q).map((p) => p.ref);
  assert.deepEqual(refs("world son"), ["John 3:16", "John 3:17"]);
  assert.deepEqual(refs("eternal li"), ["John 3:16"]);
  assert.deepEqual(refs('"save the world"'), ["John 3:17"]);
  assert.deepEqual(refs('"world save"'), []);
  assert.deepEqual(refs("x"), []);
});

test("format: plain, block, long", () => {
  const idx = sample();
  const p = idx.lookup("John 3:16-17")!;
  assert.match(format(p, "plain", OPTS), /^John 3:16–17 For God loved .* eternal life\. For God did not/);
  assert.match(format(p, "block", OPTS), /^>John 3:16–17 For God/);
  assert.equal(
    format(idx.lookup("Rom 8:39-9:2")!, "long", OPTS),
    ">Romans 8:39–9:2\n>\n><sup>8:39</sup> nor any other created thing will be able to separate us from the love of God that is in Christ Jesus our Lord.\n>\n><sup>9:1</sup> I speak the truth in Christ—I am not lying; my conscience testifies to me through the Holy Spirit—\n>\n><sup>2</sup> that I have great sorrow and unceasing anguish in my heart.",
  );
  assert.match(format(idx.lookup("John 3:16")!, "long", { ...OPTS, longBlockquote: false }), /^John 3:16\n\n<sup>16<\/sup> For God/);
});

test("format: cleanup of BibleGateway markup", () => {
  const idx = sample();
  // no space after a verse ending in a dash
  assert.match(format(idx.lookup("Rom 9:1-2")!, "plain", OPTS), /Holy Spirit—that I have/);
  assert.equal(format(idx.lookup("Ps 3:2")!, "plain", OPTS), "Psalm 3:2 Many say about me, “There is no help for him in God.” *Selah*");
  assert.equal(format(idx.lookup("Ps 3:2")!, "plain", { ...OPTS, smartPunctuation: false }), 'Psalm 3:2 Many say about me, "There is no help for him in God." *Selah*');
  assert.match(format(idx.lookup("Matt 3:3")!, "plain", OPTS), /said: Prepare the way for the Lord; make his paths straight!$/);
  assert.match(format(idx.lookup("Matt 3:3")!, "plain", { ...OPTS, boldQuotes: true }), /said: \*\*Prepare the way for the Lord;\*\* \*\*make/);
  assert.match(format(idx.lookup("Matt 17:20")!, "plain", OPTS), /impossible for you\.”$/);
  assert.match(format(idx.lookup("2 Kgs 5:19")!, "plain", OPTS), /“Go in peace\.” After Naaman/);
});

// Optional: check a whole Bible. BIBLE_DIR=/path/to/vault/Scripture npm test
const dir = process.env.BIBLE_DIR;
test("whole Bible in BIBLE_DIR", { skip: !dir && "set BIBLE_DIR to run" }, () => {
  const idx = new BibleIndex();
  for (const folder of readdirSync(dir!)) {
    const path = join(dir!, folder);
    if (!statSync(path).isDirectory()) continue;
    for (const file of readdirSync(path)) {
      const at = file.endsWith(".md") && chapterOf(folder, file.slice(0, -3));
      if (at) idx.add(at.book, at.ch, parseChapter(readFileSync(join(path, file), "utf8")));
    }
  }
  idx.finish();
  assert.ok(idx.all.length > 30000, `only ${idx.all.length} verses`);
  const glued = idx.all.filter((x) => /[a-z.?!;:,][”"'’]?[A-Z][a-z]/.test(x.text.replace(/<[^>]+>/g, " ")));
  assert.deepEqual(glued.map((x) => `${x.book}:${x.ch}:${x.v}`), [], "verses with a heading glued on");
  for (const q of ["Genesis 1:1", "Psalm 119:176", "Revelation 22:21", "Obadiah 21", "3 John 15"]) assert.ok(idx.lookup(q), q);
});
