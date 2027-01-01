# Kanjiman

Kanji dataset for a Japanese learning app. Pick a kanji such as 給 to see its meanings, readings, JLPT level and popularity rank, plus the words that contain it, such as 給料. Words without kanji, such as カメラ, are included too.

```
kanjiman/
├── data/              Ruby script that builds the dataset
│   ├── input/         Kanji ranks, word levels, word tags and meaning overrides
│   └── dist/          The finished dataset, kanjiman.json.zst
├── ui/mobile/         React Native app that explores the dataset
└── parser_data/       Downloaded dictionary sources (not in git)
```

Setup, output format and design decisions are in [data/README.md](data/README.md). The app is described in [ui/mobile/README.md](ui/mobile/README.md).

## Data sources and licenses

There is no official JLPT word or kanji list since 2010, so all levels are estimates. Both word lists descend from Jonathan Waller's [JLPT Resources](http://www.tanos.co.uk/jlpt/) (CC BY).

| Data | Source | License |
|---|---|---|
| Kanji readings, meanings, stroke count, radical, grade, newspaper rank, variants | KANJIDIC2 via [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) | CC BY-SA 4.0 (EDRDG) |
| Kanji components | KRADFILE via jmdict-simplified | CC BY-SA 4.0 (EDRDG) |
| Kanji stroke paths, parts | [KanjiVG](https://kanjivg.tagaini.net/), via [Kanji-Dojo-Data](https://github.com/syt0r/Kanji-Dojo-Data) (pinned commit) | CC BY-SA 3.0 |
| Kanji `rank.general`, `kfl_avg_rank` | [2200 Kanji Frequency List](https://www.researchgate.net/publication/416718808_2200_Kanji_Frequency_List) v1.3, Patrick Kandrac | Not confirmed, see publication |
| Kanji JLPT (N5–N1), school grade, WaniKani level | Kanji-Dojo-Data `letter_decks/{n,g,w}*.csv` (JLPT from Tanos) | CC BY |
| Words: spellings, readings, senses, common flag | JMdict (English) via jmdict-simplified | CC BY-SA 4.0 (EDRDG) |
| Example sentences | [Tatoeba](https://tatoeba.org/), as linked to JMdict senses (jmdict-examples-eng) | CC BY 2.0 FR |
| More example sentences, indexed by word and sense | [Tanaka Corpus](https://www.edrdg.org/wiki/index.php/Tanaka_Corpus), maintained in Tatoeba and [distributed by EDRDG](http://ftp.edrdg.org/pub/Nihongo/examples.utf.gz) | CC BY 2.0 FR |
| More example sentences, new since that index | [Tatoeba exports](https://tatoeba.org/en/downloads) | CC BY 2.0 FR |
| Usage examples, without quotations | [Wiktionary](https://en.wiktionary.org/wiki/Wiktionary:Copyrights), extracted by [kaikki.org](https://kaikki.org/dictionary/Japanese/) | CC BY-SA 4.0 |
| Formal sentences for words without other examples | [Japanese-English Bilingual Corpus of Wikipedia's Kyoto Articles](https://alaginrc.nict.go.jp/WikiCorpus/index_E.html) (NICT), from the [Kyoto Free Translation Task](https://www.phontron.com/kftt/) | CC BY-SA 3.0 |
| Per-kanji furigana of words | [JmdictFurigana](https://github.com/Doublevil/JmdictFurigana) | CC BY-SA 4.0 |
| Word JLPT level | [yomitan-jlpt-vocab](https://github.com/stephenmk/yomitan-jlpt-vocab) | CC BY-SA 4.0 |
| Word JLPT level, where the list above has none or a harder one than N5 or N4 | [open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks) (pinned commit) | MIT |
| Word school grade, and learner word lists for the word level estimate | NINJAL [Database of Basic Vocabulary in Education and in Japanese Language Education](https://mmsrv.ninjal.ac.jp/brfvep/en/index.html) | CC BY 4.0 |
| Word frequency rank | Leeds University internet corpus (via web.archive.org) | CC BY |
| Pitch accent of word readings | [Kanjium](https://github.com/mifunetoshiro/kanjium) `accents.txt` (pinned to its 2024-06-16 version) | CC BY-SA 4.0 |
| English lemmas and synonyms (meaning order and example matching only) | [Open English WordNet](https://github.com/globalwordnet/english-wordnet) | CC BY 4.0 |

NICT asks every user of its data to show this credit: "The translated sentences used in this service contain English contents which is translated by the National Institute of Information and Communications Technology (NICT) from Japanese sentences on Wikipedia. Our use of this data is licensed by the Creative Commons Attribution-Share-Alike License 3.0. Please refer to http://creativecommons.org/licenses/by-sa/3.0/ or http://alaginrc.nict.go.jp/WikiCorpus/ for details."

If the app ships this data, the EDRDG licence requires attribution; see <https://www.edrdg.org/edrdg/licence.html>. Kanjium asks apps to show: "The pitch accent notation, verb particle data, phonetics, homonyms and other additions or modifications to EDICT, KANJIDIC or KRADFILE were provided by Uros O. through his free database."
