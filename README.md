# Insert Bible Passage

Quote Scripture without leaving the page. Search the Bible that's already in your vault by **reference** or by **words**, choose how the passage should look, and it's inserted at the cursor.

![Insert Bible Passage demo: searching for a passage, choosing a format, and inserting it](demo.gif)

1. Run **Insert Bible Passage: Insert passage** (assign it a hotkey).
2. Type `John 3:16-17`, or `loved the world`, and press <kbd>Enter</kbd>.
3. Choose **Plain text**, **Blockquote**, or **Long passage**.

Everything works offline. The plugin reads your own Bible files and never contacts a server.

## The three formats

**Plain text**: the reference, then the passage as one paragraph.

```markdown
John 3:16–17 For God loved the world in this way: He gave his one and only Son, so that everyone who believes in him will not perish but have eternal life. For God did not send his Son into the world to condemn the world, but to save the world through him.
```

**Blockquote**: the same, in a blockquote.

```markdown
>John 3:16–17 For God loved the world in this way: He gave his one and only Son, …
```

**Long passage**: the reference, then each verse with its number, separated by blank lines. When a passage crosses chapters, the first verse of each chapter shows the chapter too.

```markdown
>Romans 8:39–9:2
>
><sup>8:39</sup> nor height nor depth, nor any other created thing will be able to separate us from the love of God that is in Christ Jesus our Lord.
>
><sup>9:1</sup> I speak the truth in Christ—I am not lying; my conscience testifies to me through the Holy Spirit—
>
><sup>2</sup> that I have great sorrow and unceasing anguish in my heart.
```

The output is plain Markdown plus `<sup>`, so it renders the same in Obsidian and in static site generators such as mdBook, Jekyll, and Hugo. Your last choice is offered first next time.

### Lists of passages

A list of references inserts one passage per reference, each in the chosen format, separated by a blank line. Where a reference skips verses, plain text and blockquotes put an ellipsis (…) in the gap. Long passages show it by their verse numbers.

```markdown
>Isaiah 8:20 Go to God’s instruction and testimony! If they do not speak according to this word, there will be no dawn for them.

>Luke 16:29, 31 “But Abraham said, ‘They have Moses and the prophets; they should listen to them.’ … “But he told him, ‘If they don’t listen to Moses and the prophets, they will not be persuaded if someone rises from the dead.’”
```

## Searching

| Type | Finds |
| --- | --- |
| `John 3:16` | One verse |
| `jn 3.16-18` | A range. Abbreviations, any case, and `.` as the separator all work. |
| `Rom 8:38-9:2` | A range across chapters |
| `Psalm 23` | A whole chapter |
| `Romans 8-9` | Several whole chapters |
| `Jude 3` | A verse of a one-chapter book (Obadiah, Philemon, 2 John, 3 John, Jude) |
| `Luke 16:29, 31` | Separate verses of one chapter, as one passage |
| `2 Tim. 3:15–17; Is. 8:20; Eph. 2:20` | Several passages, separated by semicolons |
| `faith hope love` | Verses containing all the words, in any order. Verses with the words in that order come first. |
| `"the word became flesh"` | Verses containing that exact phrase |

Book names follow common usage: `Gen`, `Ex`, `Ps`, `Mt`, `Jn`, `1 Cor`, `1Cor`, `I Corinthians`, `First Corinthians`, `Rev`, and so on. Word search ignores case and punctuation and matches the last word as you type it, so `eternal li` already finds "eternal life". Up to 100 verses are listed.

In a list, a semicolon starts a new reference and a comma continues the same one. A reference without a book uses the book before it: `John 3:16; 4:1` is John 3:16 and John 4:1. After a verse, a number following a comma is another verse in the same chapter: in `Luke 16:29, 31`, the 31 is verse 31.

If text is selected when you run the command, it's used as the search. Select a reference or a list of references you've typed, run the command, and the passages replace it.

## Your Bible files

