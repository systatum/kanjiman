# frozen_string_literal: true

require "tmpdir"
require_relative "../kanjiman"

describe Kanjiman::Build do
  let(:sources) { Dir.mktmpdir }
  let(:output) { File.join(sources, "dist", "kanjiman.json.zst") }

  before do
    stub_const("Kanjiman::DOWNLOAD_DIR", sources)
    write_sources
  end

  after { FileUtils.remove_entry(sources) }

  def write_source(path, content)
    target = File.join(sources, path)
    FileUtils.mkdir_p(File.dirname(target))
    File.write(target, content)
  end

  def create_word(id, spelling, common: true)
    form = { common: common, tags: [] }
    gloss = [{ text: "gloss #{id}" }]
    sense = { partOfSpeech: ["n"], gloss: gloss, misc: [], info: [] }

    {
      id: id,
      kanji: [form.merge(text: spelling)],
      kana: [form.merge(text: "よみ#{id}", appliesToKanji: ["*"])],
      sense: [sense]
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

  # Writes the smallest set of sources that a build accepts.
  def write_sources
    listed_ids = (1..20).map(&:to_s)
    listed = listed_ids.map { |id| create_word(id, "学#{id}") }
    unlisted_common = create_word("21", "学び")
    unlisted_rare = create_word("22", "学匪", common: false)
    words = [*listed, unlisted_common, unlisted_rare]
    grades = { "学" => 1, "給" => 4, "込" => 8, "伊" => 9 }
    characters = grades.map { |literal, grade| create_character(literal, grade) }
    school_list = <<~CSV.encode("Windows-31J")
      語彙配当,見出し,表記
      1,よみ1,学1
      2,よみ2,学2
      3,よみ3,学3
    CSV

    write_source("jmdict-examples-eng.json", JSON.generate(words: words))
    write_source("kanjidic2-en.json", JSON.generate(characters: characters))
    write_source("kradfile.json", JSON.generate(kanji: {}))
    write_source("JmdictFurigana.json", "[]")
    write_source("internet-jp.num", "")
    write_source("kanjium-accents.txt", "")
    write_source("kanji-dojo/letter_decks/n5.csv", "学\n")
    write_source("kanji-dojo/characters/学.json", JSON.generate(strokes: []))
    write_source("ninjal/kyoikukihongoi_2009B.csv", school_list)
    write_source("ninjal/rokusyutaisyo.csv", "")
    write_source("english-wordnet.xml.gz", Zlib.gzip(""))

    header = "jmdict_seq,kana,kanji,waller_definition\n"
    (1..5).each do |level|
      rows = level == 4 ? listed_ids.map { |id| "#{id},,,\n" }.join : ""
      write_source("jlpt-vocab/n#{level}.csv", header + rows)
      write_source("jlpt-decks/n#{level}.csv", "expression,reading\n")
    end
  end

  def build_dataset
    build = described_class.new(output: output, ranker: "")
    allow(build).to receive(:log)
    build.run
    compressed = File.binread(output)
    JSON.parse(Zstd.decompress(compressed))
  end

  describe "#run" do
    it "gives every word a JLPT level, listed or not" do
      words = build_dataset["words"]
      listed = words["学1"].first
      common = words["学び"].first
      rare = words["学匪"].first

      expect(listed["level"]["jlpt"]).to eq("N4")
      expect(common["level"]["jlpt"]).to eq("N4")
      expect(rare["level"]["jlpt"]).to eq("N1")
    end

    it "sets one grade bit per school year of a kanji, except for name kanji" do
      kanji = build_dataset["kanji"]
      grades = kanji.transform_values { |entry| entry["level"]["grade"] }

      expect(grades).to eq(
        "学" => 0b000000001,
        "給" => 0b000001000,
        "込" => 0b111000000,
        "伊" => nil
      )
    end

    it "sets one grade bit per school year of a word, if NINJAL lists it" do
      words = build_dataset["words"]
      spellings = %w[学1 学2 学3 学4]
      grades = spellings.map { |spelling| words[spelling].first["level"]["grade"] }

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
