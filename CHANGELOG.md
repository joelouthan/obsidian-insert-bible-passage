# Changelog

All notable changes to Insert Bible Passage are listed here. Versions follow [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-09

First release.

### Added

- **Insert passage** command: search the Bible in your vault by reference (`John 3:16-18`, `Rom 8:38-9:2`, `Psalm 23`, `Jude 3`) or by words (`faith hope love`, `"the word became flesh"`), then insert the passage at the cursor.
- Three formats: **Plain text**, **Blockquote**, and **Long passage** (each verse numbered with `<sup>`, separated by blank lines).
- Reads the folder layout created by [BibleGateway-to-Obsidian](https://github.com/selfire1/BibleGateway-to-Obsidian), with or without number prefixes on the book folders.
- Cleans up BibleGateway markup in the inserted text: section headings glued onto verses, `<b class="quote">` Old Testament quotations, `<em>` italics, *Selah*, and straight quotes and `--`.
- Settings: Bible folder, typographic punctuation, bold Old Testament quotations, and long passage in a blockquote.
