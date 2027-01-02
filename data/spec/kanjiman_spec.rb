# frozen_string_literal: true

require "tmpdir"
require_relative "../kanjiman"

describe Kanjiman::Build do
  let(:sources) { Dir.mktmpdir }
  let(:output) { File.join(sources, "dist", "kanjiman.json.zst") }

  before do
    stub_const("Kanjiman::DOWNLOAD_DIR", sources)
    stub_const("Kanjiman::INPUT_DIR", File.join(sources, "input"))
    stub_const("Kanjiman::DIST_DIR", File.dirname(output))
    write_sources
  end

  after { FileUtils.remove_entry(sources) }

  def write_source(path, content)
    target = File.join(sources, path)
    FileUtils.mkdir_p(File.dirname(target))
    File.write(target, content)
  end

  def create_word(
    id,
    *spellings,
    reading: "よみ#{id}",
    common: true,
    glosses: ["gloss"],
    misc: [],
    pos: ["n"]
  )
    form = { common: common, tags: [] }
    senses = glosses.map do |gloss|
      { partOfSpeech: pos, gloss: [{ text: gloss }], misc: misc, info: [] }
    end

    {
      id: id,
      kanji: spellings.map { |spelling| form.merge(text: spelling) },
      kana: [form.merge(text: reading, appliesToKanji: ["*"])],
      sense: senses
    }
  end

  def create_character(literal, grade)
    {
      literal: literal,
      codepoints: [],
      radicals: [],
      misc: { grade: grade, strokeCounts: [1], variants: [] }
    }
  end

  def write_bzip2(path, lines)
    target = File.join(sources, path)
    FileUtils.mkdir_p(File.dirname(target))
    Bzip2::FFI::Writer.write(target, lines.map { |line| "#{line}\n" }.join)
  end

  # Writes the sources whose sentences do not say which JMdict sense they use.
  def write_unlabeled_sentences
    japanese = [
      "1\tjpn\t昨日、手紙を書いた。",
      "2\tjpn\t生物を食べた。",
      "3\tjpn\t生物だ。",
      "7\tjpn\t私たちは握手した。",
      "9\tjpn\tケーキを食べた。",
      "11\tjpn\tいくらですか。"
    ]
    english = [
      "4\teng\tI wrote a letter yesterday.",
      "5\teng\tI ate raw food.",
      "6\teng\tThere it is.",
      "8\teng\tWe shook hands.",
      "10\teng\tI ate cake.",
      "12\teng\tHow much is it?"
    ]
    wiktionary = [
      create_wiktionary_entry("海の生物", "a sea organism", "example"),
      create_wiktionary_entry("古い生物", "an old organism", "quotation"),
      create_wiktionary_entry("小さな生物", "a tiny organism\n(a note)", "example")
    ]
    kyoto_japanese = "寺院を建てた。\n手紙を受け取った。\nグローバルだ。\n"
    kyoto_english = "He built a temple.\nHe received a letter.\nIt is global.\n"

    write_bzip2("tatoeba/jpn_sentences.tsv.bz2", japanese)
    write_bzip2("tatoeba/eng_sentences.tsv.bz2", english)
    links = ["1\t4", "2\t5", "3\t6", "7\t8", "9\t10", "11\t12"]
    write_bzip2("tatoeba/jpn-eng_links.tsv.bz2", links)
    write_source("wiktionary-ja.jsonl.gz", Zlib.gzip(wiktionary.join("\n")))
    write_source("kyoto/kyoto-train.ja", kyoto_japanese)
    write_source("kyoto/kyoto-train.en", kyoto_english)
  end

  # Creates an entry for 生物 in the reading せいぶつ, with one example.
  def create_wiktionary_entry(ja, en, type)
    example = { text: ja, translation: en, type: type }
    JSON.generate(
      word: "生物",
      sounds: [{ other: "せいぶつ" }],
      senses: [{ glosses: ["organism"], examples: [example] }]
    )
  end

  # Joins the pieces of an example to its sentence.
  def join_pieces(example) = example["ja"].map(&:first).join

  # Lists the Japanese examples of each reading of a word.
  def list_examples(dataset, spelling)
    dataset["words"][spelling]["readings"].map do |reading|
      ids = reading["meanings"].flat_map { |meaning| meaning.fetch("examples", []) }
      ids.map { |id| join_pieces(dataset["examples"][id.to_s]) }
    end
  end

  # Writes the smallest set of sources that a build accepts.
  def write_sources
    listed_ids = (1..20).map(&:to_s)
    listed = listed_ids.map { |id| create_word(id, "学#{id}") }
    unlisted_common = create_word("21", "学び", glosses: %w[study learning])
    other_reading = create_word("23", "学び", "学び方", common: false)
    unlisted_rare = create_word("22", "学匪", common: false, glosses: %w[gloss gloss])
    unlabeled = [
      create_word("31", "書く", glosses: ["to write"]),
      create_word("32", "手紙", glosses: ["letter"]),
      create_word("33", "寺院", "ＴＥＲＡ", glosses: ["temple"]),
      create_word("34", "生物", reading: "せいぶつ", glosses: ["organism"]),
      create_word("35", "生物", reading: "なまもの", glosses: ["raw food"]),
      create_word("36", "握手", glosses: ["handshake", "joining hands"])
    ]
    kana_only = [
      create_word("41", reading: "カメラ", common: false, glosses: ["camera"]),
      create_word("42", reading: "ケーキ", glosses: ["cake"]),
      create_word("43", reading: "ガバリ", common: false, glosses: %w[bang wow]),
      create_word("44", reading: "パパ", glosses: ["papa"]),
      create_word("45", "幾ら", reading: "いくら", glosses: ["how much"]),
      create_word("46", reading: "いくら", glosses: ["salmon roe"]),
      create_word("47", "成る", reading: "なる", glosses: ["to become"]),
      create_word("48", reading: "なる", common: false, glosses: ["clang"]),
      create_word("1628530", "此れ", reading: "これ", glosses: ["this"], misc: ["uk"]),
      create_word("2216120", reading: "これ", common: false, glosses: ["hey"]),
      create_word("51", "丈", reading: "だけ", glosses: ["only"], misc: ["uk"]),
      create_word("52", reading: "グローバル", glosses: ["global"]),
      create_word("53", "ＦＡＸ", reading: "ファックス", glosses: ["fax"]),
      create_word("54", "２０", "二十", reading: "にじゅう", pos: ["num"]),
      create_word("55", "Ｋ-ＰＯＰ", "Ｋポップ", reading: "ケーポップ"),
      create_word("56", "一日", reading: "いちにち"),
      create_word("57", "１日", "一日", reading: "ついたち"),
      create_word("58", "Ｔシャツ", reading: "ティーシャツ"),
      create_word("59", "１６日", "十六日", glosses: ["16th day of the month", "16 days"])
    ]
    words = [
      *listed,
      unlisted_common,
      unlisted_rare,
      other_reading,
      *unlabeled,
      *kana_only
    ]
    grades = { "学" => 1, "給" => 4, "込" => 8, "伊" => 9, "分" => 2 }
    characters = grades.map { |literal, grade| create_character(literal, grade) }
    sentences = +<<~TEXT
      A: 学びは一。	Learning one.#ID=1_1
      B: 学び[02] は 一
      A: 学びは二。	Learning two.#ID=2_2
      B: 学び[02] は 二
      A: 学びは三。	Learning three.#ID=3_3
      B: 学び[02] は 三
      A: 学びは四。	Learning four.#ID=4_4
      B: 学び[02]~ は 四
      A: 学びは五。	Learning five.#ID=5_5
      B: 学び は 五
      A: 学びは六。	Study six.#ID=6_6
      B: 学び[02]~ は 六
      A: カメラだ。	It is a camera.#ID=7_7
      B: カメラ だ
      A: これだ。	It is this.#ID=8_8
      B: 此れ{これ} だ
      A: まなびだ。	It is study.#ID=9_9
      B: 学び[01]{まなび} だ
      A: 五月16日だ。	It is May 16.#ID=10_10
      B: １６日[01]{16日}~ だ
    TEXT
    # Makes 20 candidates for one sense of 学び, and 7 for the only sense of 学1.
    (5..20).each do |number|
      sentences << "A: 学びは#{number}。\tLearning #{number}.#ID=3_#{number}\n"
      sentences << "B: 学び[02] は\n"
    end
    (1..7).each do |number|
      sentences << "A: 学1は#{number}。\tGloss #{number}.#ID=4_#{number}\n"
      sentences << "B: 学1 は\n"
    end
    school_list = <<~CSV.encode("Windows-31J")
      語彙配当,見出し,表記
      1,よみ1,学1
      2,よみ2,学2
      3,よみ3,学3
      1,カメラ,camera
    CSV

    write_source("jmdict-examples-eng.json", JSON.generate(words: words))
    write_source("kanjidic2-en.json", JSON.generate(characters: characters))
    write_source("kradfile.json", JSON.generate(kanji: {}))
    write_source("JmdictFurigana.json", "[]")
    write_source("internet-jp.num", "")
    write_source("kanjium-accents.txt", "カメラ\t\t1\n")
    write_source("kanji-dojo/letter_decks/n5.csv", "学\n")
    write_source("kanji-dojo/characters/学.json", JSON.generate(strokes: []))
    write_source("ninjal/kyoikukihongoi_2009B.csv", school_list)
    write_source("ninjal/rokusyutaisyo.csv", "")
    write_source("examples.utf.gz", Zlib.gzip(sentences))
    write_unlabeled_sentences
    write_source("english-wordnet.xml.gz", Zlib.gzip(""))

    header = "jmdict_seq,kana,kanji,waller_definition\n"
    basic_rows = <<~CSV
      パパ,パパ,papa
      なる,なる,to become
      ～学3,～よみ3,gloss of a word
      ～学4,～よみ4,something else
      ～だけ,～だけ,only ~
    CSV
    (1..5).each do |level|
      ids = { 4 => [*listed_ids, "41"], 5 => ["2216120"] }.fetch(level, [])
      rows = ids.map { |id| "#{id},,,\n" }.join
      deck_rows = level == 5 ? basic_rows : ""
      write_source("jlpt-vocab/n#{level}.csv", header + rows)
      write_source("jlpt-decks/n#{level}.csv", "expression,reading,meaning\n#{deck_rows}")
    end
  end

  # Writes a file with reviewed examples into its own input folder.
  def write_input(name, content)
    write_source("input/#{name}", content)
  end

  def find_example_id(text)
    described_class.new.send(:example_id, text)
  end

  def build_dataset
    build = described_class.new(output: output, ranker: "")
    allow(build).to receive(:log)
    build.run
    compressed = File.binread(output)
    JSON.parse(Zstd.decompress(compressed))
  end

  describe "#run" do
    it "names the version after the day and counts the datasets of that day" do
      allow(Time).to receive(:now).and_return(Time.new(2027, 1, 2, 12))
      expect(build_dataset["meta"]["version"]).to eq("20270102.1")
      expect(build_dataset["meta"]["version"]).to eq("20270102.2")

      allow(Time).to receive(:now).and_return(Time.new(2027, 1, 3, 12))
      expect(build_dataset["meta"]["version"]).to eq("20270103.1")
    end

    it "lists the versions of the app that can read the dataset" do
      stub_const("Kanjiman::COMPATIBLE_APPS", %w[20270102.1 20270105.1])

      expect(build_dataset["meta"]["compatibleApps"]).to eq(%w[20270102.1 20270105.1])
    end

    it "gives every word a JLPT level, listed or not" do
      words = build_dataset["words"]
      listed = words["学1"]["readings"].first
      common = words["学び"]["readings"].first
      rare = words["学匪"]["readings"].first

      expect(listed["level"]["jlpt"]).to eq("N4")
      expect(common["level"]["jlpt"]).to eq("N4")
      expect(rare["level"]["jlpt"]).to eq("N1")
    end

    it "includes words without kanji that are common or on a JLPT list" do
      words = build_dataset["words"]
      camera = words["カメラ"]["readings"].first

      expect(words.keys).to include("カメラ", "ケーキ", "パパ")
      expect(words).not_to have_key("ガバリ")
      expect(camera["kana"]).to eq(["text" => "カメラ", "accent" => [1]])
      expect(camera["level"]).to eq("jlpt" => "N4", "grade" => 0b000000111)
    end

    it "skips a word whose main spelling is in Latin letters, if it has no kanji" do
      words = build_dataset["words"]

      expect(words.keys).not_to include("ＦＡＸ", "Ｋ-ＰＯＰ", "Ｋポップ")
    end

    it "names a word with digits by its kanji, next to its other readings" do
      words = build_dataset["words"]
      readings = words["一日"]["readings"].map { |reading| reading["kana"].first["text"] }

      expect(words.keys).to include("Ｔシャツ")
      expect(words).not_to have_key("１日")
      expect(readings).to contain_exactly("いちにち", "ついたち")
    end

    it "guesses no level harder than N3 for a word made only of N5 kanji" do
      estimator = instance_double(Kanjiman::LevelEstimator, estimate: 1)
      allow(Kanjiman::LevelEstimator).to receive(:new).and_return(estimator)
      allow(estimator).to receive(:fit).and_return(estimator)
      words = build_dataset["words"]
      levels = %w[学び 握手].map do |spelling|
        words[spelling]["readings"].first["level"]["jlpt"]
      end

      expect(levels).to eq(%w[N3 N1])
    end

    it "puts a word at its reviewed level" do
      reviewed = "level,jmdict_id,word,reading,meaning\n4,36,握手,あくしゅ,handshake\n"
      write_source("input/word_levels.csv", reviewed)
      word = build_dataset["words"]["握手"]["readings"].first

      expect(word["level"]["jlpt"]).to eq("N4")
    end

    it "leaves out a word that a review found to be none" do
      ignored = "jmdict_id,word,reading,meaning\n36,握手,あくしゅ,handshake\n"
      write_source("input/ignored_words.csv", ignored)
      dataset = build_dataset

      expect(dataset["words"]).not_to have_key("握手")
      linked_words = dataset["kanji"].values.flat_map { |kanji| kanji["words"] }
      expect(linked_words).not_to include("握手")
    end

    context "with a reviewed grammar entry" do
      let(:dataset) do
        grammar = "level,jmdict_id,pattern,reading,meaning\n4,34,〜せいぶつ,せいぶつ,organism\n" \
          "3,22,〜学匪,がくひ,gloss\n"
        write_source("input/grammar.csv", grammar)
        build_dataset
      end

      it "lists it as grammar with its pattern and level" do
        entry = dataset["grammar"]["〜せいぶつ"]

        expect(entry["id"]).to eq(34)
        expect(entry["level"]).to eq("jlpt" => "N4")
        expect(entry["meanings"].first["gloss"]["en"]).to eq(["organism"])
      end

      it "takes it out of the words" do
        readings = dataset["words"]["生物"]["readings"]

        expect(dataset["words"]).not_to have_key("学匪")
        expect(readings.map { |reading| reading["jmdict_id"] }).to eq(["35"])
      end

      it "takes it out of the words of a kanji" do
        linked_words = dataset["kanji"].values.flat_map { |kanji| kanji["words"] }

        expect(linked_words).not_to include("学匪")
      end
    end

    it "keeps grammar without kanji that is not common" do
      grammar = "level,jmdict_id,pattern,reading,meaning\n5,43,〜ガバリ,ガバリ,gloss\n"
      write_source("input/grammar.csv", grammar)

      expect(build_dataset["grammar"]).to have_key("〜ガバリ")
    end

    context "with a sense that is grammar" do
      let(:dataset) do
        write_source("input/grammar_senses.csv", <<~CSV)
          level,jmdict_id,senses,pattern,forms,meaning
          4,22,2,〜学匪る,学匪る がくひる,gloss
          4,34,1,〜せいぶつ,せいぶつ,organism
          4,43,1,〜ガバリ,ガバリ,gloss
        CSV
        build_dataset
      end

      it "lists the sense as grammar with its forms and level" do
        entry = dataset["grammar"]["〜学匪る"]

        expect(entry["forms"]).to eq(%w[学匪る がくひる])
        expect(entry["level"]).to eq("jlpt" => "N4")
        expect(entry["meanings"].size).to eq(1)
      end

      it "leaves the other senses with the word" do
        word = dataset["words"]["学匪"]["readings"].first

        expect(word["meanings"].size).to eq(1)
      end

      it "does not bring back the rest of a rare word" do
        expect(dataset["words"]).not_to have_key("ガバリ")
      end

      it "drops a word that has no other sense" do
        readings = dataset["words"]["生物"]["readings"]

        expect(readings.map { |reading| reading["jmdict_id"] }).to eq(["35"])
      end
    end

    it "stops when a grammar entry is not in the dictionary" do
      grammar = "level,jmdict_id,pattern,reading,meaning\n4,999,〜なら,なら,if\n"
      write_source("input/grammar.csv", grammar)

      expect { build_dataset }.to raise_error(/〜なら/)
    end

    it "names a number by its kanji and puts it in N5" do
      words = build_dataset["words"]
      twenty = words["二十"]["readings"].first

      expect(words).not_to have_key("２０")
      expect(twenty["spellings"]).to eq(["２０"])
      expect(twenty["level"]["jlpt"]).to eq("N5")
    end

    it "matches a listed kana word only if no word with kanji sounds the same" do
      words = build_dataset["words"]
      papa = words["パパ"]["readings"].first

      expect(papa["level"]["jlpt"]).to eq("N5")
      expect(words).not_to have_key("なる")
    end

    it "corrects a list ID that names a rare word with the same sound" do
      words = build_dataset["words"]
      usual = words["此れ"]["readings"].first

      expect(usual["level"]["jlpt"]).to eq("N5")
      expect(words).not_to have_key("これ")
    end

    it "raises a word that the second list has in N5, if the meaning is the same" do
      words = build_dataset["words"]
      levels = %w[学3 学4 丈].map do |spelling|
        words[spelling]["readings"].first["level"]["jlpt"]
      end

      expect(levels).to eq(%w[N5 N4 N5])
    end

    it "puts 分 in N5, although the JLPT list lacks it" do
      kanji = build_dataset["kanji"]

      expect(kanji["分"]["level"]["jlpt"]).to eq("N5")
      expect(kanji["給"]["level"]).not_to have_key("jlpt")
    end

    it "adds sentences to words without kanji, unless they may mean another word" do
      dataset = build_dataset

      expect(list_examples(dataset, "カメラ")).to eq([["カメラだ。"]])
      expect(list_examples(dataset, "ケーキ")).to eq([["ケーキを食べた。"]])
      expect(list_examples(dataset, "いくら")).to eq([[]])
    end

    it "adds a sentence that shares only a number with the meaning" do
      expect(list_examples(build_dataset, "十六日")).to eq([["五月16日だ。"]])
    end

    it "adds sentences in kana only to words that are usually written so" do
      dataset = build_dataset

      expect(list_examples(dataset, "此れ")).to eq([["これだ。"]])
      expect(list_examples(dataset, "学び").flatten).not_to include("まなびだ。")
    end

    it "adds sentences to the sense that the index names, checked ones first" do
      dataset = build_dataset
      reading = dataset["words"]["学び"]["readings"].first
      unnamed_sense, named_sense = reading["meanings"]
      checked_id = 28_043_376_626

      expect(unnamed_sense).not_to have_key("examples")
      expect(named_sense["examples"].first).to eq(checked_id)
      expect(dataset["examples"][checked_id.to_s]).to eq(
        "ja" => [["学びは四。"]],
        "translation" => { "en" => "Learning four." }
      )
    end

    it "keeps 40% of the sentences of a sense, rounded up and six at most" do
      words = build_dataset["words"]
      few_sense = words["学1"]["readings"].first["meanings"].first
      many_sense = words["学び"]["readings"].first["meanings"].last

      expect(few_sense["examples"].size).to eq(3)
      expect(many_sense["examples"].size).to eq(6)
    end

    it "derives the ID of a meaning from its word, reading and first gloss" do
      words = build_dataset["words"]
      meaning = words["学び"]["readings"].first["meanings"].first
      repeated_meanings = words["学匪"]["readings"].first["meanings"]
      repeated_ids = repeated_meanings.map { |repeated| repeated["id"] }

      expect(meaning["id"]).to eq(80_030_221_140)
      expect(repeated_ids).to eq([195_257_067_627, 87_031_743_683])
    end

    it "adds an unlabeled sentence to a word that it contains in another form" do
      examples = list_examples(build_dataset, "書く")

      expect(examples).to eq([["昨日、手紙を書いた。"]])
    end

    it "places an unlabeled sentence by its source or translation, or skips it" do
      examples = list_examples(build_dataset, "生物")

      expect(examples).to eq([["海の生物"], ["生物を食べた。"]])
    end

    it "skips a sentence that shares only one word with a later sense" do
      expect(list_examples(build_dataset, "握手")).to eq([[]])
    end

    it "uses the Kyoto corpus only for words without another sentence" do
      dataset = build_dataset

      expect(list_examples(dataset, "寺院")).to eq([["寺院を建てた。"]])
      expect(list_examples(dataset, "グローバル")).to eq([["グローバルだ。"]])
      expect(list_examples(dataset, "手紙")).to eq([["昨日、手紙を書いた。"]])
    end

    it "drops an ignored example from that word only and adds no other one" do
      id = find_example_id("昨日、手紙を書いた。")
      write_input("ignored_example.csv", <<~CSV)
        id,jmdict_id,word,reading,ja,reason
        #{id},32,手紙,よみ32,昨日、手紙を書いた。,wrong reading
      CSV
      dataset = build_dataset

      expect(list_examples(dataset, "手紙")).to eq([[]])
      expect(list_examples(dataset, "書く")).to eq([["昨日、手紙を書いた。"]])
    end

    it "shows a custom example first, in the sense that its link names" do
      id = find_example_id("学びは楽しい。")
      write_input("custom_example.csv", "id,jp,en\n#{id},学びは楽しい。,Learning is fun.\n")
      write_input("custom_example_links.csv", <<~CSV)
        example_id,jmdict_id,sense,word,reading
        #{id},21,2,学び,よみ21
      CSV
      dataset = build_dataset
      meanings = dataset["words"]["学び"]["readings"].first["meanings"]

      expect(meanings.last["examples"].first).to eq(id)
      expect(meanings.first).not_to have_key("examples")
      expect(dataset["examples"][id.to_s]).to eq(
        "ja" => [["学びは楽しい。"]],
        "translation" => { "en" => "Learning is fun." }
      )
    end

    it "splits a sentence into pieces that have their reading" do
      id = find_example_id("昨日、手紙を書いた。")
      write_input("example_readings.txt", "｜昨日《きのう》、｜手《て》｜紙《がみ》を｜書《か》いた。\n")
      example = build_dataset["examples"][id.to_s]

      expect(example["ja"]).to eq(
        [["昨日", "きのう"], ["、"], ["手", "て"], ["紙", "がみ"], ["を"], ["書", "か"], ["いた。"]]
      )
      expect(example.keys.first).to eq("ja")
    end

    it "keeps a sentence without readings in one piece" do
      id = find_example_id("昨日、手紙を書いた。")

      expect(build_dataset["examples"][id.to_s]["ja"]).to eq([["昨日、手紙を書いた。"]])
    end

    it "stops when a link row has a reading that the word lacks" do
      id = find_example_id("昨日、手紙を書いた。")
      write_input("custom_example_links.csv", <<~CSV)
        example_id,jmdict_id,sense,word,reading
        #{id},31,1,書く,かく
      CSV

      expect { build_dataset }.to raise_error(/書く has no reading かく/)
    end

    it "stops when the ID of a custom example does not fit its text" do
      write_input("custom_example.csv", "id,jp,en\n1,学びは楽しい。,Learning is fun.\n")

      expect { build_dataset }.to raise_error(/学びは楽しい。 needs the ID/)
    end

    it "derives the ID of a kanji from its code point" do
      expect(build_dataset["kanji"]["給"]["id"]).to eq("給".ord)
    end

    it "gives a word one ID, whatever number of readings it has" do
      word = build_dataset["words"]["学び"]
      readings = word["readings"].map { |reading| reading["kana"].first["text"] }

      expect(word["id"]).to eq(487_972_627_251)
      expect(readings).to eq(%w[よみ21 よみ23])
    end

    it "lists only the spellings that differ from the word itself" do
      readings = build_dataset["words"]["学び"]["readings"]
      spellings = readings.map { |reading| reading["spellings"] }

      expect(spellings).to eq([[], ["学び方"]])
    end

    it "lists a sound once and moves its other script to the spellings" do
      build = described_class.new(output: output, ranker: "")
      word = {
        spellings: ["車"],
        kana: %w[くるま クルマ しゃ],
        accent: { "クルマ" => [0] }
      }
      kana, script_variants = build.send(:split_kana, word)

      expect(kana).to eq([{ text: "くるま", accent: [0] }, { text: "しゃ" }])
      expect(script_variants).to eq(["クルマ"])
    end

    it "reads a word in hiragana, unless the word itself has katakana" do
      build = described_class.new(output: output, ranker: "")
      glasses = { spellings: ["眼鏡"], kana: %w[メガネ めがね], accent: {} }
      rose = { spellings: ["バラ色"], kana: %w[バラいろ ばらいろ], accent: {} }

      expect(build.send(:split_kana, glasses)).to eq([[{ text: "めがね" }], ["メガネ"]])
      expect(build.send(:split_kana, rose)).to eq([[{ text: "バラいろ" }], ["ばらいろ"]])
    end

    it "writes the furigana in the script of the reading" do
      build = described_class.new(output: output, ranker: "")
      tobacco = { furigana: [{ t: "煙草", r: "タバコ" }] }
      rose = { furigana: [{ t: "バラ" }, { t: "色", r: "いろ" }] }

      expect(build.send(:export_furigana, tobacco, [{ text: "たばこ" }]))
        .to eq([{ t: "煙草", r: "たばこ" }])
      expect(build.send(:export_furigana, rose, [{ text: "バラいろ" }]))
        .to eq(rose[:furigana])
    end

    it "stops when a reading lists the same sound twice" do
      allow_any_instance_of(described_class).to receive(:split_kana)
        .and_return([[{ text: "くるま" }, { text: "クルマ" }], []])

      expect { build_dataset }.to raise_error(/lists a sound twice/)
    end

    it "puts a reviewed reading before the others" do
      allow_any_instance_of(described_class).to receive(:first_reading_ids)
        .and_return(Set["23"])
      readings = build_dataset["words"].values.map { |word| word["readings"] }
      reviewed = readings.find { |list| list.any? { |r| r["jmdict_id"] == "23" } }

      expect(reviewed.map { |r| r["jmdict_id"] }).to eq(%w[23 21])
    end

    it "stops when two entries share an ID" do
      write_input("custom_example.csv", "id,jp,en\n")
      stub_const("Kanjiman::ID_BYTES", 0)

      expect { build_dataset }.to raise_error(/share the ID/)
    end

    it "skips a sentence whose translation fits another sense better" do
      examples = build_dataset["examples"]
      sentences = examples.values.map { |example| join_pieces(example) }

      expect(sentences).not_to include("学びは六。")
    end

    it "sets one grade bit per school year of a kanji, except for name kanji" do
      kanji = build_dataset["kanji"]
      grades = kanji.transform_values { |entry| entry["level"]["grade"] }

      expect(grades).to eq(
        "学" => 0b000000001,
        "給" => 0b000001000,
        "込" => 0b111000000,
        "伊" => nil,
        "分" => 0b000000010
      )
    end

    it "sets one grade bit per school year of a word, if NINJAL lists it" do
      words = build_dataset["words"]
      spellings = %w[学1 学2 学3 学4]
      readings = spellings.map { |spelling| words[spelling]["readings"].first }
      grades = readings.map { |reading| reading["level"]["grade"] }

      expect(grades).to eq([0b000000111, 0b000111000, 0b111000000, nil])
    end
  end
end

describe Kanjiman::LevelEstimator do
  def create_word(rank, jlpt: nil)
    {
      spellings: ["学"],
      kana: ["がく"],
      rank: rank,
      common: true,
      jlpt: jlpt
    }
  end

  it "rates frequent words easier than infrequent words" do
    frequent = (100..130).map { |rank| create_word(rank, jlpt: 5) }
    infrequent = (20_000..20_030).map { |rank| create_word(rank, jlpt: 1) }
    estimator = described_class.new({}, {}, {}).fit(frequent + infrequent)

    expect(estimator.estimate(create_word(110))).to eq(5)
    expect(estimator.estimate(create_word(20_010))).to eq(1)
  end
end
