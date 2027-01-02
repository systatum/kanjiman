#!/usr/bin/env ruby
# frozen_string_literal: true

# Builds a kanji + compound-word dataset as JSON.
#
#   bundle install --gemfile data/Gemfile   # once
#   ruby data/kanjiman.rb download          # fetch upstream sources into parser_data/kanjiman/
#   ruby data/kanjiman.rb build             # parse sources, write data/dist/kanjiman.json.zst
#   ruby data/kanjiman.rb all               # both
#   ruby data/kanjiman.rb help [COMMAND]    # options
#
# Gems are declared in data/Gemfile, which is used regardless of the current directory.

ENV["BUNDLE_GEMFILE"] ||= File.join(__dir__, "Gemfile")
require "bundler/setup"

require "csv"
require "digest"
require "json"
require "matrix"
require "parallel"
require "zlib"
require "set"
require "net/http"
require "uri"
require "fileutils"
require "rubygems/package"
require "stringio"
require "time"
require "bzip2/ffi"
require "roo"
require "suika"
require "thor"
require "zstd-ruby"

module Kanjiman
  REPO_ROOT = File.expand_path("..", __dir__)
  DOWNLOAD_DIR = File.join(REPO_ROOT, "parser_data", "kanjiman")
  INPUT_DIR = File.join(__dir__, "input")
  DIST_DIR = File.join(__dir__, "dist")
  ZSTD_LEVEL = 12 # Higher levels save little space and take far longer.
  # Lists the versions of the app that can read the dataset, as in ui/mobile/app.json. An
  # app that is not here keeps the dictionary it has.
  COMPATIBLE_APPS = ["20270102.1"].freeze

  JMDICT_SIMPLIFIED_REPO = "scriptin/jmdict-simplified"
  JMDICT_FURIGANA_REPO = "Doublevil/JmdictFurigana"
  WORDNET_REPO = "globalwordnet/english-wordnet"
  # Pinned so rebuilds give the same kanji levels and stroke data.
  KANJI_DOJO_URL = "https://codeload.github.com/syt0r/Kanji-Dojo-Data/tar.gz/" \
                   "7b9e42b6063138954efc4d0bec9aca24aa7e6402"
  KANJI_DOJO_FOLDERS = %w[letter_decks characters].freeze
  JLPT_VOCAB_BASE_URL = "https://raw.githubusercontent.com/stephenmk/yomitan-jlpt-vocab/refs/heads/main/original_data/"
  # Pinned so rebuilds give the same word levels.
  JLPT_DECKS_BASE_URL = "https://raw.githubusercontent.com/jamsinclair/open-anki-jlpt-decks/" \
                        "9b0bf31aa0359f1bfeef4199342f4d1eac2afee4/src/"
  NINJAL_BASE_URL = "https://mmsrv.ninjal.ac.jp/brfvep/"
  NINJAL_SCHOOL_FILE = "kyoikukihongoi_2009B.csv"
  NINJAL_LEARNER_FILE = "rokusyutaisyo.csv"
  BASIC_LEVELS = [5, 4].freeze
  EASIEST_LEVEL = 5
  # The hardest level that an estimate may give a word made only of N5 kanji.
  HARDEST_BASIC_LEVEL = 3
  HARDEST_LEVEL = 1

  # Number of leading SHA-512 bytes in an ID. Fits a JavaScript number.
  ID_BYTES = 5

  # Corrects the IDs of the JLPT word list that name another word with the same sound,
  # such as これ (hey) for 此れ (this). Maps a level and a wrong ID to the right one.
  JLPT_ID_CORRECTIONS = {
    5 => {
      "1182880" => "1123880", # ボタン: peony, button
      "2216120" => "1628530", # これ: hey, this
      "2216210" => "1006970", # それ: there!, that
      "2546180" => "1597350", # だんだん: thank you, gradually
      "2784220" => "1128430", # マッチ: a match for lighting a fire
      "2846389" => "1050390", # コップ: a glass
      "2847612" => "1000580"  # あれ: huh?, that
    },
    4 => {
      "2524270" => "1313580", # こと: thing
      "2607730" => "1012500"  # もし: if
    },
    3 => {
      "1001560" => "1365040", # おや: oh!, parent
      "1594530" => "1579490", # しまい: end, sisters
      "1632200" => "1454350", # どうか: please, copper coin
      "2179090" => "1005580", # しばしば: often
      "2252690" => nil, # ド: extreme, listed with the meanings of 奴
      "2771700" => "1570120"  # やや: a little
    }
  }.freeze

  # Fills gaps in the JLPT kanji list. The JLPT of before 2010 had 分 in its easiest level.
  ADDED_KANJI_LEVELS = { "分" => 5 }.freeze

  # Grades are bit flags holding one bit per school year, with year 1 as the lowest.
  ELEMENTARY_YEARS = (1..6)
  JUNIOR_HIGH_YEARS = (7..9)
  JUNIOR_HIGH_CODE = 8 # KANJIDIC's single code for all kanji taught in junior high.
  STAGE_YEARS = { "1" => (1..3), "2" => (4..6), "3" => JUNIOR_HIGH_YEARS }.freeze

  # Tatoeba sentence pairs, each indexed by the words and senses that it uses.
  EXAMPLES_URL = "http://ftp.edrdg.org/pub/Nihongo/examples.utf.gz"
  EXAMPLES_FILE = "examples.utf.gz"
  TATOEBA_BASE_URL = "https://downloads.tatoeba.org/exports/per_language/"
  TATOEBA_FILES = %w[
    jpn/jpn_sentences.tsv.bz2
    jpn/jpn-eng_links.tsv.bz2
    eng/eng_sentences.tsv.bz2
  ].freeze
  # English Wiktionary, extracted to JSON lines by kaikki.org.
  WIKTIONARY_URL = "https://kaikki.org/dictionary/Japanese/" \
                   "kaikki.org-dictionary-Japanese.jsonl.gz"
  WIKTIONARY_FILE = "wiktionary-ja.jsonl.gz"
  # Wikipedia articles about Kyoto, translated by NICT.
  KYOTO_URL = "https://www.phontron.com/kftt/download/kftt-data-1.0.tar.gz"
  KYOTO_FILES = %w[kyoto-train.ja kyoto-train.en].freeze
  # Enough to choose from, since splitting all of its sentences takes many minutes.
  KYOTO_SENTENCES_PER_WORD = 20
  # A sense keeps this share of its sentences, rounded up, but never above the maximum.
  EXAMPLE_SHARE = 0.4r
  MAX_EXAMPLES = 6
  EXAMPLE_LENGTH = 20 # Preferred number of characters in a sentence.
  EXAMPLE_LENGTHS = (4..60) # Accepted numbers of characters.

  LEEDS_FREQ_URL = "https://web.archive.org/web/20230924010025id_/http://corpus.leeds.ac.uk/frqc/internet-jp.num"
  # Pitch accents from Kanjium (https://github.com/mifunetoshiro/kanjium, CC BY-SA 4.0), pinned to the
  # last commit that changed the file (2024-06-16). Kanjium asks for this attribution: "The pitch accent
  # notation, verb particle data, phonetics, homonyms and other additions or modifications to EDICT,
  # KANJIDIC or KRADFILE were provided by Uros O. through his free database."
  KANJIUM_ACCENTS_URL = "https://raw.githubusercontent.com/mifunetoshiro/kanjium/685d4d723d6d20bf9beb169103aeac188eb067ad/data/source_files/raw/accents.txt"

  # Kanji/kana forms carrying these JMdict tags are irregular, outdated or
  # search-only spellings; they should not make a word show up under a kanji.
  IGNORED_FORM_TAGS = %w[iK oK sK ik ok sk].freeze

  KANJI_RE = /[\p{Han}々〆ヶ]/
  JAPANESE_RE = /[\p{Han}\p{Hiragana}\p{Katakana}]/
  # These stand for a repetition or a counter, so they say nothing about the level.
  KANJI_MARKS = %w[々 〆 ヶ 〇].freeze
  DIGIT_RE = /[0-9０-９]/
  # Matches a number that only combines basic ones, such as 二十 or 三百.
  NUMBER_RE = /\A[一二三四五六七八九十百千]{2,}\z/
  # Ends at the last kanji, without most endings that change: 食べ歩 in 食べ歩く.
  KANJI_STEM = /\A.*#{KANJI_RE}/
  MAX_STEM_LENGTH = 10
  KATAKANA_RUN = /[ァ-ヶー]{2,}/
  KATAKANA_WORD = /\A#{KATAKANA_RUN}\z/

  # Writes katakana as hiragana, so that クルマ and くるま compare as equal.
  def self.to_hiragana(text) = text.tr("ァ-ヶ", "ぁ-ゖ")

  # Tells whether a text is free of katakana, such as めがね or 眼鏡.
  def self.without_katakana?(text) = to_hiragana(text) == text

  # Tells whether a word is written only in kana, which then doubles as its spelling.
  def self.kana_word?(word) = word[:spellings] == word[:kana]

  # Lists the kana words that sound like a word with kanji, such as いくら and 幾ら.
  def self.find_homophones(words)
    kana_words, others = words.partition { |word| kana_word?(word) }
    readings = others.flat_map { |word| word[:kana] }.to_set
    kana_words.select { |word| word[:kana].any? { |text| readings.include?(text) } }
  end

  # Tells whether a sense belongs to a word that is usually written in kana.
  def self.usually_kana?(sense) = sense[:misc].include?("uk")

  # Tells whether a definition shares a word with the glosses, whatever their endings.
  def self.similar_meaning?(definition, glosses)
    definition_stems = meaning_stems(definition)
    definition_stems.intersect?(meaning_stems(glosses.join(" ")))
  end

  # Keeps the filler words of a text that has no others, such as "this one".
  def self.meaning_stems(text)
    words = text.downcase.scan(/[a-z]+/)
    content_words = words - FILLER_WORDS
    content_words = words if content_words.empty?
    content_words.map { |word| word.delete_suffix("s")[0, 5] }
  end
  FILLER_WORDS = %w[
    a an the to of in on or and be is for with by at as it one something someone etc e g
  ].freeze

  # Derives an ID from a text alone, so it never depends on the rest of the list.
  def self.stable_id(text)
    digest = Digest::SHA512.digest(text)
    digest.byteslice(0, ID_BYTES).unpack1("H*").hex
  end

  # Has a prefix, since some proverbs are both a word and an example sentence.
  def self.example_id(sentence) = stable_id("example:#{sentence}")

  # Meanings are { language => values } so translations can be added next to English.
  LANGUAGE = "en"

  # ---------------------------------------------------------------------------
  # 2200 Kanji Frequency List
  # ---------------------------------------------------------------------------
  # Source of `kanji[c].rank.general`:
  #
  #   Patrick Kandrac, "2200 Kanji Frequency List" (2200 KFL), version 1.3.
  #   https://www.researchgate.net/publication/416718808_2200_Kanji_Frequency_List
  #
  #   "This is the updated version of 2242 KANJI FREQUENCY LIST 1.2, from which
  #   42 kanji were removed due their absence in five or more frequency data
  #   sources. The number of sources has significantly increased, from seven in
  #   the 1.2 version to as many as fourteen in this version, including Netflix
  #   subtitles data, novels, and many more. The file contains seven worksheets,
  #   so reading the INFO worksheet first is recommended."
  #
  # The list aggregates 14 kanji frequency databases (Bunkachō, KANJIDIC2,
  # Google, Netflix subtitles, drama subtitles, novels, Wikipedia, Mainichi
  # newspaper, ...). In the ORDER worksheet, column FORM holds the kanji, the
  # next 14 columns (Bunkacho ... Tokuhiro) hold its rank in each source (the
  # INFO sheet calls this "frequency number", FN; 1 = most frequent), and AVG is
  # the average of those 14 ranks (e.g. 人 = 5.29). The author's row order
  # follows AVG only roughly (~80 kanji are placed out of strict AVG order). We
  # use the row order as the rank (1 = first row) and keep AVG as `kfl_avg_rank`.
  #
  # The spreadsheet is kept in data/input, since ResearchGate requires a login.
  module KanjiFrequencyList
    DEFAULT_PATH = File.join(INPUT_DIR, "2200KFL1.3.xlsx")
    SHEET = "ORDER"

    module_function

    # => { "人" => { rank: 1, avg: 5.29 }, "一" => { rank: 2, avg: ... }, ... }
    def entries(path)
      sheet = Roo::Excelx.new(path).sheet(SHEET)
      header = sheet.row(1)
      form = header.index("FORM") or raise "#{path}: no FORM column in #{SHEET}"
      avg = header.index("AVG") or raise "#{path}: no AVG column in #{SHEET}"

      (2..sheet.last_row)
        .map { |i| sheet.row(i) }
        .select { |row| row[form].to_s.match?(/\A#{KANJI_RE}\z/o) && row[avg].is_a?(Numeric) }
        .each_with_index
        .to_h { |row, i| [row[form], { rank: i + 1, avg: row[avg].to_f.round(2) }] }
    end
  end

  # ---------------------------------------------------------------------------
  # WordNet
  # ---------------------------------------------------------------------------
  # Open English WordNet (https://github.com/globalwordnet/english-wordnet,
  # CC BY 4.0), read from its WN-LMF XML release. Used for lemmatizing English
  # glosses and for synonyms: words sharing a synset (salary, wage, pay, ...).
  class WordNet
    # Only a lemma's most common senses count, to keep rare senses from making
    # unrelated words look synonymous.
    SENSES_PER_LEMMA = 2
    STOPWORDS = %w[
      a an the to of in on for and or
      be with by at as from into one's oneself something someone
    ].to_set
    SUFFIX_RULES = [
      [/ies\z/, "y"], [/(ss|sh|ch|x|z)es\z/, '\1'], [/s\z/, ""],
      [/ied\z/, "y"], [/(\w)\1ed\z/, '\1'], [/ed\z/, ""], [/ed\z/, "e"],
      [/(\w)\1ing\z/, '\1'], [/ing\z/, ""], [/ing\z/, "e"]
    ].freeze

    def initialize(path)
      @synsets = Hash.new { |h, k| h[k] = [] } # lemma => synset ids, most common senses first
      @forms = {} # irregular inflection => lemma
      entry_lemma = {}
      members = {}
      entry = nil

      Zlib::GzipReader.open(path) do |gz|
        gz.each_line do |line|
          if (m = line.match(/<LexicalEntry id="([^"]+)"/))
            entry = { id: m[1], senses: [] }
          elsif entry && (m = line.match(/<Lemma writtenForm="([^"]+)"/))
            entry[:lemma] = m[1].gsub("&apos;", "'").downcase
          elsif entry && (m = line.match(/<Form writtenForm="([^"]+)"/))
            @forms[m[1].downcase] ||= entry[:lemma]
          elsif entry && (m = line.match(/<Sense id="[^"]+"[^>]*synset="([^"]+)"/))
            entry[:senses] << m[1]
          elsif entry && line.include?("</LexicalEntry>")
            entry_lemma[entry[:id]] = entry[:lemma]
            @synsets[entry[:lemma]].concat(entry[:senses].first(SENSES_PER_LEMMA))
            entry = nil
          elsif (m = line.match(/<Synset id="([^"]+)"[^>]*members="([^"]+)"/))
            members[m[1]] = m[2].split
          end
        end
      end

      @members = members.transform_values { |ids| ids.map { |id| entry_lemma[id] } }
      @lemma_cache = {}
      @synonym_cache = {}
    end

    # Possible dictionary forms of a word: "wages" => {"wage"}, "eating" => {"eating", "eat"}.
    def lemmas(word)
      @lemma_cache[word] ||= begin
        found = Set.new
        found << word if @synsets.key?(word)
        found << @forms[word] if @forms[word]
        SUFFIX_RULES.each do |pattern, replacement|
          candidate = word.sub(pattern, replacement)
          found << candidate if candidate != word && @synsets.key?(candidate)
        end
        found.empty? ? Set[word] : found
      end
    end

    def synonyms(lemma)
      @synonym_cache[lemma] ||= @synsets[lemma].flat_map { |s| @members[s] }.to_set
    end

    # Lemmatizes every content word of an English text.
    def content_lemmas(text)
      lemmatize_words(text).reduce(Set.new, :|)
    end

    # Lists the lemmas of each content word, such as hand and hands for hands.
    def lemmatize_words(text)
      content = normalize(text).split.uniq - STOPWORDS.to_a
      content.map { |word| lemmas(word) }
    end

    # Lowercases a text and drops its notes, punctuation and leading article.
    def normalize(text)
      text
        .downcase
        .gsub(/\([^)]*\)/, " ")
        .gsub(/[^a-z' -]/, " ")
        .squeeze(" ")
        .strip
        .sub(/\A(to|a|an|the) /, "")
    end
  end

  # ---------------------------------------------------------------------------
  # Kanji meaning order
  # ---------------------------------------------------------------------------
  # Reorders a kanji's English meanings so the first one helps a learner take
  # its compounds apart instead of restating one of them. KANJIDIC lists 給 as
  # "salary, wage, gift, allow, grant, bestow on"; but 給料 and 給与 mean
  # "salary", so showing 給 = salary next to 給料 = salary teaches nothing.
  # Leading with "grant" lets 給 (grant) + 料 (fee) = salary make sense.
  #
  # Each meaning is scored against the kanji's most useful compounds (the
  # first TOP_COMPOUNDS in the kanji's word order, weighted by position):
  #
  # - collision: the compound's headline gloss (first glosses of its first
  #   sense) is the meaning itself or a WordNet synonym of it (給料 "salary").
  #   It does not count when another kanji of the compound shares the meaning
  #   (希望 "hope": 望 also means hope) or the rest is only a category or
  #   honorific suffix (女性, 神様, 薬品).
  # - support: the meaning or a synonym appears inside any of the compound's
  #   glosses (月給 "monthly salary"): the meaning is a productive sense.
  #
  # Same-word matches count fully, synonym matches half. A meaning is
  # "confusing" when its collisions clearly outweigh its support. Only when the
  # first meaning is confusing does a different meaning take the lead: the
  # clearest well-supported one that is not merely a synonym of it (犯 "crime"
  # is not replaced by "offense"). Otherwise KANJIDIC's order, which usually
  # starts with the core sense, is kept, with confusing meanings moved last.
  class MeaningRanker
    TOP_COMPOUNDS = 40
    HEADLINE_GLOSSES = 2
    COLLISION_PENALTY = 2.0
    MIN_COLLISION = 1.0
    MIN_SUPPORT = 0.75
    SYNONYM_STRENGTH = 0.5
    AFFIXES = %w[様 性 的 品 物 者].to_set

    Score = Struct.new(:meaning, :index, :exact, :synonyms, :support, :collision, :collisions, keyword_init: true) do
      def net = support - (COLLISION_PENALTY * collision)
      def confusing? = net.negative? && collision >= MIN_COLLISION
    end

    def initialize(wordnet, kanji_meanings)
      @wordnet = wordnet
      @kanji_meanings = kanji_meanings # { "料" => ["fee", "materials"], ... }
      @phrase_cache = {}
      @token_cache = {}
    end

    # compounds: [[spelling, [[gloss, ...] per sense]], ...] most useful first.
    # Returns [ordered meanings, scores].
    def rank(kanji, meanings, compounds)
      return [meanings, []] if meanings.size < 2

      compounds = compounds.select { |spelling, _| spelling.scan(KANJI_RE).size >= 2 }.first(TOP_COMPOUNDS)
      scores = meanings.each_with_index.map { |meaning, index| score(kanji, meaning, index, compounds) }

      clear, confusing = scores.partition { |s| !s.confusing? }
      lead = scores.first
      if lead.confusing?
        replacement = clear.select { |s| s.support >= MIN_SUPPORT && !related?(s, lead) }.max_by { |s| [s.net, -s.index] }
        lead = replacement if replacement
      end

      [([lead] + (clear - [lead]) + (confusing - [lead])).map(&:meaning), scores]
    end

    private

    def score(kanji, meaning, index, compounds)
      exact = phrase_lemmas(meaning)
      synonyms = exact.flat_map { |l| @wordnet.synonyms(l).to_a }.to_set - exact
      s = Score.new(meaning: meaning, index: index, exact: exact, synonyms: synonyms, support: 0.0, collision: 0.0, collisions: [])

      compounds.each_with_index do |(spelling, senses), position|
        weight = 1.0 / (1 + (0.25 * position))
        headline = senses.first.first(HEADLINE_GLOSSES).map { |g| phrase_lemmas(g) }.reduce(Set.new, :|)
        hit = strength(s, headline)

        if hit.positive? && !restated_by_other_kanji?(kanji, spelling, s)
          s.collision += weight * hit
          s.collisions << spelling
        else
          hit = senses.flatten.map { |g| strength(s, token_lemmas(g)) }.max.to_f
          s.support += weight * hit
        end
      end
      s
    end

    def restated_by_other_kanji?(kanji, spelling, score)
      others = spelling.scan(KANJI_RE).uniq - [kanji]
      others.all? { |c| AFFIXES.include?(c) } ||
        others.any? { |c| @kanji_meanings.fetch(c, []).any? { |m| strength(score, phrase_lemmas(m)).positive? } }
    end

    # 1.0 for the same word, SYNONYM_STRENGTH for a WordNet synonym, else 0.
    def strength(score, candidates)
      return 1.0 if score.exact.intersect?(candidates)
      return SYNONYM_STRENGTH if score.synonyms.intersect?(candidates)

      0.0
    end

    # Same word or WordNet synonyms: swapping one for the other would not help.
    def related?(a, b)
      a.exact.intersect?(b.exact | b.synonyms) || b.exact.intersect?(a.synonyms)
    end

    # A whole gloss as lemmas: "wages" => {"wage"}; phrases stay whole, plus
    # their head without a trailing particle ("bestow on" => "bestow").
    def phrase_lemmas(text)
      @phrase_cache[text] ||= begin
        phrase = @wordnet.normalize(text)
        words = phrase.split
        if words.size == 1 then @wordnet.lemmas(words.first)
        elsif words.size > 1 && WordNet::STOPWORDS.include?(words.last)
          head = words[0...-1].join(" ")
          Set[phrase] | @wordnet.lemmas(head)
        else Set[phrase]
        end
      end
    end

    # Every content word of a gloss as lemmas, plus the whole gloss.
    def token_lemmas(text)
      @token_cache[text] ||= Set[@wordnet.normalize(text)] | @wordnet.content_lemmas(text)
    end
  end

  # Holds the examples that were reviewed by hand, from three files in data/input:
  #
  # - ignored_example.csv: examples that a word must not show, such as one that reads the
  #   word in another way. Other words may still show them.
  # - custom_example.csv: sentences of our own, for words that no source covers.
  # - custom_example_links.csv: the words that show a custom sentence, with their reading.
  class ReviewedExamples
    Link = Struct.new(:example_id, :jmdict_id, :sense, :word, :reading, keyword_init: true)

    def initialize
      @ignored = read_rows("ignored_example.csv").to_set do |row|
        [row["id"].to_i, row["jmdict_id"]]
      end
      @custom = read_rows("custom_example.csv").to_h do |row|
        [row["id"].to_i, { id: row["id"].to_i, ja: row["jp"], translation: { LANGUAGE => row["en"] } }]
      end
      @links = read_rows("custom_example_links.csv").map do |row|
        Link.new(
          example_id: row["example_id"].to_i,
          jmdict_id: row["jmdict_id"],
          sense: row["sense"].to_i,
          word: row["word"],
          reading: row["reading"]
        )
      end
    end

    def ignored?(example_id, jmdict_id) = @ignored.include?([example_id, jmdict_id])

    # Yields each custom example with the JMdict ID and sense number that show it.
    def each_custom_link
      @links.each do |link|
        example = @custom[link.example_id]
        yield example, link.jmdict_id, link.sense if example
      end
    end

    # Stops the build when a row cannot be right. Skips words that the build leaves out.
    def check(words)
      @custom.each_value do |example|
        id = Kanjiman.example_id(example[:ja])
        raise "#{example[:ja]} needs the ID #{id}" if example[:id] != id
      end
      @links.each do |link|
        word = words[link.jmdict_id]
        next if word.nil? || word[:kana].include?(link.reading)

        raise "#{link.word} has no reading #{link.reading} (#{link.jmdict_id})"
      end
    end

    private

    def read_rows(name)
      path = File.join(INPUT_DIR, name)
      File.exist?(path) ? CSV.read(path, headers: true) : []
    end
  end

  # Holds how each kanji and number of the example sentences is read. They were reviewed
  # by hand, since no analyzer knows whether 一日 is いちにち or ついたち in a sentence.
  # Each line of example_readings.txt is a sentence such as ｜友《とも》｜達《だち》が｜来《き》た。
  class ExampleReadings
    PIECE = /｜([^《]+)《([^》]+)》|([^｜]+)/
    NEEDS_READING = Regexp.union(KANJI_RE, /[0-9０-９]/)

    def initialize
      path = File.join(INPUT_DIR, "example_readings.txt")
      lines = File.exist?(path) ? File.readlines(path, chomp: true) : []
      @pieces = lines.to_h do |line|
        pieces = line.scan(PIECE).map { |text, reading, plain| plain ? [plain] : [text, reading] }
        [pieces.map(&:first).join, pieces]
      end
    end

    # Splits a sentence into [text, reading] pairs, and [text] where it needs no reading.
    # Returns one piece for a sentence that nobody has reviewed yet.
    def split(sentence) = @pieces.fetch(sentence) { [[sentence]] }

    def missing?(sentence) = sentence.match?(NEEDS_READING) && !@pieces.key?(sentence)
  end

  # Finds the dictionary words and senses that a Japanese sentence uses.
  class SentenceMatcher
    MAX_TOKENS = 6 # Per word, since long words are split into several tokens.
    BASE_FORM = 6 # Position in the features of a token.
    PROCESSES = 4
    BATCH_SIZE = 500 # Sentences that a process handles at a time.
    # Shared words that a later sense needs beyond any other, since the first sense is
    # the usual one. This raised the right choices from 83% to 93% in a test.
    LATER_SENSE_LEAD = 2

    # Shared, since loading its dictionary takes seconds.
    def self.tagger
      @tagger ||= Suika::Tagger.new
    end

    def initialize(words, wordnet)
      @wordnet = wordnet
      @entries = Hash.new { |index, spelling| index[spelling] = [] }
      words.each_value { |word| word[:spellings].each { |s| @entries[s] << word } }
      homophones = Kanjiman.find_homophones(words.values)
      @ambiguous_spellings = homophones.flat_map { |word| word[:spellings] }.to_set
      @gloss_lemmas = {}.compare_by_identity
    end

    def entries(spelling)
      @entries.fetch(spelling, [])
    end

    # Yields each sense that a pair of sentences uses, if the translation tells which.
    def each_match(pairs, strict: false)
      split_sentences(pairs.map(&:first)).zip(pairs) do |spellings, (ja, en)|
        senses = spellings.filter_map do |spelling|
          find_sense(entries(spelling), en, strict: strict)
        end
        senses.uniq(&:object_id).each { |sense| yield sense, ja, en }
      end
    end

    # Picks the sense whose glosses share the most words with the text, or nil when
    # there is no clear winner. An only sense needs no shared word, unless strict.
    def find_sense(entries, text, strict: false, later_lead: LATER_SENSE_LEAD)
      senses = entries.flat_map { |word| word[:senses] }
      return senses.first if senses.one? && !strict

      words = @wordnet.lemmatize_words(text)
      overlaps = senses.map do |sense|
        words.count { |lemmas| lemmas.intersect?(gloss_lemmas(sense)) }
      end
      best, second = overlaps.max(2)
      return if best.nil?

      index = overlaps.index(best)
      needed_lead = index.zero? ? 1 : later_lead
      senses[index] if best - (second || 0) >= needed_lead
    end

    # Checks that a text suits the sense at least as well as the word's other senses,
    # since the index predates some changes to the sense numbers in JMdict.
    def fits?(word, sense, text)
      return true if word[:senses].one?

      lemmas = @wordnet.content_lemmas(text)
      numbers = text.scan(/\d+/)
      overlaps = word[:senses].map do |other|
        # Numbers count as well, since a date may share nothing else with its gloss.
        shared_numbers = other[:gloss].join(" ").scan(/\d+/) & numbers
        (gloss_lemmas(other) & lemmas).size + shared_numbers.size
      end
      overlap = overlaps[word[:senses].index { |other| other.equal?(sense) }]
      overlap.positive? && overlap == overlaps.max
    end

    private

    # Lists the dictionary words of each sentence, in the order of the sentences.
    def split_sentences(sentences)
      self.class.tagger # Loads it once, before the processes start.
      batches = sentences.each_slice(BATCH_SIZE).to_a
      Parallel.flat_map(batches, in_processes: PROCESSES) do |batch|
        batch.map { |sentence| find_spellings(sentence) }
      end
    end

    # Prefers the longest word at each position.
    def find_spellings(sentence)
      tokens = self.class.tagger.parse(sentence).map { |line| read_token(line) }
      found = []
      position = 0
      while position < tokens.size
        size, spelling = find_longest(tokens, position)
        found << spelling if spelling
        position += size
      end
      found
    end

    def find_longest(tokens, position)
      longest = [MAX_TOKENS, tokens.size - position].min
      longest.downto(1) do |size|
        *head, last = tokens[position, size]
        prefix = head.map(&:first).join
        last.reverse_each do |form|
          spelling = prefix + form
          next if @ambiguous_spellings.include?(spelling)
          return [size, spelling] if @entries.key?(spelling)
        end
      end
      [1, nil]
    end

    # Returns the text of a token and its base form, such as 書い and 書く.
    def read_token(line)
      text, features = line.split("\t")
      base = features.split(",")[BASE_FORM]
      base.nil? || base == "*" ? [text] : [text, base]
    end

    def gloss_lemmas(sense)
      @gloss_lemmas[sense] ||= @wordnet.content_lemmas(sense[:gloss].join(" "))
    end
  end

  # ---------------------------------------------------------------------------
  # Word level estimate
  # ---------------------------------------------------------------------------
  # Linear model of a word's JLPT level, fitted on the words whose level is known.
  # It looks at the word's kanji, its corpus frequency and two NINJAL databases:
  # one grading words by Japanese school stage, one comparing learner word lists.
  class LevelEstimator
    UNRANKED = 40_000 # Stands in for the rank of words outside the corpus list.
    INTERCEPT = 1.0
    RIDGE = 1.0
    BASIC_MARK = "◎" # Marks the more basic words in NINJAL's own learner list.
    STAGES = %w[1 2 3].freeze
    LEARNER_LISTS = %w[初級500語 七種対照 工藤 木幡 玉村].freeze

    def initialize(kanji_levels, school, learner)
      @kanji_levels = kanji_levels
      @school = school
      @learner = learner
    end

    def fit(words)
      x = Matrix.rows(words.map { |word| features(word) })
      y = Vector.elements(words.map { |word| word[:jlpt].to_f })
      # A small ridge term keeps the equations solvable.
      ridge = Matrix.identity(x.column_count) * RIDGE
      @weights = ((x.transpose * x) + ridge).lup.solve(x.transpose * y)
      self
    end

    def estimate(word)
      Vector.elements(features(word)).inner_product(@weights).round.clamp(1, 5)
    end

    private

    def features(word)
      levels = word[:spellings].first.scan(KANJI_RE).map { |c| @kanji_levels.fetch(c, 0) }
      levels = [0] if levels.empty?
      school = lookup(@school, word)
      learner = lookup(@learner, word)

      stages = STAGES.map { |stage| flag(school["語彙配当"] == stage) }
      lists = LEARNER_LISTS.map { |list| flag(learner[list]) }

      [
        INTERCEPT,
        levels.min.to_f,
        levels.sum.fdiv(levels.size),
        Math.log(word[:rank] || UNRANKED),
        flag(word[:rank].nil?),
        flag(word[:common]),
        school["出現数"].to_f,
        flag(school["国語研"]),
        flag(school["国語研"] == BASIC_MARK),
        *stages,
        *lists
      ]
    end

    def lookup(index, word)
      forms = word[:spellings].product(word[:kana])
      index.values_at(*forms).compact.first || {}
    end

    def flag(value) = value ? 1.0 : 0.0
  end

  # ---------------------------------------------------------------------------
  # Download
  # ---------------------------------------------------------------------------
  module Download
    module_function

    def run(force: false)
      FileUtils.mkdir_p(DOWNLOAD_DIR)

      simplified = latest_release_assets(JMDICT_SIMPLIFIED_REPO)
      # jmdict-examples-eng is the full English JMdict plus Tatoeba example sentences.
      %w[jmdict-examples-eng kanjidic2-en kradfile].each do |prefix|
        asset = simplified.find { |a| a["name"].match?(/\A#{prefix}-\d.*\.json\.tgz\z/) }
        raise "No #{prefix} asset in #{JMDICT_SIMPLIFIED_REPO} latest release" unless asset

        fetch_tgz_json(asset["browser_download_url"], File.join(DOWNLOAD_DIR, "#{prefix}.json"), force: force)
      end

      furigana = latest_release_assets(JMDICT_FURIGANA_REPO).find { |a| a["name"] == "JmdictFurigana.json.tar.gz" }
      raise "No JmdictFurigana.json.tar.gz asset" unless furigana

      fetch_tgz_json(furigana["browser_download_url"], File.join(DOWNLOAD_DIR, "JmdictFurigana.json"), force: force)

      wordnet = latest_release_assets(WORDNET_REPO).find { |a| a["name"].match?(/\Aenglish-wordnet-\d{4}\.xml\.gz\z/) }
      raise "No english-wordnet-YYYY.xml.gz asset in #{WORDNET_REPO} latest release" unless wordnet

      fetch(wordnet["browser_download_url"], File.join(DOWNLOAD_DIR, "english-wordnet.xml.gz"), force: force)

      (1..5).each do |n|
        fetch(JLPT_VOCAB_BASE_URL + "n#{n}.csv", File.join(DOWNLOAD_DIR, "jlpt-vocab", "n#{n}.csv"), force: force)
        deck = File.join(DOWNLOAD_DIR, "jlpt-decks", "n#{n}.csv")
        fetch(JLPT_DECKS_BASE_URL + "n#{n}.csv", deck, force: force)
      end

      [NINJAL_SCHOOL_FILE, NINJAL_LEARNER_FILE].each do |name|
        database = File.join(DOWNLOAD_DIR, "ninjal", name)
        fetch(NINJAL_BASE_URL + name, database, force: force)
      end

      fetch(EXAMPLES_URL, File.join(DOWNLOAD_DIR, EXAMPLES_FILE), force: force)
      TATOEBA_FILES.each do |path|
        export = File.join(DOWNLOAD_DIR, "tatoeba", File.basename(path))
        fetch(TATOEBA_BASE_URL + path, export, force: force)
      end
      fetch(WIKTIONARY_URL, File.join(DOWNLOAD_DIR, WIKTIONARY_FILE), force: force)
      fetch_kyoto(File.join(DOWNLOAD_DIR, "kyoto"), force: force)
      fetch(LEEDS_FREQ_URL, File.join(DOWNLOAD_DIR, "internet-jp.num"), force: force)
      fetch(KANJIUM_ACCENTS_URL, File.join(DOWNLOAD_DIR, "kanjium-accents.txt"), force: force)
      fetch_kanji_dojo(File.join(DOWNLOAD_DIR, "kanji-dojo"), force: force)
    end

    def latest_release_assets(repo)
      JSON.parse(http_get("https://api.github.com/repos/#{repo}/releases/latest"))["assets"]
    end

    def fetch(url, dest, force:)
      return log("skip   #{rel(dest)} (exists)") if File.exist?(dest) && !force

      log("fetch  #{url}")
      FileUtils.mkdir_p(File.dirname(dest))
      File.binwrite("#{dest}.part", http_get(url))
      File.rename("#{dest}.part", dest)
    end

    # Downloads a .tar.gz holding a single JSON file and stores that file at +dest+.
    def fetch_tgz_json(url, dest, force:)
      return log("skip   #{rel(dest)} (exists)") if File.exist?(dest) && !force

      log("fetch  #{url}")
      archive = http_get(url)
      Gem::Package::TarReader.new(Zlib::GzipReader.new(StringIO.new(archive))) do |tar|
        entry = tar.find { |e| e.file? && e.full_name.end_with?(".json") }
        raise "No JSON file inside #{url}" unless entry

        File.binwrite("#{dest}.part", entry.read)
        File.rename("#{dest}.part", dest)
      end
    end

    # Downloads the level lists and stroke files of Kanji-Dojo-Data into +dest+.
    def fetch_kanji_dojo(dest, force:)
      return log("skip   #{rel(dest)} (exists)") if Dir.exist?(dest) && !force

      log("fetch  #{KANJI_DOJO_URL}")
      archive = http_get(KANJI_DOJO_URL)
      partial = "#{dest}.part"
      FileUtils.rm_rf(partial)
      KANJI_DOJO_FOLDERS.each { |f| FileUtils.mkdir_p(File.join(partial, f)) }

      Gem::Package::TarReader.new(Zlib::GzipReader.new(StringIO.new(archive))) do |tar|
        tar.each do |entry|
          path = entry.full_name.dup.force_encoding(Encoding::UTF_8)
          match = path.match(%r{\A[^/]+/data/([^/]+)/([^/]+\.(?:csv|json))\z})
          next unless entry.file? && match && KANJI_DOJO_FOLDERS.include?(match[1])

          File.binwrite(File.join(partial, match[1], match[2]), entry.read)
        end
      end

      empty = KANJI_DOJO_FOLDERS.select { |f| Dir.empty?(File.join(partial, f)) }
      raise "No #{empty.join(", ")} files in #{KANJI_DOJO_URL}" if empty.any?

      FileUtils.rm_rf(dest)
      File.rename(partial, dest)
    end

    # Downloads the original Kyoto sentences, in both languages, into +dest+.
    def fetch_kyoto(dest, force:)
      paths = KYOTO_FILES.map { |name| File.join(dest, name) }
      is_complete = paths.all? { |path| File.exist?(path) }
      return log("skip   #{rel(dest)} (exists)") if is_complete && !force

      log("fetch  #{KYOTO_URL}")
      FileUtils.mkdir_p(dest)
      archive = StringIO.new(http_get(KYOTO_URL))
      Gem::Package::TarReader.new(Zlib::GzipReader.new(archive)) do |tar|
        tar.each do |entry|
          folder, name = File.split(entry.full_name)
          next unless folder.end_with?("/orig") && KYOTO_FILES.include?(name)

          File.binwrite(File.join(dest, name), entry.read)
        end
      end

      missing = paths.reject { |path| File.exist?(path) }
      raise "No #{missing.join(", ")} in #{KYOTO_URL}" if missing.any?
    end

    def http_get(url, redirects: 5)
      uri = URI(url)
      response = Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == "https", read_timeout: 300) do |http|
        request = Net::HTTP::Get.new(uri)
        request["User-Agent"] = "kanjiman-data-script"
        http.request(request)
      end

      case response
      when Net::HTTPSuccess then response.body
      when Net::HTTPRedirection
        raise "Too many redirects for #{url}" if redirects.zero?

        http_get(URI.join(url, response["location"]).to_s, redirects: redirects - 1)
      else
        raise "GET #{url} failed: #{response.code} #{response.message}"
      end
    end

    def rel(path) = path.delete_prefix("#{REPO_ROOT}/")

    def log(msg) = warn(msg)
  end

  # ---------------------------------------------------------------------------
  # Build
  # ---------------------------------------------------------------------------
  class Build
    def initialize(common_only: false, pretty: false, output: File.join(DIST_DIR, "kanjiman.json.zst"),
                   ranker: KanjiFrequencyList::DEFAULT_PATH)
      @common_only = common_only
      @pretty = pretty
      @output = output
      @ranker = ranker
      @sources = {}
      @reviewed = ReviewedExamples.new
      @example_readings = ExampleReadings.new
    end

    def run
      FileUtils.mkdir_p(File.dirname(@output))
      words = build_words
      fill_jlpt_levels(words)
      drop_rare_kana_words(words)
      drop_ignored_words(words)
      kanji = build_kanji
      link_words_to_kanji(kanji, words)
      log("parse  wordnet")
      wordnet = WordNet.new(download_path("english-wordnet.xml.gz"))
      order_meanings(kanji, words, wordnet)
      # Runs after the ordering steps, so only listed levels influence them.
      school = ninjal_index(NINJAL_SCHOOL_FILE)
      estimate_jlpt_levels(words, school)
      # Runs after the estimate, so the other words keep their levels.
      raise_basic_words(words)
      add_word_grades(words, school)
      add_examples(words, wordnet)
      add_phonetic_families(kanji)

      mark_grammar(words)

      exported_kanji = kanji
        .sort_by { |literal, entry| [*kanji_sort_key(entry), literal] }
        .to_h { |literal, entry| [literal, export_kanji(entry, words)] }
      add_meaning_ids(words)
      check_ids(kanji, words)
      exported_words = export_words(words)
      exported_grammar = export_grammar(words)
      exported_examples = export_examples(words)

      content = {
        kanji: exported_kanji,
        grammar: exported_grammar,
        words: exported_words,
        examples: exported_examples
      }
      meta = {
        version: next_version,
        compatibleApps: COMPATIBLE_APPS,
        generated_at: Time.now.utc.iso8601,
        languages: [LANGUAGE],
        sources: @sources,
        kanji_count: kanji.size,
        word_count: exported_words.size,
        grammar_count: exported_grammar.size,
        example_count: exported_examples.size
      }
      document = { meta: meta, **content }
      json = @pretty ? JSON.pretty_generate(document) : JSON.generate(document)
      is_compressed = @output.end_with?(".zst")
      File.binwrite(@output, is_compressed ? Zstd.compress(json, level: ZSTD_LEVEL) : json)
      megabytes = File.size(@output) / 1024 / 1024
      counts = "#{kanji.size} kanji, #{exported_words.size} words"
      log("wrote  #{@output} (#{counts}, #{megabytes} MB)")
    end

    private

    # Returns the date and a number that counts the datasets of that day, as in 20270102.1.
    def next_version
      today = Time.now.strftime("%Y%m%d")
      date, number = published_version
      "#{today}.#{date == today ? number.to_i + 1 : 1}"
    end

    # Returns the date and the number of the dataset in dist, or nil if it has none.
    def published_version
      path = File.join(DIST_DIR, "kanjiman.json.zst")
      return unless File.exist?(path)

      start = Zstd.decompress(File.binread(path))[0, 1000]
      start.match(/"version":"(\d{8})\.(\d+)"/)&.captures
    end

    # -- Kanji ----------------------------------------------------------------

    def build_kanji
      log("parse  kanjidic2")
      kanjidic = read_json("kanjidic2-en.json")
      components = read_json("kradfile.json")["kanji"]
      # Tanos-based new JLPT levels
      jlpt = deck_levels("n").merge(ADDED_KANJI_LEVELS)
      grade = deck_levels("g")
      wanikani = deck_levels("w")
      kfl = kanji_frequency_list
      ranks = custom_kanji_ranks
      variants = variant_index(kanjidic["characters"])
      log("parse  stroke data")
      characters_dir = download_path("kanji-dojo", "characters")

      kanjidic["characters"].each_with_object({}) do |char, result|
        literal = char["literal"]
        groups = char.dig("readingMeaning", "groups") || []
        readings = groups.flat_map { |g| g["readings"] }
        misc = char["misc"]
        writing = writing_data(characters_dir, literal)

        result[literal] = {
          id: literal.ord,
          on: readings.select { |r| r["type"] == "ja_on" }.map { |r| r["value"] },
          kun: readings.select { |r| r["type"] == "ja_kun" }.map { |r| r["value"] },
          nanori: char.dig("readingMeaning", "nanori") || [],
          meanings: groups.flat_map { |g| g["meanings"] }.select { |m| m["lang"] == "en" }.map { |m| m["value"] },
          stroke_count: misc["strokeCounts"].first,
          strokes: writing&.fetch("strokes"),
          radical: char["radicals"].find { |r| r["type"] == "classical" }&.fetch("value"),
          components: components[literal] || [],
          parts: writing&.fetch("radicals", nil)&.map { |r| r["radical"] }&.uniq,
          variants: variants[literal]&.sort,
          level: {
            jlpt: jlpt[literal] && "N#{jlpt[literal]}",
            grade: kanji_grade(grade[literal] || misc["grade"]),
            wanikani: wanikani[literal]
          }.compact,
          rank: {
            newspaper: misc["frequency"],
            general: kfl.dig(literal, :rank),
            **ranks.transform_values { |r| r[literal] }
          }.compact,
          kfl_avg_rank: kfl.dig(literal, :avg),
          words: []
        }
      end
    end

    # Converts a KANJIDIC grade to year bits, or nil for name kanji and ungraded kanji.
    def kanji_grade(code)
      return grade_bits(JUNIOR_HIGH_YEARS) if code == JUNIOR_HIGH_CODE

      grade_bits([code]) if ELEMENTARY_YEARS.cover?(code)
    end

    def grade_bits(years) = years.sum { |year| 1 << (year - 1) }

    # Reads KanjiVG stroke paths (109x109 viewBox) and parts, or nil for rarer kanji.
    # Looks for the exact name in the folder, since macOS would also open the file of the
    # modern form for an old one, such as 神 (U+FA19), which has other strokes.
    def writing_data(dir, literal)
      @writing_names ||= Dir.children(dir).to_set
      name = "#{literal}.json"
      JSON.parse(File.read(File.join(dir, name))) if @writing_names.include?(name)
    end

    # KANJIDIC2 lists variants as codes (jis208 "1-52-02", ucs "56fd", ...);
    # resolve them through every character's own codepoints, both directions.
    def variant_index(characters)
      by_code = {}
      characters.each do |char|
        char["codepoints"].each { |cp| by_code[[cp["type"], cp["value"]]] = char["literal"] }
      end

      index = Hash.new { |h, k| h[k] = Set.new }
      characters.each do |char|
        char["misc"]["variants"].each do |variant|
          other = variant["type"] == "ucs" ? [variant["value"].hex].pack("U") : by_code[[variant["type"], variant["value"]]]
          next if other.nil? || other == char["literal"]

          index[char["literal"]] << other
          index[other] << char["literal"]
        end
      end
      index.transform_values(&:to_a)
    end

    # letter_decks/<prefix><level>.csv => { "給" => level }
    def deck_levels(prefix)
      decks_dir = download_path("kanji-dojo", "letter_decks")
      Dir.glob(File.join(decks_dir, "#{prefix}*.csv")).each_with_object({}) do |path, map|
        level = File.basename(path, ".csv").delete_prefix(prefix)
        next unless level.match?(/\A\d+\z/)

        File.foreach(path, chomp: true) { |line| map[line.strip] ||= level.to_i unless line.strip.empty? }
      end
    end

    # rank.general and kfl_avg_rank come from the 2200 Kanji Frequency List (see KanjiFrequencyList).
    def kanji_frequency_list
      unless File.exist?(@ranker)
        log("warn   #{@ranker} not found; rank.general will be missing")
        return {}
      end

      log("parse  #{File.basename(@ranker)}")
      KanjiFrequencyList.entries(@ranker)
    end

    # input/kanji_ranks/<name>.txt: one kanji per line in rank order, or "kanji,rank".
    def custom_kanji_ranks
      Dir.glob(File.join(INPUT_DIR, "kanji_ranks", "*.{txt,csv}")).to_h do |path|
        ranks = {}
        File.readlines(path, chomp: true).reject { |l| l.strip.empty? || l.start_with?("#") }.each_with_index do |line, i|
          char, rank = line.split(",", 2).map(&:strip)
          ranks[char] = rank ? Integer(rank) : i + 1
        end
        [File.basename(path, ".*").to_sym, ranks]
      end
    end

    # -- Meaning order --------------------------------------------------------

    def order_meanings(kanji, words, wordnet)
      ranker = MeaningRanker.new(wordnet, kanji.transform_values { |e| e[:meanings] })
      overrides = meaning_overrides
      log("rank   kanji meanings")

      report = []
      kanji.each do |literal, entry|
        compounds = entry[:words].map { |id| [words[id][:spellings].first, words[id][:senses].map { |s| s[:gloss] }] }
        ordered, scores = ranker.rank(literal, entry[:meanings], compounds)
        if (preferred = overrides[literal])
          ordered = preferred + (ordered - preferred)
        end
        next if ordered == entry[:meanings]

        demoted = scores.select(&:confusing?).map { |s| "#{s.meaning} (#{s.collisions.first(3).join(" ")})" }
        report << [literal, entry[:level][:jlpt], entry[:meanings].join(", "), ordered.join(", "),
                   overrides.key?(literal) ? "override" : demoted.join("; ")]
        entry[:meanings] = ordered
      end

      path = File.join(File.dirname(@output), "meaning-changes.tsv")
      File.write(path, ([%w[kanji jlpt kanjidic_order new_order reason]] + report).map { |r| r.map(&:to_s).join("\t") }.join("\n") + "\n")
      log("wrote  #{path} (#{report.count { |r| r[2].split(", ").first != r[3].split(", ").first }} kanji got a new first meaning)")
    end

    # input/meaning_overrides.tsv: "給<TAB>grant, gift" puts those meanings first, in that order.
    def meaning_overrides
      path = File.join(INPUT_DIR, "meaning_overrides.tsv")
      return {} unless File.exist?(path)

      File.foreach(path, chomp: true).each_with_object({}) do |line, map|
        next if line.strip.empty? || line.start_with?("#")

        literal, meanings = line.split("\t", 2)
        map[literal.strip] = meanings.to_s.split(",").map(&:strip).reject(&:empty?)
      end
    end

    # -- Phonetic families ----------------------------------------------------

    # Most kanji are a meaning part (usually the radical) plus a sound part
    # shared with kanji read alike: 青 セイ -> 清 晴 請 精 静. A kanji joins the
    # family of a part when that part is a kanji, is not its classical radical,
    # and both share an on reading (ignoring voicing: ハク ~ バク).
    def add_phonetic_families(kanji)
      log("link   phonetic families")
      families = Hash.new { |h, k| h[k] = { readings: Hash.new(0), members: [] } }

      kanji.each do |literal, entry|
        radical = entry[:radical] && [0x2F00 + entry[:radical] - 1].pack("U").unicode_normalize(:nfkc)
        (entry[:parts] || []).each do |part|
          next if part == literal || part == radical || !kanji[part]

          shared = (unvoiced(entry[:on]) & unvoiced(kanji[part][:on])).first or next
          family = families[part]
          family[:readings][kanji[part][:on].find { |r| unvoiced([r]).include?(shared) }] += 1
          family[:members] << literal
        end
      end

      families.each do |part, family|
        members = [part] + family[:members].uniq.sort_by { |c| kanji_sort_key(kanji[c]) }
        next if members.size < 3 # the part plus at least two kanji sharing its sound

        members.each do |member|
          current = kanji[member][:phonetic]
          next if current && current[:family].size >= members.size

          reading = family[:readings].max_by { |_, n| n }.first # the sound most members share
          kanji[member][:phonetic] = { component: part, reading: reading, family: members }
        end
      end
    end

    def unvoiced(readings)
      readings.map { |r| r.unicode_normalize(:nfd).delete("゙゚").unicode_normalize(:nfc) }
    end

    # 2200 KFL order (人, 一, 大, ...), then KANJIDIC newspaper frequency for kanji outside that list,
    # then stroke count.
    def kanji_sort_key(entry)
      [entry[:rank][:general] || Float::INFINITY, entry[:rank][:newspaper] || Float::INFINITY,
       entry[:stroke_count] || Float::INFINITY]
    end

    # -- Words ----------------------------------------------------------------

    def build_words
      log("parse  furigana")
      furigana = furigana_index
      log("parse  jlpt vocab")
      jlpt = jlpt_vocab
      log("parse  leeds frequencies")
      leeds = leeds_ranks
      log("parse  pitch accents")
      accents = pitch_accents
      tags = word_tags
      log("parse  jmdict")
      jmdict = read_json("jmdict-examples-eng.json")

      jmdict["words"].each_with_object({}) do |word, result|
        kanji_forms = word["kanji"].reject { |k| (k["tags"] & IGNORED_FORM_TAGS).any? }
        common = word["kanji"].any? { |k| k["common"] } || word["kana"].any? { |k| k["common"] }
        next if @common_only && !common

        id = word["id"]
        kana_forms = word["kana"].reject { |k| (k["tags"] & IGNORED_FORM_TAGS).any? }
        kana_forms = word["kana"] if kana_forms.empty?
        # A word without kanji uses its kana as the spelling.
        spellings = (kanji_forms.empty? ? kana_forms : kanji_forms).map { |k| k["text"] }
        spellings = order_spellings(spellings)
        # Skips words such as ＦＡＸ, which teach no Japanese writing.
        next unless spellings.first.match?(JAPANESE_RE)

        primary = spellings.first

        result[id] = {
          id: id,
          spellings: spellings,
          kana: kana_forms.map { |k| k["text"] },
          furigana: furigana["#{primary}|#{reading_for(primary, kana_forms)}"],
          senses: word["sense"].map do |sense|
            {
              pos: sense["partOfSpeech"],
              gloss: sense["gloss"].map { |g| g["text"] },
              misc: sense["misc"],
              info: sense["info"],
              examples: (sense["examples"] || []).filter_map { |e| example(e) }
            }
          end,
          common: common,
          jlpt: jlpt[id],
          rank: spellings.filter_map { |t| leeds[t] }.min,
          # Per reading, since readings of one entry can differ (端: はし 0, はな 1).
          accent: kana_forms.to_h { |k| [k["text"], spellings.lazy.filter_map { |t| accents["#{t}|#{k["text"]}"] }.first] }.compact,
          tags: (spellings.flat_map { |t| tags[t] } + tags[id]).uniq
        }
      end
    end

    def example(example)
      sentences = example["sentences"].to_h { |s| [s["lang"], s["text"]] }
      return unless sentences["jpn"]

      {
        id: example_id(sentences["jpn"]),
        ja: sentences["jpn"],
        translation: { LANGUAGE => sentences["eng"] }
      }.compact
    end

    # Matches an index token: headword(reading)[sense]{form in the sentence}~
    INDEX_TOKEN = /
      \A (?<headword> [^(\[{~|]+ ) (?: \|\d+ )?
      (?: \( (?<reading> .+? ) \) )?
      (?: \[ (?<sense> \d+ ) \] )?
      (?: \{ (?<form> .*? ) \} )?
      (?<checked> ~ )? \z
    /x

    # Sources with a lower priority number come first.
    ExampleSentence = Struct.new(:ja, :en, :priority, keyword_init: true)
    CHECKED_PRIORITY = 0
    INDEXED_PRIORITY = 1
    WIKTIONARY_PRIORITY = 2
    MATCHED_PRIORITY = 3

    # Collects sentences for the senses, then keeps the best ones of each sense.
    def add_examples(words, wordnet)
      # Compares senses by identity, since two words can have equal senses.
      candidates = Hash.new { |found, sense| found[sense] = [] }.compare_by_identity
      matcher = SentenceMatcher.new(words, wordnet)
      @reviewed.check(words)

      log("parse  indexed sentences")
      indexed = collect_indexed_sentences(words, matcher, candidates)
      log("parse  wiktionary sentences")
      collect_wiktionary_sentences(matcher, candidates)
      log("parse  tatoeba sentences")
      collect_tatoeba_sentences(matcher, candidates, indexed)
      log("parse  kyoto sentences")
      collect_kyoto_sentences(words, matcher, candidates)

      senses = words.values.flat_map { |word| word[:senses] }
      senses.each { |sense| choose_examples(sense, candidates.fetch(sense, [])) }
      drop_ignored_examples(words)
      add_custom_examples(words)
      total = senses.sum { |sense| sense[:examples].size }
      log("link   #{total} example sentences to words")
    end

    # Drops the examples that a review found wrong for a word, but not for other words.
    # Runs after the choice, so that no unreviewed sentence takes their place.
    def drop_ignored_examples(words)
      words.each do |id, word|
        word[:senses].each do |sense|
          sense[:examples] = sense[:examples].reject do |example|
            @reviewed.ignored?(example[:id], id)
          end
        end
      end
    end

    # Puts our own sentences before the others of the same sense.
    def add_custom_examples(words)
      @reviewed.each_custom_link do |example, jmdict_id, number|
        word = words[jmdict_id]
        next unless word

        sense = word[:senses].fetch(number - 1)
        sense[:examples] = [example, *sense[:examples]].uniq.first(MAX_EXAMPLES)
      end
    end

    # Collects sentences that name their words. Returns the texts that it has read.
    def collect_indexed_sentences(words, matcher, candidates)
      texts = Set.new

      each_indexed_sentence do |ja, en, tokens|
        texts << ja
        tokens.each do |text|
          token = INDEX_TOKEN.match(text)
          next unless token

          word = find_indexed_word(words, matcher, token)
          next unless word

          sense = find_indexed_sense(word, token)
          sense = nil if sense && !matcher.fits?(word, sense, en)
          sense ||= matcher.find_sense([word], en) if token[:sense].nil?
          next unless sense

          # Skips kana forms, unless usual, since learners look for the kanji.
          has_kanji = (token[:form] || token[:headword]).match?(KANJI_RE)
          is_kana = Kanjiman.kana_word?(word) || Kanjiman.usually_kana?(sense)
          next unless has_kanji || is_kana

          priority = token[:checked] ? CHECKED_PRIORITY : INDEXED_PRIORITY
          candidates[sense] << ExampleSentence.new(ja: ja, en: en, priority: priority)
        end
      end
      texts
    end

    # Collects usage examples, which name the word, its reading and a gloss.
    def collect_wiktionary_sentences(matcher, candidates)
      each_wiktionary_example do |spelling, readings, gloss, ja, en|
        entries = matcher.entries(spelling)
        named = entries.select { |word| (word[:kana] & readings).any? }
        entries = named if readings.any?
        text = "#{gloss} #{en}"
        # A small lead is enough, since the gloss already names the sense.
        sense = matcher.find_sense(entries, text, strict: true, later_lead: 1)
        next unless sense

        sentence = ExampleSentence.new(ja: ja, en: en, priority: WIKTIONARY_PRIORITY)
        candidates[sense] << sentence
      end
    end

    # Skips quotations, since the quoted works may be under copyright.
    def each_wiktionary_example
      path = download_path(WIKTIONARY_FILE)
      Zlib::GzipReader.open(path, external_encoding: Encoding::UTF_8) do |gz|
        gz.each_line do |line|
          next unless line.include?('"translation"')

          entry = JSON.parse(line)
          readings = entry.fetch("sounds", []).filter_map { |sound| sound["other"] }
          entry["senses"].each do |sense|
            sense.fetch("examples", []).each do |example|
              ja, en = example.values_at("text", "translation")
              next if example["type"] == "quotation" || example["ref"]
              next unless en && EXAMPLE_LENGTHS.cover?(ja.length)
              # Skips verses and notes, which span several lines.
              next if [ja, en].any? { |text| text.include?("\n") }

              yield entry["word"], readings, sense.fetch("glosses", []).last, ja, en
            end
          end
        end
      end
    end

    # Collects the Tatoeba sentences that the index does not hold yet.
    def collect_tatoeba_sentences(matcher, candidates, indexed)
      pairs = enum_for(:each_tatoeba_pair).reject { |ja, _en| indexed.include?(ja) }
      matcher.each_match(pairs) do |sense, ja, en|
        sentence = ExampleSentence.new(ja: ja, en: en, priority: MATCHED_PRIORITY)
        candidates[sense] << sentence
      end
    end

    # Yields each Japanese sentence with its oldest English translation.
    def each_tatoeba_pair
      translation_ids = {}
      each_tatoeba_row("jpn-eng_links.tsv.bz2") do |japanese_id, english_id|
        oldest = [translation_ids[japanese_id], english_id.to_i].compact.min
        translation_ids[japanese_id] = oldest
      end

      wanted = translation_ids.values.to_set
      translations = {}
      each_tatoeba_row("eng_sentences.tsv.bz2") do |id, _language, text|
        translations[id.to_i] = text if wanted.include?(id.to_i)
      end

      each_tatoeba_row("jpn_sentences.tsv.bz2") do |id, _language, text|
        translation = translations[translation_ids[id]]
        yield text, translation if translation && EXAMPLE_LENGTHS.cover?(text.length)
      end
    end

    def each_tatoeba_row(name)
      content = Bzip2::FFI::Reader.read(download_path("tatoeba", name))
      content.force_encoding(Encoding::UTF_8).each_line(chomp: true) do |line|
        yield(*line.split("\t"))
      end
    end

    # Collects formal sentences for the words that no other source covers.
    def collect_kyoto_sentences(words, matcher, candidates)
      uncovered = words.values.reject do |word|
        word[:senses].any? { |s| s[:examples].any? || candidates.key?(s) }
      end
      senses = Set.new.compare_by_identity.merge(uncovered.flat_map { |w| w[:senses] })
      spellings = uncovered.flat_map { |word| word[:spellings] }
      stems = spellings
        .filter_map { |spelling| spelling[KANJI_STEM] || spelling[KATAKANA_WORD] }
        .to_set
      pairs = select_kyoto_pairs(stems)

      matcher.each_match(pairs, strict: true) do |sense, ja, en|
        next unless senses.include?(sense)

        sentence = ExampleSentence.new(ja: ja, en: en, priority: MATCHED_PRIORITY)
        candidates[sense] << sentence
      end
    end

    # Yields the Japanese text, English text and index tokens of each pair.
    def each_indexed_sentence
      path = download_path(EXAMPLES_FILE)
      Zlib::GzipReader.open(path, external_encoding: Encoding::UTF_8) do |gz|
        gz.each_line.each_slice(2) do |pair, index|
          text = pair.chomp.delete_prefix("A: ").sub(/#ID=\S*\z/, "")
          ja, en = text.split("\t")
          yield ja, en, index.chomp.delete_prefix("B: ").split
        end
      end
    end

    # Finds the word that a token names, or nil when several words fit.
    def find_indexed_word(words, matcher, token)
      reading = token[:reading]
      return words[reading.delete_prefix("#")] if reading&.start_with?("#")

      matches = matcher.entries(token[:headword])
      matches = matches.select { |word| word[:kana].include?(reading) } if reading
      common = matches.select { |word| word[:common] }
      matches = common if common.one?
      matches.first if matches.one?
    end

    # Finds the sense that a token names, or nil when the index leaves it open.
    def find_indexed_sense(word, token)
      senses = word[:senses]
      number = token[:sense].to_i
      return senses[number - 1] if number.positive?

      senses.first if senses.one?
    end

    # Picks the pairs of the best length that hold a wanted stem, up to a limit per stem.
    def select_kyoto_pairs(stems)
      paths = KYOTO_FILES.map { |name| download_path("kyoto", name) }
      japanese, english = paths.map { |path| File.foreach(path, chomp: true) }
      pairs = japanese.zip(english).select do |ja, _en|
        ja.end_with?("。") && EXAMPLE_LENGTHS.cover?(ja.length)
      end
      pairs = pairs.uniq(&:first).sort_by { |ja, _en| [length_distance(ja), ja] }

      longest = [stems.map(&:length).max || 0, MAX_STEM_LENGTH].min
      counts = Hash.new(0)
      pairs.select do |ja, _en|
        katakana = ja.scan(KATAKANA_RUN).uniq.select { |text| stems.include?(text) }
        # Counts both kinds apart, so neither uses up the limit of the other.
        wanted = [find_stems(ja, stems, longest), katakana].select do |found|
          found.any? { |stem| counts[stem] < KYOTO_SENTENCES_PER_WORD }
        end
        wanted.flatten.each { |stem| counts[stem] += 1 }
        wanted.any?
      end
    end

    # Skips matches inside a longer run of kanji, which are usually another word.
    def find_stems(sentence, stems, longest)
      is_kanji = sentence.each_char.map { |char| char.match?(KANJI_RE) }
      starts = is_kanji.each_index.select do |i|
        is_kanji[i] && (i.zero? || !is_kanji[i - 1])
      end

      starts.flat_map do |start|
        last = [start + longest, sentence.length].min - 1
        ends = (start..last).select { |i| is_kanji[i] && !is_kanji[i + 1] }
        ends.map { |i| sentence[start..i] }.select { |text| stems.include?(text) }
      end
    end

    def length_distance(sentence)
      (sentence.length - EXAMPLE_LENGTH).abs
    end

    # Ranks the sentences from JMdict first, then by source and moderate length.
    def choose_examples(sense, sentences)
      present = sense[:examples].map { |example| example[:ja] }
      fresh = sentences.uniq(&:ja).reject { |sentence| present.include?(sentence.ja) }
      ranked = fresh.sort_by do |sentence|
        [sentence.priority, length_distance(sentence.ja), sentence.ja]
      end

      added = ranked.map do |sentence|
        {
          id: example_id(sentence.ja),
          ja: sentence.ja,
          translation: { LANGUAGE => sentence.en }
        }
      end

      all = sense[:examples] + added
      share = (all.size * EXAMPLE_SHARE).ceil
      sense[:examples] = all.first([share, MAX_EXAMPLES].min)
    end

    # First kana reading that applies to the given kanji spelling.
    def reading_for(kanji_text, kana_forms)
      kana_forms.find { |k| k["appliesToKanji"].include?("*") || k["appliesToKanji"].include?(kanji_text) }&.fetch("text") ||
        kana_forms.first["text"]
    end

    # "給料|きゅうりょう" => [{t: "給", r: "きゅう"}, {t: "料", r: "りょう"}]
    def furigana_index
      read_json("JmdictFurigana.json").to_h do |entry|
        parts = entry["furigana"].map { |f| { t: f["ruby"], r: f["rt"] }.compact }
        ["#{entry["text"]}|#{entry["reading"]}", parts]
      end
    end

    # JMdict id => JLPT level (Integer). A word listed in several levels keeps the easiest.
    def jlpt_vocab
      (1..5).each_with_object({}) do |n, map|
        corrections = JLPT_ID_CORRECTIONS.fetch(n, {})
        # Only the first column (jmdict_seq) is needed and it is never quoted.
        File.foreach(download_path("jlpt-vocab", "n#{n}.csv"), chomp: true).drop(1).each do |line|
          id = line.split(",", 2).first
          id = corrections.fetch(id, id)
          map[id] = n if id&.match?(/\A\d+\z/)
        end
      end
    end

    # Puts a full kanji spelling first if the main one has digits or no Japanese
    # characters, such as 二十 before ２０ and 四月 before ４月.
    def order_spellings(spellings)
      main = spellings.first
      return spellings if main.match?(JAPANESE_RE) && !main.match?(DIGIT_RE)

      with_kanji = spellings.select { |spelling| spelling.match?(KANJI_RE) }
      full, partial = with_kanji.partition { |spelling| !spelling.match?(DIGIT_RE) }
      main.match?(JAPANESE_RE) ? full | spellings : full | partial | spellings
    end

    # Fills missing word levels by spelling and reading, keeping levels already set.
    def fill_jlpt_levels(words)
      index = Hash.new { |h, k| h[k] = [] }
      # Skips homophones, since the list may mean the word with kanji.
      clear_words = words.values - Kanjiman.find_homophones(words.values)
      clear_words.each do |word|
        word[:spellings].product(word[:kana]).each { |form| index[form] << word }
      end

      before = words.count { |_, word| word[:jlpt] }
      lists = [%w[jlpt-vocab kanji kana], %w[jlpt-decks expression reading]]
      lists.each do |dir, *columns|
        (1..5).reverse_each do |level|
          CSV.foreach(download_path(dir, "n#{level}.csv"), headers: true) do |row|
            spellings, readings = row.values_at(*columns).map { |cell| jlpt_forms(cell) }
            matches = spellings.product(readings).flat_map { |f| index.fetch(f, []) }.uniq
            # Skips homographs, since the list does not say which word it means.
            matches.first[:jlpt] ||= level if matches.one?
          end
        end
      end
      total = words.count { |_, word| word[:jlpt] }
      log("jlpt   #{total} words have a level (#{total - before} matched by spelling)")
    end

    # Raises the words that the second list has in N5 or N4, since the first list puts
    # basic ones such as だけ (only) and 階 (floor) in N1.
    def raise_basic_words(words)
      index = Hash.new { |h, k| h[k] = [] }
      words.each_value { |word| word[:kana].each { |kana| index[kana] << word } }

      BASIC_LEVELS.each do |level|
        path = download_path("jlpt-decks", "n#{level}.csv")
        CSV.foreach(path, headers: true) do |row|
          word = find_listed_word(index, row)
          word[:jlpt] = [word[:jlpt], level].max if word
        end
      end

      numbers = words.values.select do |word|
        is_number = word[:senses].first[:pos].include?("num")
        is_number && word[:spellings].first.match?(NUMBER_RE)
      end
      numbers.each { |word| word[:jlpt] = EASIEST_LEVEL }
      reviewed_levels.each { |id, level| words[id][:jlpt] = level if words.key?(id) }
    end

    # Reads the levels that were set by hand: JMdict ID => level.
    def reviewed_levels
      path = File.join(INPUT_DIR, "word_levels.csv")
      return {} unless File.exist?(path)

      CSV.read(path, headers: true).to_h { |row| [row["jmdict_id"], row["level"].to_i] }
    end

    # Finds the word of a row by its form and meaning, or nil when several words fit.
    def find_listed_word(index, row)
      forms = jlpt_forms(row["expression"])
      has_kanji = forms.any? { |form| form.match?(KANJI_RE) }
      candidates = (forms | jlpt_forms(row["reading"]))
        .flat_map { |kana| index.fetch(kana, []) }
        .uniq

      matches = candidates.select do |word|
        glosses = word[:senses].flat_map { |sense| sense[:gloss] }
        is_kana = Kanjiman.kana_word?(word) || Kanjiman.usually_kana?(word[:senses].first)
        is_written_so = has_kanji ? word[:spellings].intersect?(forms) : is_kana
        is_written_so && Kanjiman.similar_meaning?(row["meaning"], glosses)
      end
      common = matches.select { |word| word[:common] }
      matches = common if common.any?
      matches.first if matches.one?
    end

    # Drops the words without kanji that are neither common nor on a JLPT list. Keeps the
    # grammar, such as ましょう, which JMdict does not mark as common.
    def drop_rare_kana_words(words)
      words.reject! { |_id, word| rare_kana_word?(word) && !grammar?(word) }
    end

    def rare_kana_word?(word)
      Kanjiman.kana_word?(word) && !word[:common] && !word[:jlpt]
    end

    # Drops the entries that a review found to be no words, such as てる, which is only the
    # spoken ending of 食べている.
    def drop_ignored_words(words)
      path = File.join(INPUT_DIR, "ignored_words.csv")
      return unless File.exist?(path)

      CSV.foreach(path, headers: true) { |row| words.delete(row["jmdict_id"]) }
    end

    # Marks the entries that are grammar, such as なら, with their pattern and level. Runs
    # after the other steps, so that it changes nothing about the words and kanji.
    def mark_grammar(words)
      patterns = Set[]
      [*grammar_rows, *grammar_sense_rows].each do |row|
        raise "#{row["pattern"]} is listed twice" unless patterns.add?(row["pattern"])
      end

      grammar_rows.each do |row|
        word = find_grammar_entry(words, row)
        word[:pattern] = row["pattern"]
        word[:jlpt] = row["level"].to_i
      end
      split_grammar_senses(words)
    end

    # Moves the senses that are grammar out of a word, such as "to try ..." of 見る, which
    # only てみる has. Drops what is left of an entry if it has no other sense, or if it is
    # only there for its grammar, such as the "wow" of ても.
    def split_grammar_senses(words)
      moved = grammar_sense_rows.map do |row|
        word = find_grammar_entry(words, row)
        senses = row["senses"].split.map { |number| word[:senses].fetch(number.to_i - 1) }
        [row, word, senses]
      end
      moved.each do |row, word, senses|
        word[:senses] = word[:senses].reject { |sense| senses.any? { |s| s.equal?(sense) } }
        entry = create_grammar_entry(row, word, senses)
        words[entry[:id]] = entry
      end
      words.reject! do |_id, word|
        is_rare = Kanjiman.kana_word?(word) && !word[:common]
        word[:senses].empty? || (is_rare && !word[:pattern] && grammar?(word))
      end
    end

    def create_grammar_entry(row, word, senses)
      word.merge(
        id: stable_id("grammar:#{row["pattern"]}").to_s,
        spellings: row["forms"].split,
        senses: senses,
        pattern: row["pattern"],
        kana: [],
        jlpt: row["level"].to_i
      )
    end

    def find_grammar_entry(words, row)
      words[row["jmdict_id"]] ||
        raise("#{row["pattern"]} is not in the dictionary (#{row["jmdict_id"]})")
    end

    # Tells if only a part of the entry is grammar, or all of it.
    def grammar?(word)
      @grammar_ids ||= [*grammar_rows, *grammar_sense_rows].to_set { |row| row["jmdict_id"] }
      @grammar_ids.include?(word[:id])
    end

    def grammar_rows = @grammar_rows ||= read_input("grammar.csv")

    def grammar_sense_rows = @grammar_sense_rows ||= read_input("grammar_senses.csv")

    def read_input(name)
      path = File.join(INPUT_DIR, name)
      File.exist?(path) ? CSV.read(path, headers: true).map(&:to_h) : []
    end

    # Gives every remaining word a level: an estimate if common, else the hardest.
    def estimate_jlpt_levels(words, school)
      known, unknown = words.values.partition { |word| word[:jlpt] }
      learner = ninjal_index(NINJAL_LEARNER_FILE)
      kanji_levels = deck_levels("n")
      common, rare = unknown.partition { |word| word[:common] }

      # Fits kana words apart, since the other model mostly relies on the kanji.
      known_groups = known.group_by { |word| Kanjiman.kana_word?(word) }
      common.group_by { |word| Kanjiman.kana_word?(word) }.each do |is_kana, group|
        samples = known_groups.fetch(is_kana)
        estimator = LevelEstimator.new(kanji_levels, school, learner).fit(samples)
        group.each { |word| word[:jlpt] = estimator.estimate(word) }
      end
      basic = common.select { |word| basic_kanji_only?(word, kanji_levels) }
      basic.each { |word| word[:jlpt] = [word[:jlpt], HARDEST_BASIC_LEVEL].max }
      rare.each { |word| word[:jlpt] = HARDEST_LEVEL }
      log("jlpt   #{common.size} common words have an estimated level")
      log("jlpt   #{rare.size} rare words default to N1")
    end

    def basic_kanji_only?(word, kanji_levels)
      kanji = word[:spellings].first.scan(KANJI_RE) - KANJI_MARKS
      kanji.any? && kanji.all? do |character|
        level = ADDED_KANJI_LEVELS[character] || kanji_levels[character]
        level == EASIEST_LEVEL
      end
    end

    # Sets the school years in which NINJAL places each word that it lists.
    def add_word_grades(words, school)
      words.each_value do |word|
        forms = word[:spellings].product(word[:kana])
        entry = school.values_at(*forms).compact.first
        word[:grade] = grade_bits(STAGE_YEARS.fetch(entry["語彙配当"])) if entry
      end
      log("grade  #{words.count { |_, word| word[:grade] }} words have a school grade")
    end

    # Reads a NINJAL database as { [spelling, reading] => row }.
    def ninjal_index(name)
      path = download_path("ninjal", name)
      options = { headers: true, encoding: "Windows-31J:UTF-8" }
      CSV.foreach(path, **options).with_object({}) do |row, index|
        reading, spelling = row.values_at("見出し", "表記")
        forms = jlpt_forms(spelling)
        # Kana words have no spelling there, or the foreign word that they come from.
        forms << reading if spelling.to_s.match?(/\A\s*\z|\p{Latin}/)
        forms.each { |form| index[[form, reading]] ||= row }
      end
    end

    # Splits a list cell into plain forms: "伯父; 叔父さん" or "～年" => "年".
    def jlpt_forms(cell)
      without_notes = cell.to_s.gsub(/[(（][^)）]*[)）]/, "")
      without_notes
        .split(%r{[;；/・、，]})
        .map { |form| form.delete("～〜~").strip }
    end

    # "箸|はし" => [1]: where the pitch drops (0 = flat, n = after the n-th mora), possibly several.
    # A few lines give accents per part of speech ("(副)1,(形動)0"); only the numbers are kept.
    def pitch_accents
      File.foreach(download_path("kanjium-accents.txt"), chomp: true).each_with_object({}) do |line, map|
        spelling, reading, accents = line.split("\t")
        next unless accents

        reading = spelling if reading.empty? # Kana words leave the reading out.
        numbers = accents.gsub(/\([^)]*\)/, "").split(",").grep(/\A\d+\z/).map(&:to_i).uniq
        map["#{spelling}|#{reading}"] = numbers unless numbers.empty?
      end
    end

    # Lemma => rank in the Leeds internet corpus (1 = most frequent).
    def leeds_ranks
      File.foreach(download_path("internet-jp.num"), chomp: true).each_with_object({}) do |line, map|
        rank, _freq, lemma = line.split(" ")
        map[lemma] ||= rank.to_i if lemma && rank.match?(/\A\d+\z/)
      end
    end

    # input/word_tags/<tag>.txt: one JMdict id or kanji spelling per line.
    def word_tags
      tags = Hash.new { |h, k| h[k] = [] }
      Dir.glob(File.join(INPUT_DIR, "word_tags", "*.{txt,csv}")).sort.each do |path|
        tag = File.basename(path, ".*")
        File.foreach(path, chomp: true) do |line|
          key = line.split(",", 2).first.to_s.strip
          tags[key] << tag unless key.empty? || key.start_with?("#")
        end
      end
      tags
    end

    # -- Linking --------------------------------------------------------------

    def link_words_to_kanji(kanji, words)
      log("link   words to kanji")
      words.each do |id, word|
        word[:spellings].join.scan(KANJI_RE).uniq.each { |c| kanji[c]&.fetch(:words)&.push(id) }
      end

      kanji.each_value { |entry| entry[:words].sort_by! { |id| word_sort_key(words[id]) } }
    end

    # Most useful words first: common, then easier JLPT level, then corpus frequency, then
    # shorter. The ID settles ties, so that every computer writes the same order.
    def word_sort_key(word)
      [
        word[:common] ? 0 : 1,
        -(word[:jlpt] || 0),
        word[:rank] || Float::INFINITY,
        word[:spellings].first.length,
        word[:id].to_i
      ]
    end

    # -- Export ---------------------------------------------------------------

    def export_kanji(entry, words)
      entry.merge(
        meanings: { LANGUAGE => entry[:meanings] },
        # Words are keyed by spelling; homographs (生物 せいぶつ / なまもの) share one key.
        words: entry[:words]
          .map { |id| words[id] }
          .reject { |word| word[:pattern] }
          .map { |word| word[:spellings].first }
          .uniq
      ).compact
    end

    # Lists each sentence once, since several words can use the same one.
    def export_examples(words)
      senses = words.values.flat_map { |word| word[:senses] }
      examples = senses.flat_map { |sense| sense[:examples] }.uniq { |example| example[:id] }
      warn_about_readings(examples)
      examples.sort_by { |example| example[:id] }.to_h do |example|
        [example[:id], example.except(:id).merge(ja: @example_readings.split(example[:ja]))]
      end
    end

    # Names the sentences that still need a line in example_readings.txt.
    def warn_about_readings(examples)
      missing = examples.map { |example| example[:ja] }.select do |sentence|
        @example_readings.missing?(sentence)
      end
      return if missing.empty?

      log("warn   #{missing.size} examples have no readings in input/example_readings.txt:")
      missing.first(20).each { |sentence| log("       #{sentence}") }
    end

    # Groups the dictionary entries by main spelling, since each one is a reading of it.
    def export_words(words)
      first_ids = first_reading_ids
      vocabulary = words.values.reject { |word| word[:pattern] }
      sorted = vocabulary.sort_by { |word| word_sort_key(word) }
      exported = sorted.each_with_object({}) do |word, result|
        level = {
          jlpt: "N#{word[:jlpt]}",
          grade: word[:grade]
        }.compact

        spelling, *other_spellings = word[:spellings]
        kana, script_variants = split_kana(word)
        result[spelling] ||= { id: stable_id(spelling), readings: [] }
        result[spelling][:readings] << {
          jmdict_id: word[:id],
          spellings: (other_spellings + script_variants).uniq - [spelling],
          kana: kana,
          furigana: export_furigana(word, kana),
          meanings: export_meanings(word),
          common: word[:common],
          level: level,
          rank: word[:rank],
          tags: word[:tags].empty? ? nil : word[:tags]
        }.compact
      end
      exported.each_value do |word|
        first, others = word[:readings].partition { |r| first_ids.include?(r[:jmdict_id]) }
        word[:readings] = first + others
      end
      check_sounds(exported)
      exported
    end

    def export_meanings(word)
      word[:senses].map do |sense|
        example_ids = sense[:examples].map { |example| example[:id] }
        {
          id: sense[:id],
          pos: sense[:pos],
          gloss: { LANGUAGE => sense[:gloss] },
          misc: sense[:misc].empty? ? nil : sense[:misc],
          info: sense[:info].empty? ? nil : sense[:info],
          examples: example_ids.empty? ? nil : example_ids
        }.compact
      end
    end

    # Lists the grammar apart from the words, by its pattern, with the most useful first.
    def export_grammar(words)
      grammar = words.values.select { |word| word[:pattern] }
      grammar.sort_by { |word| word_sort_key(word) }.to_h do |word|
        entry = {
          id: word[:id].to_i,
          forms: (word[:spellings] + word[:kana]).uniq,
          meanings: export_meanings(word),
          level: { jlpt: "N#{word[:jlpt]}" }
        }
        [word[:pattern], entry]
      end
    end

    # Splits the kana of a word into its sounds and the same sounds in the other script.
    # クルマ is a way to write 車, next to くるま, but no other way to read it.
    def split_kana(word)
      groups = word[:kana].group_by { |text| Kanjiman.to_hiragana(text) }.values
      main_texts = groups.map { |texts| choose_script(word, texts) }
      kana = main_texts.zip(groups).map do |text, texts|
        accent = word[:accent].values_at(text, *texts).compact.first
        { text: text, accent: accent }.compact
      end
      [kana, word[:kana] - main_texts]
    end

    # Prefers hiragana, as in めがね for 眼鏡, unless the word itself has katakana: バラ色.
    def choose_script(word, texts)
      return texts.first unless Kanjiman.without_katakana?(word[:spellings].first)

      texts.find { |text| Kanjiman.without_katakana?(text) } || texts.first
    end

    # Writes the furigana in hiragana if the word is read so, as in たばこ for 煙草.
    def export_furigana(word, kana)
      text = word[:furigana]&.map { |part| part[:r] || part[:t] }&.join
      is_same_script = text.nil? || kana.any? { |reading| reading[:text] == text }
      hiragana = Kanjiman.to_hiragana(text.to_s)
      return word[:furigana] if is_same_script || kana.none? { |r| r[:text] == hiragana }

      word[:furigana].map do |part|
        part.to_h { |key, value| [key, key == :r ? Kanjiman.to_hiragana(value) : value] }
      end
    end

    # Stops the build when a reading lists the same sound twice, in whatever script.
    def check_sounds(exported_words)
      exported_words.each do |spelling, word|
        word[:readings].each do |reading|
          sounds = reading[:kana].map { |kana| Kanjiman.to_hiragana(kana[:text]) }
          next if sounds.uniq.size == sounds.size

          raise "#{spelling} lists a sound twice: #{sounds.join(", ")}"
        end
      end
    end

    # Reads which reading of a word comes first, where the order by use is not helpful.
    def first_reading_ids
      path = File.join(INPUT_DIR, "first_readings.csv")
      return Set[] unless File.exist?(path)

      CSV.read(path, headers: true).to_set { |row| row["jmdict_id"] }
    end

    # -- IDs ------------------------------------------------------------------

    def stable_id(text) = Kanjiman.stable_id(text)

    def example_id(sentence) = Kanjiman.example_id(sentence)

    # Numbers a repeated first gloss in dictionary order, such as the two 種 "species".
    def add_meaning_ids(words)
      seen = Hash.new(0)
      words.each_value do |word|
        word[:senses].each do |sense|
          key = [word[:spellings].first, word[:kana].first, sense[:gloss].first].join("|")
          seen[key] += 1
          key += "|#{seen[key]}" if seen[key] > 1
          sense[:id] = stable_id(key)
        end
      end
    end

    # Stops the build when two kanji, words, meanings or sentences share an ID.
    def check_ids(kanji, words)
      owners = {}
      kanji.each_key { |literal| claim_id(owners, literal.ord, "kanji #{literal}") }

      words.each_value do |word|
        spelling = word[:spellings].first
        claim_id(owners, stable_id(spelling), "word #{spelling}")

        word[:senses].each.with_index(1) do |sense, number|
          claim_id(owners, sense[:id], "meaning #{number} of JMdict entry #{word[:id]}")
          sense[:examples].each do |example|
            claim_id(owners, example[:id], "example #{example[:ja]}")
          end
        end
      end
      log("check  #{owners.size} IDs are unique")
    end

    def claim_id(owners, id, owner)
      current = owners[id] ||= owner
      raise "#{current} and #{owner} share the ID #{id}" if current != owner
    end

    # -- Helpers --------------------------------------------------------------

    def read_json(name)
      data = JSON.parse(File.read(download_path(name), encoding: "bom|utf-8"))
      @sources[name] = data.slice("version", "dictDate").compact if data.is_a?(Hash)
      data
    end

    def download_path(*parts)
      path = File.join(DOWNLOAD_DIR, *parts)
      raise "Missing #{path}; run `ruby data/kanjiman.rb download` first" unless File.exist?(path)

      path
    end

    def log(msg) = warn(msg)
  end

  # ---------------------------------------------------------------------------
  # CLI
  # ---------------------------------------------------------------------------
  class CLI < Thor
    def self.exit_on_failure? = true

    package_name "kanjiman"
    default_command :all

    FORCE_OPTION = [:force, { type: :boolean, default: false, desc: "Re-download files that already exist" }].freeze
    BUILD_OPTIONS = [
      [:common_only, { type: :boolean, default: false, desc: "Only keep JMdict words marked as common" }],
      [:pretty, { type: :boolean, default: false, desc: "Pretty-print the output JSON" }],
      [:output, { type: :string, aliases: "-o", banner: "PATH",
                  desc: "Output JSON file (default: data/dist/kanjiman.json.zst)" }],
      [:ranker, { type: :string, banner: "PATH",
                  desc: "Kanji ranker spreadsheet, source of rank.general (default: data/input/2200KFL1.3.xlsx)" }]
    ].freeze

    desc "download", "Fetch upstream sources into parser_data/kanjiman/"
    method_option(*FORCE_OPTION)
    def download
      Download.run(force: options[:force])
    end

    desc "build", "Parse sources and write the JSON dataset"
    BUILD_OPTIONS.each { |name, opts| method_option(name, **opts) }
    def build
      Build.new(**build_options).run
    end

    desc "all", "download, then build (default command)"
    method_option(*FORCE_OPTION)
    BUILD_OPTIONS.each { |name, opts| method_option(name, **opts) }
    def all
      build_options # validate before spending a minute downloading
      download
      build
    end

    private

    def build_options
      if options[:ranker] && !File.exist?(options[:ranker])
        raise Thor::Error, "--ranker file not found: #{options[:ranker]}"
      end

      {
        common_only: options[:common_only],
        pretty: options[:pretty],
        output: options[:output] ? File.expand_path(options[:output]) : File.join(DIST_DIR, "kanjiman.json.zst"),
        ranker: options[:ranker] ? File.expand_path(options[:ranker]) : KanjiFrequencyList::DEFAULT_PATH
      }
    end
  end
end

Kanjiman::CLI.start(ARGV) if $PROGRAM_NAME == __FILE__
