import { type App, type Editor, Notice, Plugin, PluginSettingTab, Setting, SuggestModal, type TAbstractFile, TFile, normalizePath } from "obsidian";
import { BibleIndex, chapterOf, parseChapter, type Passage } from "./bible.ts";
import { FORMATS, type FormatId, type FormatOptions, cleanVerse, format } from "./format.ts";

interface Settings extends FormatOptions {
  folder: string;
  lastFormat: FormatId;
}

const DEFAULTS: Settings = {
  folder: "Scripture",
  smartPunctuation: true,
  boldQuotes: false,
  longBlockquote: true,
  lastFormat: "plain",
};

export default class InsertBiblePassagePlugin extends Plugin {
  declare settings: Settings;
  index: BibleIndex | null = null;
  private building: Promise<BibleIndex> | null = null;
  private timer: number | undefined;

  async onload(): Promise<void> {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.addSettingTab(new SettingsTab(this.app, this));

    this.addCommand({
      id: "insert-passage",
      name: "Insert passage",
      editorCallback: async (editor) => {
        const index = this.index ?? (await this.build());
        if (!index.all.length) {
          new Notice(`Insert Bible Passage: no verses found in "${this.settings.folder}". Check the Bible folder in settings.`);
          return;
        }
        const sel = editor.getSelection().trim();
        new PassageModal(this, editor, sel.length < 60 ? sel : "").open();
      },
    });

    this.app.workspace.onLayoutReady(() => {
      void this.build();
      const touched = (path: string) => {
        if (this.inFolder(path)) this.scheduleRebuild();
      };
      const onFile = (f: TAbstractFile) => touched(f.path);
      this.registerEvent(this.app.vault.on("modify", onFile));
      this.registerEvent(this.app.vault.on("create", onFile));
      this.registerEvent(this.app.vault.on("delete", onFile));
      this.registerEvent(
        this.app.vault.on("rename", (f, oldPath) => {
          touched(f.path);
          touched(oldPath);
        }),
      );
    });
  }

  onunload(): void {
    window.clearTimeout(this.timer);
  }

  private folderPrefix(): string {
    const f = normalizePath(this.settings.folder);
    return f === "/" ? "" : f + "/";
  }

  private inFolder(path: string): boolean {
    return path.startsWith(this.folderPrefix());
  }

  scheduleRebuild(): void {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.build(), 2000);
  }

  /** Read every chapter file under the Bible folder. About 1,200 files; takes well under a second. */
  build(): Promise<BibleIndex> {
    this.building ??= (async () => {
      const index = new BibleIndex();
      const files = this.app.vault.getMarkdownFiles().filter((f) => this.inFolder(f.path));
      await Promise.all(
        files.map(async (f: TFile) => {
          const at = chapterOf(f.parent?.name ?? "", f.basename);
          if (at) index.add(at.book, at.ch, parseChapter(await this.app.vault.cachedRead(f)));
        }),
      );
      this.index = index.finish();
      return this.index;
    })().finally(() => {
      this.building = null;
    });
    return this.building;
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }
}

class PassageModal extends SuggestModal<Passage> {
  constructor(
    private plugin: InsertBiblePassagePlugin,
    private editor: Editor,
    private initial: string,
  ) {
    super(plugin.app);
    this.setPlaceholder('Reference (John 3:16-18, Ps 23, Rom 8:38-9:2) or words ("exact phrase")');
    this.setInstructions([
      { command: "↑↓", purpose: "to navigate" },
      { command: "↵", purpose: "to choose a format" },
      { command: "esc", purpose: "to dismiss" },
    ]);
    this.limit = 100;
    this.emptyStateText = "No matching verses.";
  }

  onOpen(): void {
    super.onOpen();
    if (this.initial) {
      this.inputEl.value = this.initial;
      this.inputEl.dispatchEvent(new Event("input"));
    }
  }

  getSuggestions(query: string): Passage[] {
    const index = this.plugin.index;
    if (!index) return [];
    const passage = index.lookup(query);
    return passage ? [passage] : index.search(query, this.limit);
  }

  renderSuggestion(p: Passage, el: HTMLElement): void {
    el.createDiv({ text: p.ref });
    const text = p.verses
      .map((x) => cleanVerse(x.text, { smartPunctuation: true, boldQuotes: false }))
      .join(" ")
      .replace(/\*/g, "");
    el.createEl("small", { text: text.length > 220 ? text.slice(0, 220) + "…" : text });
  }

  onChooseSuggestion(p: Passage): void {
    new FormatModal(this.plugin, this.editor, p).open();
  }
}

class FormatModal extends SuggestModal<(typeof FORMATS)[number]> {
  constructor(
    private plugin: InsertBiblePassagePlugin,
    private editor: Editor,
    private passage: Passage,
  ) {
    super(plugin.app);
    this.setPlaceholder(`Insert ${passage.ref} as…`);
  }

  getSuggestions(query: string) {
    const last = this.plugin.settings.lastFormat;
    return [...FORMATS]
      .sort((a, b) => Number(b.id === last) - Number(a.id === last))
      .filter((f) => f.name.toLowerCase().includes(query.toLowerCase()));
  }

  renderSuggestion(f: (typeof FORMATS)[number], el: HTMLElement): void {
    el.createDiv({ text: f.name });
    el.createEl("small", { text: f.desc });
  }

  async onChooseSuggestion(f: (typeof FORMATS)[number]): Promise<void> {
    const s = this.plugin.settings;
    let text = format(this.passage, f.id, s);
    if (f.id !== "plain") {
      // Blockquotes must start on their own line.
      const cur = this.editor.getCursor("from");
      if (this.editor.getLine(cur.line).slice(0, cur.ch).trim()) text = "\n\n" + text;
      text += "\n";
    }
    this.editor.replaceSelection(text);
    s.lastFormat = f.id;
    await this.plugin.saveSettings();
  }
}

class SettingsTab extends PluginSettingTab {
  constructor(
    app: App,
    private plugin: InsertBiblePassagePlugin,
  ) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    const s = this.plugin.settings;
    const save = () => this.plugin.saveSettings();
    containerEl.empty();

    new Setting(containerEl)
      .setName("Bible folder")
      .setDesc("The folder that holds one folder per book (for example Scripture/01 Genesis/Gen 1.md).")
      .addText((t) =>
        t
          .setPlaceholder("Scripture")
          .setValue(s.folder)
          .onChange(async (v) => {
            s.folder = v.trim().replace(/\/+$/, "");
            await save();
            this.plugin.scheduleRebuild();
          }),
      );
    new Setting(containerEl)
      .setName("Typographic punctuation")
      .setDesc("Use curly quotes, and turn -- into an em dash (—).")
      .addToggle((t) =>
        t.setValue(s.smartPunctuation).onChange(async (v) => {
          s.smartPunctuation = v;
          await save();
        }),
      );
    new Setting(containerEl)
      .setName("Bold Old Testament quotations")
      .setDesc("Keep the bold that some translations, such as the CSB, use for Old Testament quotations in the New Testament.")
      .addToggle((t) =>
        t.setValue(s.boldQuotes).onChange(async (v) => {
          s.boldQuotes = v;
          await save();
        }),
      );
    new Setting(containerEl)
      .setName("Long passage in a blockquote")
      .setDesc("Start each line of a long passage with >.")
      .addToggle((t) =>
        t.setValue(s.longBlockquote).onChange(async (v) => {
          s.longBlockquote = v;
          await save();
        }),
      );
  }
}
