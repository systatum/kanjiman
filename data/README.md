# kanjiman

A Ruby script that builds one JSON dataset of **kanji** (readings, meanings, levels, ranks, stroke order, variants, phonetic families) and the **words that contain them** (給 → 給料, 供給, 支給, …), so an app can look up compounds by their constituent kanji.

## Prerequisites

- **Ruby ≥ 3.1** (developed on 3.4.5) with **Bundler** (ships with Ruby).
- **Gems** from `data/Gemfile`: [`roo`](https://github.com/roo-rb/roo) (reads the `.xlsx` ranker), [`csv`](https://github.com/ruby/csv) (reads the word lists), [`matrix`](https://github.com/ruby/matrix) (fits the level estimate), [`thor`](https://github.com/rails/thor) (command-line interface), [`rspec`](https://github.com/rspec/rspec) (tests) and [`zstd-ruby`](https://github.com/SpringMT/zstd-ruby) (compresses the output). Versions are pinned in `Gemfile.lock`.
- **Network access** for the `download` step: GitHub (API + release assets), `codeload.github.com`, `raw.githubusercontent.com`, `web.archive.org`, `downloads.tatoeba.org`, `kaikki.org` and `www.phontron.com`. Unauthenticated GitHub API calls are limited to 60/hour, which is plenty (3 per run).
- **Disk**: ~400 MB for downloaded sources, ~25 MB for the output (~105 MB uncompressed).
- **Memory**: about 6 GB free, since the build splits sentences in 4 processes. Lower `PROCESSES` in the script if you have less.
- **libbz2**, which most systems already have, to read the Tatoeba exports.
- **Memory**: the build peaks at ~1.5 GB RAM (JMdict is parsed in one go).

### 2200 Kanji Frequency List

`rank.general` comes from Patrick Kandrac's *2200 Kanji Frequency List* v1.3, committed at `data/input/2200KFL1.3.xlsx` because ResearchGate needs a login. To use another version, get it from <https://www.researchgate.net/publication/416718808_2200_Kanji_Frequency_List> and pass `--ranker PATH`.

If the default file is absent the build still works and prints a warning; kanji just won't have `rank.general` / `kfl_avg_rank`. A `--ranker` path that doesn't exist is an error.

### Kanji-Dojo-Data

The dataset started from a checkout of [Kanji-Dojo-Data](https://github.com/syt0r/Kanji-Dojo-Data). The build no longer needs it, since `download` gets the two folders that it uses (`letter_decks` and `characters`) at a pinned commit. To look at the whole repository again (~450 MB):

```sh
git clone https://github.com/syt0r/Kanji-Dojo-Data.git temp/Kanji-Dojo-Data
git -C temp/Kanji-Dojo-Data checkout 7b9e42b6063138954efc4d0bec9aca24aa7e6402
```

`temp/` is not in git.

## Setup

```sh
bundle install --gemfile data/Gemfile
```

The script loads `data/Gemfile` itself (via `bundler/setup`), so plain `ruby data/kanjiman.rb …` works from any directory; no `bundle exec` needed.

## Running

From the repository root:

```sh
ruby data/kanjiman.rb download   # fetch sources into parser_data/kanjiman/  (~1 min)
ruby data/kanjiman.rb build      # write data/dist/kanjiman.json.zst    (~4 min)
ruby data/kanjiman.rb all        # both (default when no command is given)
ruby data/kanjiman.rb help build # options of a command
```

| Option | Commands | Meaning |
|---|---|---|
| `--common-only` | build, all | Keep only JMdict words flagged common: ~23k words instead of ~178k |
| `--pretty` | build, all | Pretty-print the JSON (much larger) |
| `-o, --output PATH` | build, all | Output path (default `data/dist/kanjiman.json.zst`) |
| `--ranker PATH` | build, all | Kanji ranker spreadsheet for `rank.general` (default `data/input/2200KFL1.3.xlsx`) |
| `--force` | download, all | Re-download sources even if they already exist |

`build` also writes `meaning-changes.tsv` next to the output (see [Meaning order](#meaning-order)).

The output is JSON compressed with zstd. For plain JSON, run `zstd -d` on it, or pass `-o` a path that does not end in `.zst`.

`download` skips files that already exist, and always takes the **latest** releases of jmdict-simplified, JmdictFurigana and Open English WordNet, so re-run it with `--force` to refresh them. The source versions used are recorded in the output's `meta.sources`.

## Sources

All sources and their licenses are listed in the [main README](../README.md#data-sources-and-licenses).

## Output

```jsonc
{
  "meta": { "version": "20270102.1", "compatibleApps": ["20270102.1"],
            "generated_at": "...", "languages": ["en"], "sources": { ... },
            "kanji_count": 10384, "grammar_count": 462, "word_count": 178040, "example_count": 107646 },
  "kanji": {
    "給": {
      "id": 32102,                         // Unicode code point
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
      "level": { "jlpt": "N3", "grade": 8, "wanikani": 27 },
      "rank": { "newspaper": 615, "general": 766 },
      "kfl_avg_rank": 812.69,
      "words": ["供給", "給料", "支給", "給与", "月給", ...]   // keys into "words", most useful first
    }
  },
  "grammar": {
    "〜なら": {
      "id": 1009470,                       // JMdict ID, or an ID of our own for a single sense
      "forms": ["なら"],                   // how sentences write it
      "meanings": [{ "id": 123, "gloss": { "en": ["if", ...] }, "info": ["hypothetical form of …"], "examples": [...] }],
      "level": { "jlpt": "N4" }
    }
  },
  "words": {
    "給料": {
      "id": 392911968165,                 // stable ID, see notes
      "readings": [
        {
          "jmdict_id": "1230360",
          "spellings": [],                 // other ways to write it, often none
          "kana": [{ "text": "きゅうりょう", "accent": [1] }],   // pitch accent, see notes
          "furigana": [{ "t": "給", "r": "きゅう" }, { "t": "料", "r": "りょう" }],
          "meanings": [
            {
              "id": 473249304033,
              "pos": ["n"],
              "gloss": { "en": ["salary", "wages", "pay"] },
              "examples": [964026540779, 377379674246, ...]   // keys into "examples"
            }
          ],
          "common": true, "level": { "jlpt": "N3", "grade": 56 }, "rank": 3559, "tags": ["Minna 1"]
        }
      ]
    },
    "生物": {
      "id": 110664232033,
      "readings": [
        { "spellings": [], "kana": [{ "text": "せいぶつ", "accent": [1, 0] }], "meanings": [{ "gloss": { "en": ["living thing", ...] } }], ... },
        { "spellings": ["生もの"], "kana": [{ "text": "なまもの", "accent": [2] }], "meanings": [{ "gloss": { "en": ["raw food", ...] } }], ... }
      ]
    }
  },
  "examples": {
    "964026540779": {
      "ja": [["彼", "かれ"], ["の"], ["給", "きゅう"], ["料", "りょう"], ["では"], ["裕", "ゆう"], ["福", "ふく"], ["になれないだろう。"]],   // see notes
      "translation": { "en": "He won't get fat on his salary." }
    }
  }
}
```

Notes:

- **IDs** (`id`) stay the same across builds, machines and positions, so an app can store them as bookmarks. All of them are integers that fit a JavaScript number.

  | Entry | ID |
  |---|---|
  | Kanji | Unicode code point |
  | Word | first 5 bytes of SHA-512 of the word, such as `給料` |
  | Meaning | first 5 bytes of SHA-512 of the word, its first reading in JMdict and its first gloss, such as `給料\|きゅうりょう\|salary` |
  | Example | first 5 bytes of SHA-512 of `example:` and the Japanese sentence |

  The build stops if two different entries share an ID. One sentence can appear under several words with the same ID. When meanings of a word repeat the same hashed text, the later ones get `\|2`, `\|3` and so on. An ID changes only if the text that it is made from is edited. JSON keys are always text, so look up an example with its ID as a string.
- **Version.** `meta.version` is the day of the build and a number that counts the datasets of that day, as in `20270102.1`. `meta.compatibleApps` lists every version of the app that can read the dataset, and an app that is missing there does not use it. Add new versions of the app to `COMPATIBLE_APPS` in `kanjiman.rb`, and remove the ones that cannot read a new format.
- **Languages.** Everything translatable is a `{ language: … }` map (`meanings`, `gloss`, and the `translation` of an example). Only English (`en`) is filled; other languages are meant to be added by translating the English text. Kanji meanings should be translated *after* the build, since their order is computed.
- **Readings of examples.** The `ja` of an example is a list of pieces: `[text, reading]` for kanji and numbers, and `[text]` for what needs no reading. The texts joined together are the sentence, and its ID is made from that text. A reading is in hiragana and belongs to one kanji where it can be divided, so 友達 is `["友", "とも"], ["達", "だち"]`. Otherwise it stays with the whole word, as in `["今日", "きょう"]`. The readings come from a review of every sentence, not from an analyzer.
- **Kanji order**: `kanji` is written in 2200 KFL order (`rank.general`: 人, 一, 大, 日, …, 鮭), followed by the kanji outside that list by KANJIDIC newspaper frequency, then stroke count. JSON parsers in JavaScript, Ruby, Python etc. keep this key order, but the JSON spec doesn't promise it; sort by `rank.general` yourself if you need a guarantee.
- **Words** are keyed by their main spelling and have one `id`, so one bookmark covers the word with all its readings. `readings` holds one item per JMdict entry, most useful first: 生物 has せいぶつ "living thing" and なまもの "raw food" (~2k words have several). Readings with the same meaning share one item and are listed in its `kana`, like にほん and にっぽん for 日本. `kana` lists each sound once: if JMdict has it in both scripts, such as くるま and クルマ for 車, one is in `kana` and the other in `spellings`. A word is read in hiragana, such as めがね for 眼鏡, unless the word itself has katakana, such as バラ色. The build stops if a sound still appears twice. `spellings` lists only the ways to write it that differ from the key. `input/first_readings.csv` names the readings that come first where this order does not help a learner, such as ひと before じん for 人. A word is linked to a kanji when the key or any of its `spellings` contains it, so the key itself may lack the kanji (換 lists 取り替える because 取り換える is a spelling of it).
- **Words without kanji**, such as これ and カメラ, are included if JMdict flags them as common or a JLPT list has them. Their key is the kana itself, they have no `furigana`, and no kanji links to them. A kana word can sound like a word with kanji, such as いくら (salmon roe) and 幾ら (how much). Then its level never comes from a match by spelling, and it only gets sentences from sources that name the word.
- **Words in Latin letters, digits or symbols**, such as ＦＡＸ, Ｋ-ＰＯＰ and Ω, are left out, unless they have a spelling with kanji, which then names them: ２０ is under 二十, and １日 (ついたち) is a reading of 一日, next to いちにち. Numbers that only combine basic ones, such as 十一, 二十 and 三百, are in N5.
- A kanji's `words` are sorted: common first, then easier listed JLPT level (estimates do not count), then corpus frequency (`rank`), then shorter. Single-kanji words (e.g. 給う) are included; filter on the key's kanji count for compounds only.
- Irregular, outdated and search-only spellings (JMdict `iK`/`oK`/`sK`) are dropped, so they don't link a word to a kanji.
- `furigana` readings are hiragana while kanji `on` readings are katakana; convert before matching (e.g. to group words by which reading of the kanji they use). ~8k words have no furigana, over half of them since they have no kanji.
- **Word JLPT level** (`level.jlpt`) comes from yomitan-jlpt-vocab by JMdict id. Some of its IDs name another word with the same sound, such as これ (hey) for 此れ (this), so `JLPT_ID_CORRECTIONS` in the script corrects them. Words it lacks are filled from open-anki-jlpt-decks when spelling and reading match exactly one word. That second list also wins if it has a word in N5 or N4 with the same meaning and the first list has it in a harder level, such as 冊 (counter for books) in N1. Other common words get an estimate, from their kanji, their corpus frequency and the NINJAL word lists. Words without kanji have their own estimate. The data does not mark which levels are estimates. Tested on words with a known level, the estimate is exact for about 45% and within one level for about 92%, or 40% and 85% for words without kanji. A common word made only of N5 kanji gets no estimate harder than N3, and `input/word_levels.csv` holds the levels that were reviewed one by one (see [Correcting a word level](#correcting-a-word-level)). Rare words outside the lists are set to N1.
- **Grade** (`level.grade`, on kanji and words) is a bit flag with one bit per Japanese school year, where year `n` has the value `1 << (n - 1)`. Years 1 to 6 are elementary school and 7 to 9 are junior high.

  | Years | Bits | `grade` | Used for |
  |---|---|---|---|
  | one of 1 to 6 | one bit | `1`, `2`, `4`, `8`, `16` or `32` | kanji |
  | 1 to 3 | `000000111` | `7` | words |
  | 4 to 6 | `000111000` | `56` | words |
  | 7 to 9 | `111000000` | `448` | kanji and words |

  To find everything for year 4, test `(grade & (1 << 3)) !== 0`. To find everything for elementary school, test `(grade & 63) !== 0`. Kanji grades come from KANJIDIC, which gives no exact year for junior high. Kanji used only in names have no `grade`, since schools do not teach them. Word grades come from NINJAL's stages and are omitted for words that NINJAL does not list.
- **Pitch accent** (`kana[].accent`): where the pitch drops, counted in morae (small ゃゅょ join the kana before them: きゅ・う・りょ・う).

  | Accent | Pattern | Example |
  |---|---|---|
  | `0` (flat) | first mora low, the rest high; a following particle stays high | 端 は**し**(**を**) |
  | `1` | first mora high, the rest low | 箸 **は**し(を) |
  | `n ≥ 2` | first mora low, morae 2…n high, the rest low; particle low | 橋 は**し**(を) |

  Several numbers mean several accepted pronunciations, most common first. Readings of one entry can differ (端: はし `[0]`, はな `[1]`), which is why it sits on each reading. Standard (Tokyo) Japanese. ~88k of 181k entries have it (21k of the 23k common ones); `accent` is omitted where unknown. For ~130 words Kanjium gives accents per part of speech; only the numbers are kept.
- **Strokes** are KanjiVG SVG paths in a `0 0 109 109` viewBox, one per stroke in writing order (6.4k kanji; rarer ones have none).
- **Examples** (~60k words) are listed once under `examples` and referred to by ID from each meaning. A meaning keeps 40% of its sentences, rounded up, and never more than 6. The choice depends only on the sentences, so the same sources always give the same ones. They are picked in this order:

  1. Sentences that JMdict itself links.
  2. Tanaka Corpus sentences, whose index names the word and often the sense.
  3. Wiktionary usage examples, which name the word, its reading and a gloss. Quotations are left out, since the quoted works may be under copyright.
  4. Tatoeba sentences, in which the script finds the words.
  5. Sentences from Wikipedia articles about Kyoto, only for words that have nothing else. They are formal and mostly about history and religion.

  When a source does not say which sense it means, the script takes the sense whose glosses share the most words with the translation. A later sense must share at least two more words than any other, since the first sense is the usual one. Without a clear winner, the sentence is skipped. In a test on words with several senses, this choice was right about 93% of the time, so a few examples are still under the wrong sense.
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

## Tests

```sh
cd data && bundle exec rspec
```

`spec/kanjiman_spec.rb` tests the script with small sample sources. `spec/dataset_spec.rb` cross checks the built dataset with the JLPT lists, by meaning as well as by sound: no listed word is missing, in a harder level or linked to another word that sounds the same, and the basic words have examples. Run it after each build. To check another file than `dist/kanjiman.json.zst`, set `DATASET`:

```sh
cd data && DATASET=/tmp/trial.json bundle exec rspec spec/dataset_spec.rb
```

## Adding your own data

- `input/kanji_ranks/<name>.txt`: one kanji per line in rank order (or `kanji,rank`); `#` starts a comment. Becomes `kanji[c].rank.<name>`.
- `input/word_tags/<tag>.txt`: one JMdict id or kanji spelling per line. Adds `<tag>` to the word's `tags` (e.g. `Minna 1.txt`, `Core 2k.txt`).
- `input/first_readings.csv`: the reading that comes first for a word, by JMdict id.
- `input/word_levels.csv`: the reviewed JLPT level of words, by JMdict id. It wins over the lists and the estimate. It covers the common words made only of N5 and N4 kanji that no list has and whose estimate was N2 or N1: months, dates and counting are in N5, everyday words in N4, and the hard ones, such as 白書 (white paper), stay in N2 or N1. It also covers the single kanji used as a word, a prefix, a suffix or a counter, which the lists put in N2 as a block or do not have. They follow the words that learners meet the reading in: 車 (しゃ) is in N4 because of 電車, and 日 (か) is in N5 because of 二日. NINJAL's school stages, its learner lists and the corpus frequency helped to decide.
- `input/grammar.csv`: the entries that are grammar, by JMdict id, with their pattern and JLPT level. They are in `grammar` and not in `words` or in the words of a kanji. Grammar is what attaches to other words: particles, endings and patterns such as なら, たい and について. What stands on its own stays a word, such as しかし.
- `input/grammar_senses.csv`: single senses that are grammar, by JMdict id and sense number (counted from 1), with the pattern, its level and how sentences write it. JMdict has no entry for てみる, only the sense "to try ..." of 見る "after the -te form of a verb". The build moves such a sense from the word to the grammar.
- `input/ignored_words.csv`: entries to leave out, by JMdict id. It holds verb endings that JMdict lists as words, such as てる, the spoken form of ている.
- `input/ignored_example.csv`: example sentences that a word must not show, with the reason, such as 30日 (にち) under the reading か. Other words may still show the sentence. The build does not pick another sentence in its place, since that one would be unreviewed.
- `input/custom_example.csv`: reviewed sentences for words that have no good one, most of them our own. The `id` is the example ID of the sentence, and the build names the right ID when it does not fit.
- `input/custom_example_links.csv`: the word, sense (counted from 1) and reading that each custom sentence belongs to.
- `input/example_readings.txt`: how every kanji and number of an example is read, one sentence per line, such as `｜友《とも》｜達《だち》が｜来《き》た。` To correct a reading, search for the sentence and change the text between `《` and `》`. A new example needs a line too: the build names the sentences that have none, and the tests fail until each has one.
- `input/meaning_overrides.tsv`: `<kanji><TAB><meanings to put first, comma-separated>`, applied after the automatic meaning order. Meanings not in the kanji's list are added.

### Correcting a word level

There is no official JLPT word list, so a level can be debatable. If one looks wrong to you:

1. Find the word in `input/word_levels.csv` and change the number in its `level` column, from 5 for N5 (easiest) to 1 for N1 (hardest). For example, this row puts 本屋 (bookstore) in N5:

   ```csv
   level,jmdict_id,word,reading,meaning
   5,1522240,本屋,ほんや,"bookstore, bookshop"
   ```

2. If the word has no row, add one. The `jmdict_id` decides which word gets the level, and each reading has its own, such as いちにち and ついたち of 一日. This command run in `data/` shows them:

   ```sh
   zstdcat dist/kanjiman.json.zst | jq -c '.words["一日"].readings[] | [.jmdict_id, .kana[0].text, .level.jlpt]'
   ```

   The word and reading must be written as in the dataset, because the tests compare them. The meaning is only for the reader.

3. [Rebuild](#running) the dataset and run the [tests](#tests). They check that every row has its level in the dataset. They also fail if a basic word of the second list gets harder than its N5 or N4 there, or if a common word in N5 or N4 has no example.

## Files

```
data/
  kanjiman.rb          the script
  Gemfile, Gemfile.lock
  spec/                tests
  input/               your data (2200KFL1.3.xlsx, kanji_ranks/, word_tags/, word_levels.csv, grammar.csv, grammar_senses.csv, ignored_words.csv, ignored_example.csv, custom_example.csv, custom_example_links.csv, example_readings.txt, first_readings.csv, meaning_overrides.tsv)
  dist/                build output: kanjiman.json.zst, meaning-changes.tsv (committed)
parser_data/kanjiman/  downloaded sources (gitignored)
```
