# kanjiman

A Ruby script that builds one JSON dataset of **kanji** (readings, meanings, levels, ranks, stroke order, variants, phonetic families) and the **words that contain them** (給 → 給料, 供給, 支給, …), so an app can look up compounds by their constituent kanji.

## Prerequisites

- **Ruby ≥ 3.1** (developed on 3.4.5) with **Bundler** (ships with Ruby).
- **Gems** from `kanjiman/Gemfile`: [`roo`](https://github.com/roo-rb/roo) (reads the `.xlsx` ranker), [`thor`](https://github.com/rails/thor) (command-line interface) and [`zstd-ruby`](https://github.com/SpringMT/zstd-ruby) (compresses the output). Versions are pinned in `Gemfile.lock`.
- **Network access** for the `download` step: GitHub (API + release assets), `raw.githubusercontent.com` and `web.archive.org`. Unauthenticated GitHub API calls are limited to 60/hour, which is plenty (3 per run).
- **Disk**: ~230 MB for downloaded sources, ~16 MB for the output (~81 MB uncompressed).
- **Memory**: the build peaks at ~1.5 GB RAM (JMdict is parsed in one go).
- **This repo checked out**: kanji JLPT / school grade / WaniKani levels (`data/letter_decks/`) and stroke paths (`data/characters/`) are read from this repository, so keep the script inside it.
- **The 2200 Kanji Frequency List spreadsheet** (manual step, see below).

### 2200 Kanji Frequency List (manual download)

`rank.general` comes from Patrick Kandrac's *2200 Kanji Frequency List* v1.3, which cannot be fetched automatically (ResearchGate needs a login) and is not committed here (`*.xlsx` in `input/` is gitignored).

1. Download `2200KFL1.3.xlsx` from <https://www.researchgate.net/publication/416718808_2200_Kanji_Frequency_List>.
2. Put it at `kanjiman/input/2200KFL1.3.xlsx`, or pass `--ranker /path/to/rankerfile.xlsx`.

If the default file is absent the build still works and prints a warning; kanji just won't have `rank.general` / `kfl_avg_rank`. A `--ranker` path that doesn't exist is an error.

## Setup

```sh
bundle install --gemfile kanjiman/Gemfile
```

The script loads `kanjiman/Gemfile` itself (via `bundler/setup`), so plain `ruby kanjiman/kanjiman.rb …` works from any directory; no `bundle exec` needed.

## Running

From the repository root:

```sh
ruby kanjiman/kanjiman.rb download   # fetch sources into parser_data/kanjiman/  (~1 min)
ruby kanjiman/kanjiman.rb build      # write kanjiman/dist/kanjiman.json.zst    (~30 s)
ruby kanjiman/kanjiman.rb all        # both (default when no command is given)
ruby kanjiman/kanjiman.rb help build # options of a command
```

| Option | Commands | Meaning |
|---|---|---|
| `--common-only` | build, all | Keep only JMdict words flagged common: ~18k words instead of ~178k |
| `--pretty` | build, all | Pretty-print the JSON (much larger) |
| `-o, --output PATH` | build, all | Output path (default `kanjiman/dist/kanjiman.json.zst`) |
| `--ranker PATH` | build, all | Kanji ranker spreadsheet for `rank.general` (default `kanjiman/input/2200KFL1.3.xlsx`) |
| `--force` | download, all | Re-download sources even if they already exist |

`build` also writes `meaning-changes.tsv` next to the output (see [Meaning order](#meaning-order)).

The output is JSON compressed with zstd. For plain JSON, run `zstd -d` on it, or pass `-o` a path that does not end in `.zst`.

`download` skips files that already exist, and always takes the **latest** releases of jmdict-simplified, JmdictFurigana and Open English WordNet, so re-run it with `--force` to refresh them. The source versions used are recorded in the output's `meta.sources`.

## Sources

| Data | Source | License |
|---|---|---|
| Kanji readings, meanings, stroke count, radical, grade, newspaper rank, variants | KANJIDIC2 via [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) | CC BY-SA 4.0 (EDRDG) |
| Kanji components | KRADFILE via jmdict-simplified | CC BY-SA 4.0 (EDRDG) |
| Kanji stroke paths, parts | [KanjiVG](https://kanjivg.tagaini.net/), via `data/characters/` in this repo | CC BY-SA 3.0 |
| Kanji `rank.general`, `kfl_avg_rank` | [2200 Kanji Frequency List](https://www.researchgate.net/publication/416718808_2200_Kanji_Frequency_List) v1.3, Patrick Kandrac | see publication |
| Kanji JLPT (N5–N1), school grade, WaniKani level | `data/letter_decks/{n,g,w}*.csv` in this repo (JLPT from Tanos) | CC BY |
| Words: spellings, readings, senses, common flag | JMdict (English) via jmdict-simplified | CC BY-SA 4.0 (EDRDG) |
| Example sentences | [Tatoeba](https://tatoeba.org/), as linked to JMdict senses (jmdict-examples-eng) | CC BY 2.0 FR |
| Per-kanji furigana of words | [JmdictFurigana](https://github.com/Doublevil/JmdictFurigana) | CC BY-SA 4.0 |
| Word JLPT level | [yomitan-jlpt-vocab](https://github.com/stephenmk/yomitan-jlpt-vocab) | CC BY-SA 4.0 |
| Word frequency rank | Leeds University internet corpus (via web.archive.org) | CC BY |
| Pitch accent of word readings | [Kanjium](https://github.com/mifunetoshiro/kanjium) `accents.txt` (pinned to its 2024-06-16 version) | CC BY-SA 4.0 |
| English lemmas and synonyms (meaning order only) | [Open English WordNet](https://github.com/globalwordnet/english-wordnet) | CC BY 4.0 |

If the app ships this data, the EDRDG licence requires attribution; see <https://www.edrdg.org/edrdg/licence.html>. Kanjium asks apps to show: "The pitch accent notation, verb particle data, phonetics, homonyms and other additions or modifications to EDICT, KANJIDIC or KRADFILE were provided by Uros O. through his free database."

## Output

```jsonc
{
  "meta": { "generated_at": "...", "languages": ["en"], "sources": { ... },
            "kanji_count": 10384, "word_count": 177533 },
  "kanji": {
    "給": {
      "on": ["キュウ"], "kun": ["たま.う", "たも.う", "-たま.え"], "nanori": ["きい"],
      "meanings": { "en": ["grant", "gift", "allow", "bestow on", "salary", "wage"] },
      "stroke_count": 12,
      "strokes": ["M27.4,15.25c0.31,1.21…", ...],   // SVG path per stroke, in stroke order
      "radical": 120,
      "components": ["口", "糸", "幺", "小", "个", "一"],   // KRADFILE: primitive radicals
      "parts": ["糸", "人", "合", "一", "口"],               // KanjiVG: larger parts too
      "variants": ["國", "囶", "圀"],                        // (shown for 国)
      "phonetic": { "component": "青", "reading": "セイ",    // (shown for 晴)
                    "family": ["青", "情", "精", "静", "清", "晴", "請", ...] },
      "level": { "jlpt": "N3", "jlpt_old": 2, "grade": 4, "wanikani": 27 },
      "rank": { "newspaper": 615, "general": 766 },
      "kfl_avg_rank": 812.69,
      "words": ["供給", "給料", "支給", "給与", "月給", ...]   // keys into "words", most useful first
    }
  },
  "words": {
    "給料": [
      {
        "id": "1230360",                   // JMdict entry id
        "spellings": ["給料"],
        "kana": [{ "text": "きゅうりょう", "accent": [1] }],   // pitch accent, see notes
        "furigana": [{ "t": "給", "r": "きゅう" }, { "t": "料", "r": "りょう" }],
        "meanings": [
          {
            "pos": ["n"],
            "gloss": { "en": ["salary", "wages", "pay"] },
            "examples": [{ "ja": "彼の給料では裕福になれないだろう。",
                           "translation": { "en": "He won't get fat on his salary." } }]
          }
        ],
        "common": true, "jlpt": "N3", "rank": 3559, "tags": ["Minna 1"]
      }
    ],
    "生物": [
      { "id": "1379430", "kana": [{ "text": "せいぶつ", "accent": [1, 0] }], "meanings": [{ "gloss": { "en": ["living thing", ...] } }], ... },
      { "id": "1379440", "kana": [{ "text": "なまもの", "accent": [2] }], "meanings": [{ "gloss": { "en": ["raw food", ...] } }], ... }
    ]
  }
}
```

Notes:

- **Languages.** Everything translatable is a `{ language: … }` map (`meanings`, `gloss`, example `translation`). Only English (`en`) is filled; other languages are meant to be added by translating the English text. Kanji meanings should be translated *after* the build, since their order is computed.
- **Kanji order**: `kanji` is written in 2200 KFL order (`rank.general`: 人, 一, 大, 日, …, 鮭), followed by the kanji outside that list by KANJIDIC newspaper frequency, then stroke count. JSON parsers in JavaScript, Ruby, Python etc. keep this key order, but the JSON spec doesn't promise it; sort by `rank.general` yourself if you need a guarantee.
- **Words** are keyed by their main spelling. Each key holds an array because different words can share a spelling (生物 せいぶつ "living thing" / なまもの "raw food", ~2k such keys), most useful first. A word is linked to a kanji when any of its `spellings` contains it, so occasionally the key is an alternative spelling (換 lists 取り替える because 取り換える is a spelling of it).
- A kanji's `words` are sorted: common first, then easier JLPT level, then corpus frequency (`rank`), then shorter. Single-kanji words (e.g. 給う) are included; filter on the key's kanji count for compounds only.
- Irregular, outdated and search-only spellings (JMdict `iK`/`oK`/`sK`) are dropped, so they don't link a word to a kanji.
- `furigana` readings are hiragana while kanji `on` readings are katakana; convert before matching (e.g. to group words by which reading of the kanji they use). ~4.7k words have no furigana.
- **Pitch accent** (`kana[].accent`): where the pitch drops, counted in morae (small ゃゅょ join the kana before them: きゅ・う・りょ・う).

  | Accent | Pattern | Example |
  |---|---|---|
  | `0` (flat) | first mora low, the rest high; a following particle stays high | 端 は**し**(**を**) |
  | `1` | first mora high, the rest low | 箸 **は**し(を) |
  | `n ≥ 2` | first mora low, morae 2…n high, the rest low; particle low | 橋 は**し**(を) |

  Several numbers mean several accepted pronunciations, most common first. Readings of one entry can differ (端: はし `[0]`, はな `[1]`), which is why it sits on each reading. Standard (Tokyo) Japanese. ~84k of 178k entries have it (17k of the 18k common ones); `accent` is omitted where unknown. For ~130 words Kanjium gives accents per part of speech; only the numbers are kept.
- **Strokes** are KanjiVG SVG paths in a `0 0 109 109` viewBox, one per stroke in writing order (6.4k kanji; rarer ones have none).
- **Examples** (~25k words) are curated Tatoeba sentences attached to a specific sense, usually one each.
- Absent fields are omitted rather than `null`. About 4.7k of the 10.4k kanji are rare ones with no words.

### About `rank.general` and `kfl_avg_rank`

The ORDER worksheet of the 2200 KFL lists each kanji (column `FORM`) with its rank in each of 14 sources (columns `Bunkacho`, `drama`, `Google`, `jisho.org`, `JPDB`, `KD`, `KUF`, `KUF新`, `MCD`, `Netflix`, `NKFR`, `WKFR`, `Novel 5K`, `Tokuhiro`; the INFO worksheet calls this the "frequency number", 1 = most frequent), and `AVG`, the average of those 14 ranks. E.g. 人 is ranked 1, 1, 2, 5, 1, 3, 4, 5, 28, 1, 1, 15, 1, 6 → AVG 5.29. The author's row order follows AVG only roughly (~80 kanji are placed out of strict AVG order). So:

- `rank.general` = the kanji's row position in ORDER (1 = 人, …, 2200 = 鮭)
- `kfl_avg_rank` = its average rank across the 14 sources (lower = more frequent), rounded to 2 decimals, if you'd rather sort by it

### Meaning order

KANJIDIC lists 給 as "salary, wage, gift, allow, grant, bestow on". But 給料 and 給与 mean "salary", so showing 給 = salary next to 給料 = salary teaches a learner nothing. Leading with "grant" lets 給 (grant) + 料 (fee) = salary make sense. The build reorders each kanji's English meanings with that goal:

1. Each meaning is compared with the kanji's 40 most useful compounds, weighted by position.
   - **Collision**: the compound's headline gloss *is* the meaning or a WordNet synonym of it (給料 "salary" vs 給 "salary"/"wage").
   - **Support**: the meaning or a synonym appears *inside* a gloss (月給 "monthly salary"), showing it is a productive sense of the kanji.
2. Collisions don't count when the compound restates the meaning through its other kanji: synonym compounds (希望 "hope": 望 also means hope; 犯罪 "crime": 罪 also means crime) and category/honorific suffixes 様 性 的 品 物 者 (女性, 神様, 薬品).
3. A meaning is **confusing** when its collisions clearly outweigh its support. Only if the *first* meaning is confusing does another take the lead: the clearest well-supported meaning that is not merely a synonym of it (犯 "crime" is not swapped for "offense"). If none qualifies, the first meaning stays. Otherwise KANJIDIC's order is kept (it usually starts with the core sense); confusing meanings move last.

About 150 kanji get a new first meaning (給 grant, 員 member, 園 garden, 市 city, 敗 defeat, 単 single, 到 reach, 豚 pig, 症 illness, …). It is a heuristic: some changes are debatable (開 open → unfold, 写 copy → describe, 借 borrow → rent). `dist/meaning-changes.tsv` lists every reordered kanji with the compounds that caused it; fix misses in `input/meaning_overrides.tsv`. With `--common-only` fewer compounds are considered, so the results differ somewhat.

### Variants and phonetic families

- `variants`: other forms of the same character (国 ↔ 國, 竜 ↔ 龍), from KANJIDIC2's variant codes resolved to characters, in both directions.
- `phonetic`: most kanji combine a meaning part (usually the radical) with a sound part shared by kanji read alike. A kanji joins the family of one of its KanjiVG `parts` when that part is a kanji, is not its classical radical, and both share an on reading, ignoring voicing (ハク ~ バク). Families need at least three members; a kanji in several keeps the largest. `reading` is the sound most members share. This is derived, not curated: expect some coincidental members among rare kanji.

## Adding your own data

- `input/kanji_ranks/<name>.txt`: one kanji per line in rank order (or `kanji,rank`); `#` starts a comment. Becomes `kanji[c].rank.<name>`.
- `input/word_tags/<tag>.txt`: one JMdict id or kanji spelling per line. Adds `<tag>` to the word's `tags` (e.g. `Minna 1.txt`, `Core 2k.txt`).
- `input/meaning_overrides.tsv`: `<kanji><TAB><meanings to put first, comma-separated>`, applied after the automatic meaning order. Meanings not in the kanji's list are added.

## Files

```
kanjiman/
  kanjiman.rb          the script
  Gemfile, Gemfile.lock
  input/               your data (2200KFL1.3.xlsx, kanji_ranks/, word_tags/, meaning_overrides.tsv)
  dist/                build output: kanjiman.json.zst, meaning-changes.tsv (gitignored)
parser_data/kanjiman/  downloaded sources (gitignored)
```
