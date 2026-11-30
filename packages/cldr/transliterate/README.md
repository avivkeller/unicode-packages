# cldr-transliterate

Romanizes text in other scripts with the transforms of the
[Unicode CLDR](https://cldr.unicode.org/), giving the same results as ICU's
`Any-Latin` transliterator: Cyrillic, Greek, Chinese, Japanese, Korean,
Arabic, Hebrew, Thai, Georgian, Armenian, Ethiopic, Indic scripts and more,
and converts the romanizations back with the inverses CLDR defines. The CLDR
transform rules
([UTS #35, Transforms](https://www.unicode.org/reports/tr35/tr35-general.html#Transforms))
are compiled when the package is built, so it does not parse rules at run
time.

## Installation

```sh
npm install cldr-transliterate
```

## Usage

```js
import { toLatin, transliterate } from "cldr-transliterate";

toLatin("Привет"); // "Privet"
toLatin("Ελληνικά"); // "Ellēniká"
toLatin("こんにちは"); // "kon'nichiha"
toLatin("안녕하세요"); // "annyeonghaseyo"
toLatin("你好"); // "nǐ hǎo"
toLatin("नमस्ते"); // "namastē"
toLatin("Moscow is Москва, Tokyo is 東京"); // "Moscow is Moskva, Tokyo is dōng jīng"

// Without accents, with CLDR's Latin-ASCII transform
toLatin("Ελληνικά", { ascii: true }); // "Ellenika"
toLatin("你好", { ascii: true }); // "ni hao"

transliterate("Привет", "Cyrillic-Latin"); // "Privet"
transliterate("Crème brûlée", "Latin-ASCII"); // "Creme brulee"

// Back from the romanizations
transliterate("Privet", "Latin-Cyrillic"); // "Привет"
transliterate("şá̌lwòm", "Latin-Hebrew"); // "שָׁלוֹם"
```

Each transform is also a function of its own. Bundlers leave out the
transforms an application does not import, which matters for Chinese,
whose data is most of the package:

```js
import { cyrillicToLatin, hanToLatin, latinToAscii } from "cldr-transliterate";

cyrillicToLatin("Москва"); // "Moskva"
hanToLatin("北京"); // "běi jīng"
latinToAscii(hanToLatin("北京")); // "bei jing"
```

The default export is `transliterate`, with every export as a property:
`import transliterate from "cldr-transliterate"`.

## API

### `toLatin(text, options?)`

Transliterates each run of text in one script with that script's transform,
as ICU's `Any-Latin` does. Spaces and punctuation belong to the runs on both
sides of them. Latin text, and scripts without a transform (such as Sinhala,
Tibetan and, as in ICU, Canadian Aboriginal syllabics), are left as they
are. With `{ ascii: true }`, the result then goes through `Latin-ASCII`.

### `transliterate(text, id)`

Transliterates text with one transform, by its ID from `getTransformIds()`
or a CLDR alias (such as `"Cyrl-Latn"` or `"und-Latn-t-und-cyrl"`). Case does
not matter. Throws a `RangeError` for other IDs.

### `getTransformIds()`

Returns the IDs of the transforms: `"Any-Latin"`, `"Latin-ASCII"`, the
transforms of `Any-Latin`, `"Hant-Latn"`, and the inverses CLDR defines for
them.

| ID                 | Function            | Example                     |
| ------------------ | ------------------- | --------------------------- |
| `Arabic-Latin`     | `arabicToLatin`     | مرحبا → mrḥbạ               |
| `Armenian-Latin`   | `armenianToLatin`   | Բարեւ → Barew               |
| `Bengali-Latin`    | `bengaliToLatin`    | বাংলা → bānlā               |
| `Bopomofo-Latin`   | `bopomofoToLatin`   | ㄋㄧˇ ㄏㄠˇ → ni3 hao3      |
| `Cyrillic-Latin`   | `cyrillicToLatin`   | Привет → Privet             |
| `Devanagari-Latin` | `devanagariToLatin` | नमस्ते → namastē            |
| `Ethiopic-Latin`   | `ethiopicToLatin`   | ሰላም → salām                 |
| `Georgian-Latin`   | `georgianToLatin`   | გამარჯობა → gamarjoba       |
| `Greek-Latin`      | `greekToLatin`      | Ελληνικά → Ellēniká         |
| `Gujarati-Latin`   | `gujaratiToLatin`   | ગુજરાતી → gujarātī          |
| `Gurmukhi-Latin`   | `gurmukhiToLatin`   | ਪੰਜਾਬੀ → pajābī             |
| `Han-Latin`        | `hanToLatin`        | 你好 → nǐ hǎo               |
| `Hangul-Latin`     | `hangulToLatin`     | 안녕하세요 → annyeonghaseyo |
| `Hant-Latn`        | `hantToLatin`       | 沈 → chén (Han-Latin: shěn) |
| `Hebrew-Latin`     | `hebrewToLatin`     | שלום → şlwm                 |
| `Hiragana-Latin`   | `hiraganaToLatin`   | こんにちは → kon'nichiha    |
| `Kannada-Latin`    | `kannadaToLatin`    | ಕನ್ನಡ → kannaḍa             |
| `Katakana-Latin`   | `katakanaToLatin`   | カタカナ → katakana         |
| `Latin-ASCII`      | `latinToAscii`      | Ærøskøbing → AEroskobing    |
| `Malayalam-Latin`  | `malayalamToLatin`  | മലയാളം → malayāḷaṁ          |
| `Myanmar-Latin`    | `myanmarToLatin`    | မြန်မာ → myanmar            |
| `Oriya-Latin`      | `oriyaToLatin`      | ଓଡ଼ିଆ → ōṛi'ā               |
| `Syriac-Latin`     | `syriacToLatin`     | ܫܠܡܐ → shlmʾ                |
| `Tamil-Latin`      | `tamilToLatin`      | தமிழ் → tamiḻ               |
| `Telugu-Latin`     | `teluguToLatin`     | తెలుగు → telugu             |
| `Thaana-Latin`     | `thaanaToLatin`     | ދިވެހި → divehi             |
| `Thai-Latin`       | `thaiToLatin`       | สวัสดีครับ → s̄wạs̄dī khrạb   |

`Han-Latin` gives the usual Mandarin readings, and `Hant-Latn` those usual
in Traditional Chinese. `Bopomofo-Latin` gives pinyin with tone numbers, as
in ICU.

The inverses read those romanizations rather than other spellings:
`latinToHebrew("şá̌lwòm")` is `"שָׁלוֹם"`, but `latinToHebrew("shalom")` is
`"סהַלֳם"`. `Han-Latin`, `Hant-Latn`, `Myanmar-Latin` and `Latin-ASCII` have
none.

| ID                 | Function            | Example                     |
| ------------------ | ------------------- | --------------------------- |
| `Latin-Arabic`     | `latinToArabic`     | mrḥbạ → مرحبا               |
| `Latin-Armenian`   | `latinToArmenian`   | Barew → Բարեւ               |
| `Latin-Bengali`    | `latinToBengali`    | bānlā → বাংলা               |
| `Latin-Bopomofo`   | `latinToBopomofo`   | ni3 hao3 → ㄋㄧˇ ㄏㄠˇ      |
| `Latin-Cyrillic`   | `latinToCyrillic`   | Privet → Привет             |
| `Latin-Devanagari` | `latinToDevanagari` | namastē → नमस्ते            |
| `Latin-Ethiopic`   | `latinToEthiopic`   | saw → ሰው                    |
| `Latin-Georgian`   | `latinToGeorgian`   | gamarjoba → გამარჯობა       |
| `Latin-Greek`      | `latinToGreek`      | lógos → λόγος               |
| `Latin-Gujarati`   | `latinToGujarati`   | gujarātī → ગુજરાતી          |
| `Latin-Gurmukhi`   | `latinToGurmukhi`   | guramukhī → ਗੁਰਮੁਖੀ         |
| `Latin-Hangul`     | `latinToHangul`     | annyeonghaseyo → 안녕하세요 |
| `Latin-Hebrew`     | `latinToHebrew`     | şá̌lwòm → שָׁלוֹם            |
| `Latin-Hiragana`   | `latinToHiragana`   | kon'nichiha → こんにちは    |
| `Latin-Kannada`    | `latinToKannada`    | kannaḍa → ಕನ್ನಡ             |
| `Latin-Katakana`   | `latinToKatakana`   | katakana → カタカナ         |
| `Latin-Malayalam`  | `latinToMalayalam`  | malayāḷaṁ → മലയാളം          |
| `Latin-Oriya`      | `latinToOriya`      | ōṛi'ā → ଓଡ଼ିଆ               |
| `Latin-Syriac`     | `latinToSyriac`     | shlmʾ → ܫܠܡܐ                |
| `Latin-Tamil`      | `latinToTamil`      | tamiḻ → தமிழ்               |
| `Latin-Telugu`     | `latinToTelugu`     | telugu → తెలుగు             |
| `Latin-Thaana`     | `latinToThaana`     | divehi → ދިވެހި             |
| `Latin-Thai`       | `latinToThai`       | s̄wạs̄dī khrạb → สวัสดีครับ   |

`Latin-Greek` adds smooth breathing to a word's first vowel, so `Ellēniká`
becomes `Ἐλληνικά`. CLDR's filter for `Latin-Ethiopic` only lets ASCII
through, so it leaves the other letters of `Ethiopic-Latin`: `salām` becomes
`ሰልāም`.

### `VERSION`

The CLDR version of the data, such as `"49.0.0"`.

## Conformance

The rules are compiled as UTS #35 specifies, with the transforms it defines
by the Unicode Standard: the normalization forms of UAX #15, and `Any-Lower`
from the case mappings of the Unicode Character Database. Where UTS #35 is
silent, as for filters on `::` transforms and for `Any-Latin`, the package
does as ICU does.

The package passes all of CLDR's transform test data for these transforms
(15,151 cases) and the inverse tests of CLDR's own test suite. The transforms
to Latin give the results of ICU 79 (CLDR 49) for every assigned character on
its own and for tens of thousands of random and real texts. They differ from
ICU in two cases:

- Thai word boundaries come from the JavaScript engine's `Intl.Segmenter`,
  so words may be separated differently than by ICU's own version.
- Rules that copy text matched before the cursor, such as those for the
  Japanese iteration marks ゝ and ヽ, copy half of a UTF-16 surrogate pair in
  ICU when a character outside the Basic Multilingual Plane is at the start
  of that text or before it. This package copies whole characters.

## License

MIT. Includes data from the Unicode CLDR and the Unicode Character Database, © Unicode, Inc., under the [Unicode License v3](https://www.unicode.org/license.txt).
