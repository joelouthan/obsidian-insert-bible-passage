# Changelog

All notable changes to Insert Bible Passage are listed here. Versions follow [Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-09

### Added

- **Lists of references.** Search for several passages at once, separated by semicolons: `2 Tim. 3:15–17; Is. 8:20; Luke 16:29,31; Eph. 2:20`. Each reference is inserted as its own passage in the chosen format, separated by a blank line.
  - A reference without a book uses the previous book: `John 3:16; 4:1`.
  - Commas continue a reference: `Luke 16:29, 31` is one passage of two verses, and `Psalms 1, 2` is two chapters.
- **Ellipsis for skipped verses.** In plain text and blockquotes, a passage that skips verses has `…` in the gap: "…they should listen to them.’ … “But he told him…".

### Changed

- Selected text of up to 500 characters (was 60) is used as the search, so you can select a long list of references in your note and replace it with the passages.

## [0.1.0] - 2026-12-09

First release.

### Added

- **Insert passage** command: search the Bible in your vault by reference (`John 3:16-18`, `Rom 8:38-9:2`, `Psalm 23`, `Jude 3`) or by words (`faith hope love`, `"the word became flesh"`), then insert the passage at the cursor.
- Three formats: **Plain text**, **Blockquote**, and **Long passage** (each verse numbered with `<sup>`, separated by blank lines).
- Reads the folder layout created by [BibleGateway-to-Obsidian](https://github.com/selfire1/BibleGateway-to-Obsidian), with or without number prefixes on the book folders.
- Cleans up BibleGateway markup in the inserted text: section headings glued onto verses, `<b class="quote">` Old Testament quotations, `<em>` italics, *Selah*, and straight quotes and `--`.
- Settings: Bible folder, typographic punctuation, bold Old Testament quotations, and long passage in a blockquote.
