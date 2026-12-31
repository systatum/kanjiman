# Kanjiman

Kanji dataset for a Japanese learning app. Pick a kanji such as 給 to see its meanings, readings, JLPT level and popularity rank, plus the words that contain it, such as 給料.

```
kanjiman/
├── data/              Ruby script that builds the dataset
│   ├── input/         Kanji ranks, word tags and meaning overrides
│   └── dist/          The finished dataset, kanjiman.json.zst
├── parser_data/       Downloaded dictionary sources (not in git)
└── temp/              Kanji-Dojo-Data checkout, the starting point (not in git)
```

Sources, output format and design decisions are in [data/README.md](data/README.md).
