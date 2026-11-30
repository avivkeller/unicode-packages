import { testData } from "@internal/build/sources/cldr";
import assert from "node:assert/strict";
import test from "node:test";
import * as api from "../dist/index.mjs";
import icu from "./icu.mjs";

const {
  VERSION,
  cyrillicToLatin,
  getTransformIds,
  hangulToLatin,
  hanToLatin,
  katakanaToLatin,
  latinToAscii,
  latinToCyrillic,
  latinToHangul,
  thaiToLatin,
  toLatin,
  transliterate,
} = api;

const isSupported = (id) => {
  try {
    transliterate("", id);
    return true;
  } catch {
    return false;
  }
};

// The files are named by the BCP 47 IDs of the transforms
test("CLDR transform test data", async (t) => {
  const files = [...(await testData("transforms", VERSION))].filter(([file]) =>
    isSupported(file.slice(0, -".txt".length)),
  );
  assert.ok(files.length > 0);
  for (const [file, text] of files) {
    const id = file.slice(0, -".txt".length);
    await t.test(id, () => {
      const failures = [];
      for (const line of text.split("\n").map((line) => line.trim())) {
        if (line === "" || line.startsWith("#")) continue;
        const [source, expected] = line.split("\t");
        const actual = transliterate(source, id);
        if (actual !== expected) failures.push({ source, expected, actual });
      }
      assert.deepEqual(failures, []);
    });
  }
});

// The inverse checks of CLDR's TestTransforms.java
test("CLDR inverse tests", async (t) => {
  await t.test("Cyrillic round trip", () => {
    const skipped = /[ӧӦӱӰӯӮ\p{M}]/u;
    const source = [];
    for (let codePoint = 0; codePoint <= 0x10ffff; codePoint++) {
      if (codePoint >= 0xd800 && codePoint <= 0xdfff) continue;
      const char = String.fromCodePoint(codePoint);
      if (!skipped.test(char) && cyrillicToLatin(char) !== char) {
        source.push(char);
      }
    }
    const failures = [];
    for (const first of source) {
      for (const second of ["", ...source]) {
        const text = first + second;
        if (latinToCyrillic(cyrillicToLatin(text)) !== text)
          failures.push(text);
      }
    }
    assert.ok(source.length > 0);
    assert.deepEqual(failures, []);
  });

  await t.test("Cyrillic-Latin", () => {
    const cases = [
      ["х", "h"],
      ["Ха", "Ha"],
      ["Х", "H"],
      ["к", "k"],
      ["К", "K"],
      ["һ", "ḫ"],
      ["Һ", "Ḫ"],
    ];
    for (const [cyrillic, latin] of cases) {
      assert.equal(cyrillicToLatin(cyrillic), latin);
      assert.equal(latinToCyrillic(latin), cyrillic);
    }
  });

  await t.test("Katakana-Latin and Hangul-Latin", () => {
    assert.equal(katakanaToLatin("ハ ハｰ ハﾞ ハﾟ"), "ha hā ba pa");
    for (const [hangul, latin] of [
      ["갗", "gach"],
      ["느", "neu"],
    ]) {
      assert.equal(hangulToLatin(hangul), latin);
      assert.equal(latinToHangul(latin), hangul);
    }
  });
});

test("same output as ICU", async (t) => {
  for (const [id, source, expected] of icu) {
    await t.test(`${id}: ${source}`, () => {
      const result =
        id === "Any-Latin+ASCII"
          ? toLatin(source, { ascii: true })
          : transliterate(source, id);
      assert.equal(result, expected);
    });
  }
});

test("Latin to other scripts", async (t) => {
  const cases = [
    ["Latin-Arabic", "mrḥbạ", "مرحبا"],
    ["Latin-Armenian", "Barew", "Բարեւ"],
    ["Latin-Bengali", "bānlā", "বাংলা"],
    ["Latin-Bopomofo", "ni3 hao3", "ㄋㄧˇ ㄏㄠˇ"],
    ["Latin-Cyrillic", "Privet", "Привет"],
    ["Latin-Devanagari", "namastē", "नमस्ते"],
    // CLDR's rules only read ASCII in this direction
    ["Latin-Ethiopic", "saw", "ሰው"],
    ["Latin-Georgian", "gamarjoba", "გამარჯობა"],
    ["Latin-Greek", "lógos", "λόγος"],
    // CLDR's rules add smooth breathing to an initial vowel
    ["Latin-Greek", "Ellēniká", "Ἐλληνικά"],
    ["Latin-Gujarati", "gujarātī", "ગુજરાતી"],
    ["Latin-Gurmukhi", "guramukhī", "ਗੁਰਮੁਖੀ"],
    ["Latin-Hangul", "annyeonghaseyo", "안녕하세요"],
    ["Latin-Hebrew", "şá̌lwòm", "שָׁלוֹם"],
    ["Latin-Hiragana", "kon'nichiha", "こんにちは"],
    ["Latin-Kannada", "kannaḍa", "ಕನ್ನಡ"],
    ["Latin-Katakana", "katakana", "カタカナ"],
    ["Latin-Malayalam", "malayāḷaṁ", "മലയാളം"],
    ["Latin-Oriya", "ōṛi'ā", "ଓଡ଼ିଆ"],
    ["Latin-Syriac", "shlmʾ", "ܫܠܡܐ"],
    ["Latin-Tamil", "tamiḻ", "தமிழ்"],
    ["Latin-Telugu", "telugu", "తెలుగు"],
    ["Latin-Thaana", "divehi", "ދިވެހި"],
    ["Latin-Thai", "s̄wạs̄dī khrạb", "สวัสดีครับ"],
  ];
  for (const [id, source, expected] of cases) {
    await t.test(`${id}: ${source}`, () => {
      assert.equal(transliterate(source, id), expected);
    });
  }

  await t.test("lowercases with Any-Lower", () => {
    for (const id of ["Latin-Devanagari", "Latin-Hangul", "Latin-Katakana"]) {
      const result = transliterate("ANNYEONG", id);
      assert.equal(result, transliterate("annyeong", id), id);
      assert.doesNotMatch(result, /[A-Z]/, id);
    }
  });
});

