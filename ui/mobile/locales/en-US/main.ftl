loading-progress = Preparing the dictionary
choose-level-title = Choose a level
choose-level-jlpt = JLPT
choose-level-school = School year
choose-level-kanji-count = { NUMBER($count) } kanji
level-details-words = Words
level-details-kanji = Kanji
explore-title = Explore
explore-jlpt = JLPT { $level }
explore-school = school { $year }
explore-special-readings = Special readings
explore-show-more = Show more
# Uses numbers as keys, since the phone has no plural rules for "one" and "other".
word-reading-count =
    { $count ->
        [1] { NUMBER($count) } reading
       *[2] { NUMBER($count) } readings
    }
word-usually-kana = Usually written in kana
word-open-examples = Examples of { $gloss }
examples-title = Examples
pager-position = { NUMBER($position) } / { NUMBER($total) }
pager-previous = Previous
pager-next = Next
back = Back
tab-levels = Levels
err-startup = The dictionary could not be opened. Free some storage, then start the app again.