**The plugin includes no Bible text.** It quotes the Bible files you already keep in your vault, so you can use any translation you're licensed to use.

It's built for the folder layout that [BibleGateway-to-Obsidian](https://github.com/selfire1/BibleGateway-to-Obsidian) creates: one folder per book, one note per chapter, and each verse under a heading that is only its number.

```text
Scripture/
├── 01 Genesis/
│   ├── Gen 1.md
│   ├── Gen 2.md
│   └── …
├── 02 Exodus/
└── …
```

```markdown
# Genesis 1

[[Genesis]] | [[Gen 2|Genesis 2 →]]

***

###### 1
In the beginning God created the heavens and the earth.

###### 2
Now the earth was formless and empty, …
```

The details are flexible:

- **Book folders** can have a number prefix or not (`01 Genesis` or `Genesis`). If the folder isn't named after a book, the book is taken from the note's name (`Gen 1.md`, `Genesis 1.md`).
- **Verse headings** can be any level (`#` to `######`).
- **Other content is ignored:** navigation links, `***` rules, front matter, other headings, and notes without a chapter number (such as a book's overview note).

Whatever you use to get your Bible, respect its copyright. Many translations limit how much of the text you may copy; some, such as the WEB and KJV, are public domain.

### Cleanup

BibleGateway's HTML doesn't always convert cleanly to Markdown. The plugin fixes these problems in what it inserts. Your Bible files are never changed.

- **Section headings glued onto verses.** Without editorial headers, a heading's text is left stuck to the end of the verse before it, as in `…impossible for you."The Second Prediction of His Death`. It's removed.
- **Old Testament quotations**, marked `<b class="quote">…**`. They become plain text, or bold if you choose.
- **Italics** in `<em>` or `<i>` become Markdown italics, and *Selah* is set apart from the verse.
- **A verse ending in a dash** joins the next verse without a space: "the Holy Spirit—that I have great sorrow".
- **Straight quotes and `--`** become curly quotes and em dashes (you can turn this off).

## Settings

| Setting | Default | Notes |
| --- | --- | --- |
| Bible folder | `Scripture` | The folder that holds the book folders. Use `/` to search the whole vault. |
| Typographic punctuation | on | Curly quotes, and `--` → `—`. |
| Bold Old Testament quotations | off | Keeps the bold some translations, such as the CSB, use for Old Testament quotations in the New Testament. |
| Long passage in a blockquote | on | Off inserts a long passage as ordinary paragraphs. |

The plugin re-reads your Bible within a couple of seconds whenever a note in the Bible folder changes.

## Getting started

1. Put a Bible in your vault (see [Your Bible files](#your-bible-files)).
2. Install **Insert Bible Passage** from Community plugins and enable it.
3. Set **Bible folder** to the folder that holds the book folders.
4. In **Settings → Hotkeys**, assign a hotkey to **Insert Bible Passage: Insert passage**.

### Manual install

Download `main.js` and `manifest.json` from the [latest release](../../releases/latest). Put them in `<vault>/.obsidian/plugins/insert-bible-passage/`, then enable the plugin.

## Limitations

- Only English book names are recognized, and only the 66-book Protestant canon.
- One translation at a time: the one in the **Bible folder**.
- A list is all or nothing: if one reference in it doesn't exist in your Bible, the list isn't found.
- Notes are needed for every chapter you quote. A missing chapter simply isn't found.

## Development

```bash
npm install
npm test          # parser and format tests (Node 22.6+)
npm run build     # type-check and bundle main.js
BIBLE_DIR=/path/to/vault/Scripture npm test       # also check every verse of a full Bible
VAULT=/path/to/vault npm run install-plugin       # build and copy into a vault
```

Releases are built by GitHub Actions: push a tag that matches the version in `manifest.json` (for example `git tag 0.1.0 && git push origin 0.1.0`), then publish the draft release it creates.

## License

[MIT](LICENSE)
