# frozen_string_literal: true

require_relative "../kanjiman"

# Cross checks the built dataset against the lists that it comes from. Run it after each
# build. Set DATASET to check another file, such as a trial build.
describe "the built dataset" do
  has_lists = Dir.exist?(File.join(Kanjiman::DOWNLOAD_DIR, "jlpt-vocab"))
  needs_lists = "needs the downloads" unless has_lists

  # IDs that are right, although the list describes them in the words of another.
  reviewed_ids = %w[2210780 1270190 1230220 1310620 1253570 1502850 2800530]

  # Maps the rows that describe a word in other terms to the word that they mean.
  reviewed_rows = {
    "売り場" => "1588550", "いらっしゃる" => "1000940", "致す" => "1421900",
    "建て" => "2609780", "いくら～ても" => "1219980", "けんかする" => "1257040",
    "決して" => "1254130", "なさる" => "1157090", "親切" => "1365250",
    "辞典" => "1595270", "頂く" => "1587290", "または" => "1524990",
    "けがする" => "1200220", "おる" => "1577985", "申す" => "1363090",
    "ごらんになる" => "2217040", "チェックする" => "1077550",
    "差し上げる" => "1291270", "伺う" => "1305700", "～やすい" => "1156990",
    "びっくりする" => "1226360", "おいでになる" => "1001180",
    "～まま" => "1585410", "～(に) よると" => "1009660", "召し上がる" => "1346370",
    "おっしゃる" => "1238840", "～(に) ついて" => "1009780", "参る" => "1302070",
    "お陰" => "1001640", "一" => "1160790", "喫茶店" => "1226440",
    "コピーする" => "1050590", "～時間" => "1315920", "～すぎ" => "1195960",
    "そう; そうです" => "2137720", "誰か" => "1416840", "～番" => "2022640",
    "ゆっくりと" => "1013050", "ラジオカセ" => "1138960", "～中" => "2083570",
    "欲しい" => "1547330",
    "～家" => "2220280"
  }

  # Listed words that are not in the dataset, since they have no kanji or kana: ＦＡＸ,
  # ＯＵＴ, ＯＫ and ｘ.
  skipped_ids = %w[1031600 2197150 1014680 1108180]
  skipped_rows = ["ファックス"]

  # Basic words that no source has a clear sentence for.
  words_without_examples = [
    "背 (せい): height",
    "十六日 (じゅうろくにち): 16th day of the month"
  ]

  # Words whose sentences spell them in another way, such as キャンデー for キャンディ.
  words_with_variants = %w[
    ノー モーツァルト バーチャル バレエ ポジション スタジアム ゴールデンウィーク
    コーディネート エディター カチカチ キャンディ ハロウィン アンドロイド
    ミニスカート シンクロナイズ
  ]

  before(:context) do
    path = ENV.fetch("DATASET", File.join(Kanjiman::DIST_DIR, "kanjiman.json.zst"))
    content = File.binread(path)
    content = Zstd.decompress(content) if path.end_with?(".zst")
    @dataset = JSON.parse(content)
    @readings = @dataset["words"].flat_map do |spelling, word|
      word["readings"].map { |reading| reading.merge("spelling" => spelling) }
    end
    @grammar = @dataset["grammar"].map do |pattern, entry|
      kana = entry["forms"].map { |form| { "text" => form } }
      details = { "jmdict_id" => entry["id"].to_s, "pattern" => pattern }
      entry.merge(details, "spelling" => entry["forms"].first, "kana" => kana)
    end
    @by_id = (@readings + @grammar).to_h { |entry| [entry["jmdict_id"], entry] }
    @by_kana = Hash.new { |index, kana| index[kana] = [] }
    (@readings + @grammar).each do |entry|
      entry["kana"].each { |kana| @by_kana[kana["text"]] << entry }
    end
  end

  def read_level(reading) = reading["level"]["jlpt"].delete_prefix("N").to_i

  def list_glosses(reading)
    reading["meanings"].flat_map { |meaning| meaning["gloss"]["en"] }
  end

  def example_ids(reading)
    reading["meanings"].flat_map { |meaning| meaning.fetch("examples", []) }
  end

  # Joins the pieces of an example to its sentence.
  def read_sentence(id) = @dataset["examples"][id.to_s]["ja"].map(&:first).join

  # Lists the rows of a JLPT list with their level, after the corrections of the build.
  def read_list(name, levels)
    levels.flat_map do |level|
      corrections = Kanjiman::JLPT_ID_CORRECTIONS.fetch(level, {})
      path = File.join(Kanjiman::DOWNLOAD_DIR, name, "n#{level}.csv")
      CSV.read(path, headers: true).map do |row|
        id = row["jmdict_seq"]
        row.to_h.merge("level" => level, "id" => corrections.fetch(id, id))
      end
    end
  end

  # Keeps the builder, since it reads the reviewed files each time it is made.
  def read_forms(cell)
    @builder ||= Kanjiman::Build.new
    @builder.send(:jlpt_forms, cell)
  end

  def describe_reading(reading)
    kana = reading["kana"].first["text"]
    "#{reading["spelling"]} (#{kana}): #{list_glosses(reading).first}"
  end

  it "counts its words, kanji and examples right" do
    meta = @dataset["meta"]
    entries = @readings + @grammar
    used_ids = entries.flat_map { |entry| example_ids(entry) }.to_set(&:to_s)

    expect(meta["word_count"]).to eq(@dataset["words"].size)
    expect(meta["kanji_count"]).to eq(@dataset["kanji"].size)
    expect(meta["example_count"]).to eq(@dataset["examples"].size)
    expect(meta["grammar_count"]).to eq(@dataset["grammar"].size)
    # Compares sets, since printing the difference of two long lists takes minutes.
    expect(used_ids == @dataset["examples"].keys.to_set).to be(true)
  end

  it "names every word with a kanji or kana" do
    wrong = @readings.reject do |word|
      word["spelling"].match?(Kanjiman::JAPANESE_RE)
    end

    expect(wrong).to be_empty, wrong.map { |word| word["spelling"] }.join("\n")
  end

  it "has every listed word at its level or an easier one", skip: needs_lists do
    rows = read_list("jlpt-vocab", 1..5).select { |row| row["id"]&.match?(/\A\d+\z/) }
    wrong = rows.reject do |row|
      next true if skipped_ids.include?(row["id"])

      reading = @by_id[row["id"]]
      reading && read_level(reading) >= row["level"]
    end

    expect(wrong).to be_empty, wrong.join("\n")
  end

  it "links no listed word to another word with the same sound", skip: needs_lists do
    wrong = read_list("jlpt-vocab", 1..5).filter_map do |row|
      definition = row["waller_definition"].to_s
      reading = @by_id[row["id"]]
      next if reading.nil? || reviewed_ids.include?(row["id"])
      next if Kanjiman.similar_meaning?(definition, list_glosses(reading))

      better = @by_kana.fetch(row["kana"], []).find do |other|
        is_usual = other["common"] || !reading["common"]
        is_usual && Kanjiman.similar_meaning?(definition, list_glosses(other))
      end
      next unless better

      names = [reading, better].map { |found| describe_reading(found) }.join(" or ")
      "N#{row["level"]} #{row["id"]} #{row["kana"]} #{definition} => #{names}"
    end

    expect(wrong).to be_empty, wrong.join("\n")
  end

  it "has the basic words of the second list in N5 or N4", skip: needs_lists do
    missing = read_list("jlpt-decks", 4..5).filter_map do |row|
      forms = read_forms(row["expression"]) | read_forms(row["reading"])
      words = forms.flat_map { |form| @by_kana.fetch(form, []) }
      next if skipped_rows.include?(row["expression"])

      reviewed_id = reviewed_rows[row["expression"]]
      next if words.push(@by_id[reviewed_id]).compact.any? do |word|
        is_same = Kanjiman.similar_meaning?(row["meaning"], list_glosses(word))
        is_same ||= word["jmdict_id"] == reviewed_id
        is_same && read_level(word) >= row["level"]
      end

      "N#{row["level"]} #{row["expression"]} (#{row["reading"]}): #{row["meaning"]}"
    end

    expect(missing).to be_empty, missing.join("\n")
  end

  it "lists no sound twice in a reading, such as くるま and クルマ" do
    wrong = @readings.reject do |reading|
      sounds = reading["kana"].map { |kana| Kanjiman.to_hiragana(kana["text"]) }
      sounds.uniq.size == sounds.size
    end

    expect(wrong).to be_empty, wrong.map { |word| describe_reading(word) }.join("\n")
  end

  it "reads no word in katakana that is also written in hiragana, unless it has katakana" do
    words = @readings.select { |word| Kanjiman.without_katakana?(word["spelling"]) }
    wrong = words.select do |word|
      katakana = word["kana"].map { |kana| kana["text"] }
        .reject { |text| Kanjiman.without_katakana?(text) }
      katakana.any? { |text| word["spellings"].include?(Kanjiman.to_hiragana(text)) }
    end

    expect(wrong).to be_empty, wrong.map { |word| describe_reading(word) }.join("\n")
  end

  it "puts the reviewed readings first" do
    path = File.join(Kanjiman::INPUT_DIR, "first_readings.csv")
    wrong = CSV.read(path, headers: true).reject do |row|
      first = @dataset["words"].dig(row["word"], "readings", 0)
      first && first["jmdict_id"] == row["jmdict_id"] &&
        first["kana"].first["text"] == row["reading"]
    end

    expect(wrong).to be_empty, wrong.join
  end

  it "gives no old kanji the strokes of its modern form" do
    modern_forms = @dataset["kanji"].select do |literal, entry|
      entry["strokes"] && literal.unicode_normalize(:nfc) != literal
    end

    expect(modern_forms.keys).to be_empty
  end

  it "has every reviewed word at its level" do
    path = File.join(Kanjiman::INPUT_DIR, "word_levels.csv")
    wrong = CSV.read(path, headers: true).reject do |row|
      reading = @by_id[row["jmdict_id"]]
      next false if reading.nil? || read_level(reading) != row["level"].to_i

      kana = reading["kana"].map { |form| form["text"] }
      reading["spelling"] == row["word"] && kana.include?(row["reading"])
    end

    expect(wrong).to be_empty, wrong.join
  end

  it "has every reviewed grammar entry at its level, and no other" do
    rows = %w[grammar.csv grammar_senses.csv].flat_map do |name|
      CSV.read(File.join(Kanjiman::INPUT_DIR, name), headers: true).map(&:to_h)
    end
    levels = rows.to_h { |row| [row["pattern"], "N#{row["level"]}"] }

    found = @grammar.to_h { |entry| [entry["pattern"], entry["level"]["jlpt"]] }

    expect(found).to eq(levels)
  end

  it "lists no grammar as a word" do
    word_ids = @readings.map { |reading| reading["jmdict_id"] }

    expect(word_ids & @grammar.map { |entry| entry["jmdict_id"] }).to be_empty
  end

  it "lists only words that exist for a kanji" do
    listed = @dataset["kanji"].values.flat_map { |kanji| kanji["words"] }

    expect(listed.uniq - @dataset["words"].keys).to be_empty
  end

  it "has no word that a review left out" do
    path = File.join(Kanjiman::INPUT_DIR, "ignored_words.csv")
    ignored_ids = CSV.read(path, headers: true).map { |row| row["jmdict_id"] }

    expect(@by_id.keys & ignored_ids).to be_empty
  end

  it "has no common word made only of N5 and N4 kanji in N2 or N1, unless a list or review does",
     skip: needs_lists do
    listed_ids = read_list("jlpt-vocab", 1..5).map { |row| row["id"] }
    listed_cells = read_list("jlpt-vocab", 1..2).map { |row| row["kanji"] } +
      read_list("jlpt-decks", 1..2).map { |row| row["expression"] }
    listed_forms = listed_cells.flat_map { |cell| read_forms(cell) }.to_set
    reviewed = CSV.read(File.join(Kanjiman::INPUT_DIR, "word_levels.csv"), headers: true)
    listed_ids = (listed_ids + reviewed.map { |row| row["jmdict_id"] }).to_set
    kanji = @dataset["kanji"]

    # Checks the quick conditions first, since there are 180,000 readings.
    candidates = @readings.select { |word| word["common"] && read_level(word) < 3 }
    wrong = candidates.select do |word|
      characters = word["spelling"].scan(Kanjiman::KANJI_RE) - Kanjiman::KANJI_MARKS
      is_basic = characters.any? && characters.all? do |character|
        %w[N5 N4].include?(kanji.dig(character, "level", "jlpt"))
      end
      is_listed = listed_ids.include?(word["jmdict_id"]) ||
        [word["spelling"], *word["spellings"]].any? { |form| listed_forms.include?(form) }
      is_basic && !is_listed
    end
    names = wrong.map { |word| describe_reading(word) }

    expect(names).to be_empty, names.join("\n")
  end

  it "names no word with digits if it has a full kanji spelling" do
    wrong = @readings.select do |word|
      has_kanji_name = word["spellings"].any? do |spelling|
        spelling.match?(Kanjiman::KANJI_RE) && !spelling.match?(Kanjiman::DIGIT_RE)
      end
      word["spelling"].match?(Kanjiman::DIGIT_RE) && has_kanji_name
    end
    readings = @dataset["words"]["一日"]["readings"]
    kana = readings.flat_map { |reading| reading["kana"].map { |form| form["text"] } }

    expect(wrong.map { |word| word["spelling"] }).to be_empty
    expect(kana).to include("いちにち", "ついたち")
  end

  it "has the numbers that only combine basic ones in N5" do
    numbers = @readings.select do |word|
      is_number = word["meanings"].first["pos"].include?("num")
      is_number && word["spelling"].match?(Kanjiman::NUMBER_RE)
    end
    names = numbers.map { |word| word["spelling"] }

    expect(names).to include("十一", "二十", "九十", "三百", "八千")
    expect(numbers.map { |word| read_level(word) }.uniq).to eq([5])
  end

  it "shows an example for every common word in N5 and N4" do
    basic = @readings.select { |word| word["common"] && read_level(word) >= 4 }
    missing = basic.select { |word| example_ids(word).empty? }
    names = missing.map { |word| describe_reading(word) }

    expect(names - words_without_examples).to be_empty
  end

  it "gives every kanji and number of the examples a reading in hiragana" do
    wrong = @dataset["examples"].keys.reject do |id|
      @dataset["examples"][id]["ja"].all? do |text, reading|
        reading ? reading.match?(/\A[ぁ-んゔー・]+\z/) : !text.match?(/[\p{Han}0-9０-９]/)
      end
    end

    expect(wrong).to be_empty, wrong.first(20).map { |id| read_sentence(id) }.join("\n")
  end

  it "translates every example, by language" do
    wrong = @dataset["examples"].reject do |_, example|
      example.keys == %w[ja translation] && !example["translation"]["en"].to_s.strip.empty?
    end

    expect(wrong.keys).to be_empty, wrong.keys.first(20).join("\n")
  end

  it "joins the pieces of an example to the sentence that its ID is made from" do
    wrong = @dataset["examples"].keys.reject do |id|
      Kanjiman.example_id(read_sentence(id)) == id.to_i
    end

    expect(wrong).to be_empty, wrong.first(20).join("\n")
  end

  it "shows a katakana word only in examples that hold it" do
    katakana_words = @readings.select { |word| word["spelling"].match?(/\A[ァ-ヶー]+\z/) }
    checked_words = katakana_words.reject do |word|
      words_with_variants.include?(word["spelling"])
    end
    wrong = checked_words.flat_map do |word|
      forms = word["kana"].map { |kana| kana["text"] } + word["spellings"]
      texts = example_ids(word).map { |id| read_sentence(id) }
      unrelated = texts.reject { |text| forms.any? { |form| text.include?(form) } }
      unrelated.map { |text| "#{word["spelling"]}: #{text}" }
    end

    expect(wrong).to be_empty, wrong.join("\n")
  end
end