test("toLatin", async (t) => {
  const cases = [
    ["Привет", "Privet"],
    ["Ελληνικά", "Ellēniká"],
    ["こんにちは", "kon'nichiha"],
    ["안녕하세요", "annyeonghaseyo"],
    ["你好", "nǐ hǎo"],
    ["Привет, 你好 мир!", "Privet, nǐ hǎo mir!"],
    ["Latin stays", "Latin stays"],
    ["", ""],
  ];
  for (const [input, expected] of cases) {
    await t.test(input, () => assert.equal(toLatin(input), expected));
  }

  await t.test("leaves scripts without a transform", () => {
    assert.equal(toLatin("ᐊᐃ සිංහල བོད"), "ᐊᐃ සිංහල བོད");
  });

  await t.test("ascii", () => {
    assert.equal(toLatin("Ελληνικά", { ascii: true }), "Ellenika");
    assert.equal(toLatin("你好", { ascii: true }), "ni hao");
  });

  await t.test("is transliterate(text, 'Any-Latin')", () => {
    const text = "Москва 東京 Αθήνα";
    assert.equal(transliterate(text, "Any-Latin"), toLatin(text));
  });

  await t.test("keeps lone surrogates", () => {
    assert.equal(toLatin("\ud800б"), "\ud800b");
  });

  await t.test("handles long text", () => {
    const text =
      "Съешь же ещё этих мягких французских булок. 我能吞下玻璃. ".repeat(2000);
    const start = performance.now();
    const result = toLatin(text);
    assert.ok(performance.now() - start < 2000);
    assert.ok(result.startsWith("Sʺešʹ že eŝë"));
  });

  await t.test("rejects non-strings", () => {
    assert.throws(() => toLatin(null), TypeError);
  });
});

test("transliterate", async (t) => {
  await t.test("accepts aliases, in any case", () => {
    for (const id of [
      "Cyrillic-Latin",
      "cyrillic-latin",
      "Cyrl-Latn",
      "und-Latn-t-und-cyrl",
    ]) {
      assert.equal(transliterate("Привет", id), "Privet");
    }
    assert.equal(
      transliterate("著", "Hani-Latn"),
      transliterate("著", "Han-Latin"),
    );
    assert.equal(transliterate("Privet", "und-Cyrl-t-und-latn"), "Привет");
  });

  await t.test("rejects unknown transforms", () => {
    assert.throws(() => transliterate("a", "Latin-Klingon"), RangeError);
    assert.throws(() => transliterate("a", 1), TypeError);
    assert.throws(() => transliterate(1, "Cyrillic-Latin"), TypeError);
  });
});

test("one function per transform", () => {
  assert.equal(cyrillicToLatin("Привет"), "Privet");
  assert.equal(hanToLatin("你好"), "nǐ hǎo");
  assert.equal(latinToAscii("Ærøskøbing"), "AEroskobing");
  assert.equal(thaiToLatin("สวัสดีครับ"), "s̄wạs̄dī khrạb");
  assert.throws(() => hanToLatin(undefined), TypeError);

  const name = (script) =>
    ({ Latn: "Latin", ASCII: "Ascii" })[script] ?? script;
  const text = "Привет Αθήνα 你好 カナ ㄋㄧˇ Privet";
  for (const id of getTransformIds()) {
    if (id === "Any-Latin") continue;
    const [source, target] = id.split("-").map(name);
    const fn = api[`${source[0].toLowerCase()}${source.slice(1)}To${target}`];
    assert.equal(typeof fn, "function", id);
    assert.equal(fn(text), transliterate(text, id), id);
  }
});

test("getTransformIds", () => {
  const ids = getTransformIds();
  assert.deepEqual(ids, [...new Set(ids)].sort());
  for (const id of [
    "Any-Latin",
    "Latin-ASCII",
    "Latin-Cyrillic",
    "Han-Latin",
  ]) {
    assert.ok(ids.includes(id), id);
  }
  for (const id of ids) {
    assert.equal(typeof transliterate("abc", id), "string", id);
  }
});

test("default export", async () => {
  const { default: main, ...named } = api;
  assert.equal(main, named.transliterate);
  for (const [name, value] of Object.entries(named)) {
    assert.equal(main[name], value, name);
  }
});

test("VERSION", () => {
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
});
